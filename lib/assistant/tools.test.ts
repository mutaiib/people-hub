import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeToolRunner, TOOL_DEFS, type ToolGrants, type ToolOutcome } from "@/lib/assistant/tools";
import { authorize, employeeTarget, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import type { Card } from "@/lib/domain/leave-balance";
import type { Action, CurrentUser } from "@/lib/types";

// The assistant's three tools (contracts/assistant.md §3; task T013).
// TOOL_DEFS: exactly get_leave_policy, get_holidays and get_my_leave_balances, each strict, with
// `year`, `month` and `day` as the only inputs (D4). makeToolRunner(grants, today) throws unless the three grants are real,
// for the right actions, for one user, and the balances grant is for that user's own record. The
// function it returns checks each input itself and calls one data function.
//
// The data reads (@/lib/data/assistant and @/lib/data/leave) are mocked. Every grant is a real
// one from authorize() and employeeTarget(), with the session and the employee lookup mocked as in
// lib/data/people.test.ts ("Grants in these tests" in §3). A cast grant and a copy appear only in
// the tests that prove they are refused.

const { fake } = await vi.hoisted(async () => {
  const { createFakeSql } = await import("@/tests/helpers/fake-tx");
  return { fake: createFakeSql() };
});

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
  readSessionEmployeeId: vi.fn<() => Promise<string | null>>(),
  getSessionUser: vi.fn<(id: string) => Promise<CurrentUser | null>>(),
  getEmployeeFacts: vi.fn(),
  listDemoUsers: vi.fn(),
  listPolicyDocuments: vi.fn<(typeof import("@/lib/data/assistant"))["listPolicyDocuments"]>(),
  listHolidaysOfYear: vi.fn<(typeof import("@/lib/data/assistant"))["listHolidaysOfYear"]>(),
  getLeaveOverview: vi.fn<(typeof import("@/lib/data/leave"))["getLeaveOverview"]>(),
}));

// The guard's own reads never run a query here; the fake makes sure nothing reaches a database.
vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));

vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: mocks.readSessionEmployeeId,
  setSession: vi.fn(),
  clearSession: vi.fn(),
}));

vi.mock("@/lib/data/employees", () => ({
  getSessionUser: mocks.getSessionUser,
  getEmployeeFacts: mocks.getEmployeeFacts,
  listDemoUsers: mocks.listDemoUsers,
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged, so the signed-in person can change between authorize() calls.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

vi.mock("@/lib/data/assistant", () => ({
  listPolicyDocuments: mocks.listPolicyDocuments,
  listHolidaysOfYear: mocks.listHolidaysOfYear,
}));

vi.mock("@/lib/data/leave", () => ({ getLeaveOverview: mocks.getLeaveOverview }));

// ---------------------------------------------------------------------------------------------
// People. Sara reports to Vikram; Vikram reports to Priya.

const priya: CurrentUser = {
  id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11",
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

const vikram: CurrentUser = {
  id: "2b8e4f6a-9c1d-4e3f-a5b7-c8d9e0f1a2b3",
  fullName: "Vikram Rao",
  role: "manager",
  status: "active",
  managerId: priya.id,
  directReportCount: 0,
};

const sara: CurrentUser = {
  id: "9d3a7b2c-4e5f-4a6b-8c7d-1e2f3a4b5c6d",
  fullName: "Sara Thomas",
  role: "employee",
  status: "active",
  managerId: vikram.id,
  directReportCount: 0,
};

/** Someone the question may name. Never signed in here. */
const ARJUN_ID = "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f";

const PEOPLE = [priya, vikram, sara];

const TODAY = "2026-12-04";

// ---------------------------------------------------------------------------------------------
// Real grants, from the guard.

function signInAs(user: CurrentUser): void {
  mocks.readSessionEmployeeId.mockResolvedValue(user.id);
  mocks.getSessionUser.mockResolvedValue(user);
}

/** A real grant for an action with no target, for whoever is signed in. */
async function grantFor(action: Action): Promise<Grant> {
  const gate = await authorize(action, { kind: "none" });
  if (!gate.ok) throw new Error(`No grant for ${action}`);
  return gate.grant;
}

/** A real grant for an action on one employee's record, for whoever is signed in. */
async function employeeGrant(action: Action, employeeId: string): Promise<Grant> {
  const target = await employeeTarget(employeeId);
  if (!target) throw new Error(`No target for ${employeeId}`);
  const gate = await authorize(action, target);
  if (!gate.ok) throw new Error(`No grant for ${action} on ${employeeId}`);
  return gate.grant;
}

/** The three grants the action makes for this person: the right ones. */
async function ownGrants(user: CurrentUser): Promise<ToolGrants> {
  signInAs(user);
  return {
    policy: await grantFor("assistant.read_policy"),
    holidays: await grantFor("assistant.read_holidays"),
    balances: await employeeGrant("leave.view", user.id),
  };
}

// ---------------------------------------------------------------------------------------------
// Checks.

function expectNoDataCall(): void {
  expect(mocks.listPolicyDocuments).not.toHaveBeenCalled();
  expect(mocks.listHolidaysOfYear).not.toHaveBeenCalled();
  expect(mocks.getLeaveOverview).not.toHaveBeenCalled();
}

/** The error makeToolRunner throws for these grants. Fails if it does not throw. */
function refusalOf(grants: ToolGrants): Error {
  try {
    makeToolRunner(grants, TODAY);
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    return error as Error;
  }
  throw new Error("makeToolRunner did not throw");
}

/**
 * For a refusal that no guard function makes (the grants are each valid): first the asker's own
 * three grants must build a runner, so a makeToolRunner that throws for everything can't pass;
 * then these grants must throw an Error of makeToolRunner's own, and no data function runs.
 */
async function expectOwnRefusal(asker: CurrentUser, grants: ToolGrants): Promise<void> {
  const valid = await ownGrants(asker);
  expect(typeof makeToolRunner(valid, TODAY)).toBe("function");

  const error = refusalOf(grants);
  expect(error.message).not.toMatch(/not built/);
  expectNoDataCall();
}

async function run(grants: ToolGrants, name: string, input: unknown, today = TODAY): Promise<ToolOutcome> {
  return makeToolRunner(grants, today)(name, input);
}

/** The JSON content of an ok outcome, read back. */
function contentOf(outcome: ToolOutcome): unknown {
  expect(outcome.ok).toBe(true);
  return JSON.parse(outcome.content);
}

function card(name: string, allocated: number | null, used: number, pending: number, available: number | null): Card {
  // The breakdown (006 T057) is on the card too; the tool must not pass it on.
  return {
    leaveTypeId: `type-of-${name}`,
    name,
    allocated,
    used,
    pending,
    available,
    given: { days: allocated, why: "company_default", yearlyDays: allocated, monthsLeft: null },
    requests: [{ id: "breakdown-request-id", startDate: "2026-11-16", endDate: "2026-11-18", halfDay: false, status: "approved", days: 3 }],
  };
}

/** One of the asker's own leave requests, as getLeaveOverview gives it. */
const REQUEST = {
  id: "0a1b2c3d-4e5f-4a6b-9c8d-7e6f5a4b3c2d",
  leaveTypeId: "type-of-Annual",
  typeName: "Annual",
  startDate: "2026-11-16",
  endDate: "2026-11-18",
  halfDay: false,
  reason: "Zorblat family visit",
  status: "approved" as const,
  decidedByName: "Vikram Rao",
  decisionComment: "Quindle approved",
  workingDays: 3,
};

beforeEach(() => {
  fake.reset();
  mocks.getEmployeeFacts.mockReset();
  mocks.getEmployeeFacts.mockImplementation(async (id: string) => {
    const person = PEOPLE.find((p) => p.id === id);
    return person ? { id: person.id, managerId: person.managerId, status: person.status } : null;
  });
  mocks.listPolicyDocuments.mockReset();
  mocks.listPolicyDocuments.mockResolvedValue([]);
  mocks.listHolidaysOfYear.mockReset();
  mocks.listHolidaysOfYear.mockResolvedValue([]);
  mocks.getLeaveOverview.mockReset();
  mocks.getLeaveOverview.mockResolvedValue({ cards: [], requests: [], approverName: null });
  signInAs(sara);
});

// ---------------------------------------------------------------------------------------------

describe("TOOL_DEFS", () => {
  type Parameters = { properties: Record<string, unknown>; additionalProperties: unknown };

  it("holds exactly three tools, in this order", () => {
    expect(TOOL_DEFS).toHaveLength(3);
    expect(TOOL_DEFS.map((def) => def.function.name)).toEqual([
      "get_leave_policy",
      "get_holidays",
      "get_my_leave_balances",
    ]);
  });

  it("makes each one a strict function with no extra input allowed", () => {
    expect(TOOL_DEFS).toHaveLength(3);
    for (const def of TOOL_DEFS) {
      expect(def.type).toBe("function");
      expect(def.function.strict).toBe(true);
      expect((def.function.parameters as Parameters).additionalProperties).toBe(false);
    }
  });

  it("has year, month and day as the only inputs of any tool, and get_holidays requires all three", () => {
    expect(TOOL_DEFS).toHaveLength(3);
    const names = TOOL_DEFS.flatMap((def) => Object.keys((def.function.parameters as Parameters).properties));
    expect(names.length).toBeGreaterThan(0);
    expect(new Set(names)).toEqual(new Set(["year", "month", "day"]));
    const holidays = TOOL_DEFS.find((def) => def.function.name === "get_holidays");
    expect((holidays?.function.parameters as { required: unknown }).required).toEqual(["year", "month", "day"]);
  });
});

describe("makeToolRunner refuses grants that are not the asker's own three", () => {
  it("builds a runner from the asker's own three grants", async () => {
    const grants = await ownGrants(sara);

    expect(typeof makeToolRunner(grants, TODAY)).toBe("function");
    expectNoDataCall();
  });

  it("throws when the policy grant is for another action", async () => {
    const grants = await ownGrants(sara);
    const wrong = { ...grants, policy: grants.holidays };

    const error = refusalOf(wrong);
    expect(error.message).toMatch(/"assistant\.read_holidays".*\[assistant\.read_policy\]/);
    expectNoDataCall();
  });

  it("throws when the holidays grant is for another action", async () => {
    const grants = await ownGrants(sara);
    const wrong = { ...grants, holidays: grants.policy };

    const error = refusalOf(wrong);
    expect(error.message).toMatch(/"assistant\.read_policy".*\[assistant\.read_holidays\]/);
    expectNoDataCall();
  });

  it("throws when the balances grant is for leave.apply", async () => {
    const grants = await ownGrants(sara);
    const applyGrant = await employeeGrant("leave.apply", sara.id);
    expect(applyGrant.target).toEqual(grants.balances.target);

    const error = refusalOf({ ...grants, balances: applyGrant });
    expect(error.message).toMatch(/"leave\.apply".*\[leave\.view\]/);
    expectNoDataCall();
  });

  it("throws when the balances grant is an assistant.read_policy grant (its target is none)", async () => {
    const grants = await ownGrants(sara);

    const error = refusalOf({ ...grants, balances: grants.policy });
    expect(error.message).toMatch(/"assistant\.read_policy".*\[leave\.view\]/);
    expectNoDataCall();
  });

  it("throws when the balances grant is an HR Admin's valid leave.view grant for another employee", async () => {
    signInAs(priya);
    const policy = await grantFor("assistant.read_policy");
    const holidays = await grantFor("assistant.read_holidays");
    const forSara = await employeeGrant("leave.view", sara.id);
    // A grant the guard really made: valid for leave.view, on Sara, in Priya's hands.
    expect(grantedEmployeeId(forSara, "leave.view")).toBe(sara.id);
    expect(forSara.user.id).toBe(priya.id);
    expect(policy.user.id).toBe(priya.id);
    expect(holidays.user.id).toBe(priya.id);

    await expectOwnRefusal(priya, { policy, holidays, balances: forSara });
  });

  it("throws when the balances grant is a Manager's valid leave.view grant for a direct report", async () => {
    signInAs(vikram);
    const policy = await grantFor("assistant.read_policy");
    const holidays = await grantFor("assistant.read_holidays");
    const forReport = await employeeGrant("leave.view", sara.id);
    // getEmployeeFacts gave Sara with Vikram as her manager and status active.
    expect(mocks.getEmployeeFacts).toHaveBeenCalledWith(sara.id);
    expect(await mocks.getEmployeeFacts.mock.results.at(-1)?.value).toEqual({
      id: sara.id,
      managerId: vikram.id,
      status: "active",
    });
    expect(grantedEmployeeId(forReport, "leave.view")).toBe(sara.id);
    expect(forReport.user.id).toBe(vikram.id);

    await expectOwnRefusal(vikram, { policy, holidays, balances: forReport });
  });

  it.each(["policy", "holidays", "balances"] as const)(
    "throws when the %s grant is another user's own (two users in the three)",
    async (slot) => {
      const asker = await ownGrants(priya);
      const other = await ownGrants(sara);
      const mixed = { ...asker, [slot]: other[slot] };
      expect(new Set([mixed.policy.user.id, mixed.holidays.user.id, mixed.balances.user.id])).toEqual(
        new Set([priya.id, sara.id]),
      );

      await expectOwnRefusal(priya, mixed);
    },
  );

  describe.each(["policy", "holidays", "balances"] as const)("the %s grant", (slot) => {
    it("is forged (a cast object with the right user, action and target): throws", async () => {
      const grants = await ownGrants(sara);
      const real = grants[slot];
      const forged = { user: real.user, action: real.action, target: real.target } as unknown as Grant;

      const error = refusalOf({ ...grants, [slot]: forged });
      expect(error.message).toMatch(/not made by authorize/);
      expectNoDataCall();
    });

    it("is a copy ({ ...grant }) of a real one: throws", async () => {
      const grants = await ownGrants(sara);
      const copy = { ...grants[slot] };

      const error = refusalOf({ ...grants, [slot]: copy });
      expect(error.message).toMatch(/not made by authorize/);
      expectNoDataCall();
    });
  });
});

describe("get_leave_policy", () => {
  it("gives one document with source policy, its title and text in the content", async () => {
    mocks.listPolicyDocuments.mockResolvedValue([{ title: "Blorp leave", text: "Everyone gets 9 frims." }]);

    const outcome = await run(await ownGrants(sara), "get_leave_policy", {});

    expect(outcome).toMatchObject({ ok: true, source: "policy" });
    expect(contentOf(outcome)).toEqual({ documents: [{ title: "Blorp leave", text: "Everyone gets 9 frims." }] });
  });

  it("gives source null and an empty list when there is no document", async () => {
    const outcome = await run(await ownGrants(sara), "get_leave_policy", {});

    expect(outcome).toEqual({ ok: true, source: null, content: '{"documents":[]}' });
  });

  it("passes the policy grant to the data function", async () => {
    const grants = await ownGrants(sara);

    await run(grants, "get_leave_policy", {});

    expect(mocks.listPolicyDocuments).toHaveBeenCalledTimes(1);
    expect(mocks.listPolicyDocuments.mock.calls[0][0]).toBe(grants.policy);
  });
});

describe("get_holidays", () => {
  it("{ year: 2027, month: null, day: null }: passes the holidays grant and 2027 to the data function, and gives the year's list", async () => {
    const grants = await ownGrants(sara);
    mocks.listHolidaysOfYear.mockResolvedValue([{ date: "2027-01-26", name: "Republic Day" }]);

    const outcome = await run(grants, "get_holidays", { year: 2027, month: null, day: null });

    expect(mocks.listHolidaysOfYear).toHaveBeenCalledTimes(1);
    expect(mocks.listHolidaysOfYear.mock.calls[0][0]).toBe(grants.holidays);
    expect(mocks.listHolidaysOfYear.mock.calls[0][1]).toBe(2027);
    expect(outcome).toMatchObject({ ok: true, source: "holidays" });
    expect(contentOf(outcome)).toEqual({
      year: 2027,
      year_chosen_by: "question",
      list_has_year: true,
      holidays: [{ date: "2027-01-26", name: "Republic Day", weekday: "Tuesday" }],
    });
  });

  it("gives source holidays for an empty list too", async () => {
    const outcome = await run(await ownGrants(sara), "get_holidays", { year: 2027, month: null, day: null });

    expect(outcome).toMatchObject({ ok: true, source: "holidays" });
    expect(contentOf(outcome)).toEqual({ year: 2027, year_chosen_by: "question", list_has_year: false, holidays: [] });
  });

  it("accepts the years at both ends, 2000 and 2100", async () => {
    const grants = await ownGrants(sara);

    expect((await run(grants, "get_holidays", { year: 2000, month: null, day: null })).ok).toBe(true);
    expect((await run(grants, "get_holidays", { year: 2100, month: null, day: null })).ok).toBe(true);
    expect(mocks.listHolidaysOfYear.mock.calls.map((call) => call[1])).toEqual([2000, 2100]);
  });

  it.each([
    ["a year as text", { year: "2027", month: null, day: null }],
    ["a year that is not whole", { year: 2027.5, month: null, day: null }],
    ["a year before 2000", { year: 1999, month: null, day: null }],
    ["a year after 2100", { year: 2101, month: null, day: null }],
  ])("refuses %s, with no data call", async (_label, input) => {
    const outcome = await run(await ownGrants(sara), "get_holidays", input);

    expect(outcome).toEqual({ ok: false, content: "year must be a whole number from 2000 to 2100, or null" });
    expectNoDataCall();
  });
});

describe("get_my_leave_balances", () => {
  it("this_year on 2026-12-04: passes the balances grant and 2026 to getLeaveOverview", async () => {
    const grants = await ownGrants(sara);

    const outcome = await run(grants, "get_my_leave_balances", { year: "this_year" });

    expect(mocks.getLeaveOverview).toHaveBeenCalledTimes(1);
    expect(mocks.getLeaveOverview.mock.calls[0][0]).toBe(grants.balances);
    expect(mocks.getLeaveOverview.mock.calls[0][1]).toBe(2026);
    expect(outcome).toMatchObject({ ok: true, source: "balances" });
  });

  it("next_year on 2026-12-04: asks for 2027", async () => {
    const grants = await ownGrants(sara);

    await run(grants, "get_my_leave_balances", { year: "next_year" });

    expect(mocks.getLeaveOverview.mock.calls[0][0]).toBe(grants.balances);
    expect(mocks.getLeaveOverview.mock.calls[0][1]).toBe(2027);
  });

  it("next_year on 2026-12-31: asks for 2027", async () => {
    await run(await ownGrants(sara), "get_my_leave_balances", { year: "next_year" }, "2026-12-31");

    expect(mocks.getLeaveOverview.mock.calls[0][1]).toBe(2027);
  });

  it.each([
    ["a year as a number", { year: 2026 }],
    ["no year", {}],
  ])("refuses %s, with no data call", async (_label, input) => {
    const outcome = await run(await ownGrants(sara), "get_my_leave_balances", input);

    expect(outcome).toEqual({ ok: false, content: 'year must be "this_year" or "next_year"' });
    expectNoDataCall();
  });

  it("gives one entry per card, in the cards' order, with the five fields only", async () => {
    mocks.getLeaveOverview.mockResolvedValue({
      cards: [card("Annual", 18, 3, 2, 13), card("Sick", 12, 0, 0, 12), card("Unpaid", null, 1, 0, null)],
      requests: [],
      approverName: null,
    });

    const outcome = await run(await ownGrants(sara), "get_my_leave_balances", { year: "this_year" });

    expect(contentOf(outcome)).toEqual({
      year: 2026,
      balances: [
        { leave_type: "Annual", allocated: 18, used: 3, pending: 2, available: 13 },
        { leave_type: "Sick", allocated: 12, used: 0, pending: 0, available: 12 },
        { leave_type: "Unpaid", allocated: null, used: 1, pending: 0, available: null },
      ],
    });
    expect(outcome.content).not.toContain("type-of-");
  });

  it("writes null for a card with no yearly limit", async () => {
    mocks.getLeaveOverview.mockResolvedValue({ cards: [card("Unpaid", null, 2, 0, null)], requests: [], approverName: null });

    const outcome = await run(await ownGrants(sara), "get_my_leave_balances", { year: "this_year" });

    expect(outcome.content).toContain('"allocated":null');
    expect(contentOf(outcome)).toEqual({
      year: 2026,
      balances: [{ leave_type: "Unpaid", allocated: null, used: 2, pending: 0, available: null }],
    });
  });

  it("passes a negative available through unchanged", async () => {
    mocks.getLeaveOverview.mockResolvedValue({ cards: [card("Casual", 6, 7.5, 0, -1.5)], requests: [], approverName: null });

    const outcome = await run(await ownGrants(sara), "get_my_leave_balances", { year: "this_year" });

    expect(contentOf(outcome)).toEqual({
      year: 2026,
      balances: [{ leave_type: "Casual", allocated: 6, used: 7.5, pending: 0, available: -1.5 }],
    });
  });

  it("puts no request field in the content", async () => {
    mocks.getLeaveOverview.mockResolvedValue({ cards: [card("Annual", 18, 3, 0, 15)], requests: [REQUEST], approverName: "Plover Manager" });

    const outcome = await run(await ownGrants(sara), "get_my_leave_balances", { year: "this_year" });

    const content = contentOf(outcome) as { balances: Record<string, unknown>[] };
    expect(Object.keys(content).sort()).toEqual(["balances", "year"]);
    for (const entry of content.balances) {
      expect(Object.keys(entry).sort()).toEqual(["allocated", "available", "leave_type", "pending", "used"]);
    }
    for (const value of [
      REQUEST.id,
      REQUEST.startDate,
      REQUEST.endDate,
      REQUEST.reason,
      REQUEST.status,
      REQUEST.decidedByName,
      REQUEST.decisionComment,
      "requests",
      "workingDays",
      // The card's breakdown (006 T057): the request list stays out. So does who decides (006 T073).
      "Plover Manager",
      "breakdown-request-id",
      "given",
      sara.id,
      sara.fullName,
    ]) {
      expect(outcome.content).not.toContain(value);
    }
  });
});

describe("extra input", () => {
  it("is ignored: getLeaveOverview gets the asker's grant and the year, and nothing else", async () => {
    const grants = await ownGrants(sara);

    const outcome = await run(grants, "get_my_leave_balances", {
      year: "this_year",
      employee_id: ARJUN_ID,
      name: "Arjun Mehta",
    });

    expect(outcome.ok).toBe(true);
    expect(mocks.getLeaveOverview).toHaveBeenCalledTimes(1);
    const [call] = mocks.getLeaveOverview.mock.calls;
    expect(call).toHaveLength(2);
    expect(call[0]).toBe(grants.balances);
    expect(grantedEmployeeId(call[0], "leave.view")).toBe(sara.id);
    expect(call[1]).toBe(2026);
    expect(mocks.getEmployeeFacts).not.toHaveBeenCalledWith(ARJUN_ID);
  });
});

describe("an unknown tool", () => {
  it("get_employee: not ok, with no data call", async () => {
    const outcome = await run(await ownGrants(sara), "get_employee", { year: "this_year" });

    expect(outcome).toEqual({ ok: false, content: "There is no such tool." });
    expectNoDataCall();
  });
});

describe("a data function that rejects", () => {
  it.each([
    ["get_leave_policy", {}, mocks.listPolicyDocuments],
    ["get_holidays", { year: 2027 }, mocks.listHolidaysOfYear],
    ["get_my_leave_balances", { year: "this_year" }, mocks.getLeaveOverview],
  ] as const)("%s: the returned function rejects with that error", async (name, input, dataFunction) => {
    const failure = new Error("Snarfle: the database is down");
    dataFunction.mockRejectedValue(failure);
    const runTool = makeToolRunner(await ownGrants(sara), TODAY);

    await expect(runTool(name, input)).rejects.toBe(failure);
  });
});
