import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { getEndEarlyPreview, getHolidayRemoval, listPendingForApprover, listTeamNextLeave } from "@/lib/data/leave";
import { employeeTarget, leaveRequestTarget } from "@/lib/auth/guard";
import type { CurrentUser } from "@/lib/types";

// listPendingForApprover(grant, view): the requests a person sees in Approvals and on Home
// (006 Story 8 check 6; PRD LV-5, line added 5 Dec 2026; task T051). HR's default list holds only
// requests whose requester has no manager (and her own reports' requests, which she decides as
// their manager); "all" holds every request she may decide. A manager's list does not change.
// The database client is the fake in tests/helpers/fake-tx.ts. The grant is a real one from
// authorize(), with the session and the lookups mocked as lib/data/people.test.ts does.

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
  getLeaveRequestFacts: vi.fn(),
}));

vi.mock("@/lib/data/leave-facts", () => ({ getLeaveRequestFacts: mocks.getLeaveRequestFacts }));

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

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const OTHER_MANAGER_ID = "d3e4f5a6-7b8c-4d9e-8f1a-2b3c4d5e6f99";
const STRANGER_ID = "c2d3e4f5-6a7b-4c8d-9e0f-1a2b3c4d5e88";
const NO_MANAGER_ID = "e5f6a7b8-9c0d-4e1f-8a2b-3c4d5e6f7a10";
const ANNUAL_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01";

const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 1,
};
const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: PRIYA_ID,
  directReportCount: 1,
};

/** One pending request, as the list query names its columns. */
function pending(requestId: string, employeeId: string, fullName: string, managerId: string | null) {
  return {
    requestId,
    employeeId,
    fullName,
    managerId,
    managerName: managerId === null ? null : "A Manager",
    leaveTypeId: ANNUAL_ID,
    typeName: "Annual",
    startDate: "2026-12-14",
    endDate: "2026-12-15",
    halfDay: false,
    reason: null,
  };
}

// Oldest first, as the query orders them. Priya's own request is left out by can().
const PENDING_ROWS = [
  pending("10000000-0000-4000-8000-000000000001", STRANGER_ID, "Dev Rao", OTHER_MANAGER_ID),
  pending("10000000-0000-4000-8000-000000000002", SARA_ID, "Sara Khan", ARJUN_ID),
  pending("10000000-0000-4000-8000-000000000003", NO_MANAGER_ID, "Lena Fox", null),
  pending("10000000-0000-4000-8000-000000000004", ARJUN_ID, "Arjun Mehta", PRIYA_ID),
  pending("10000000-0000-4000-8000-000000000005", PRIYA_ID, "Priya Nair", null),
];

async function listAs(person: CurrentUser, view?: "mine" | "all") {
  mocks.readSessionEmployeeId.mockResolvedValue(person.id);
  mocks.getSessionUser.mockResolvedValue(person);
  const gate = await authorize("leave.list_pending", { kind: "none" });
  if (!gate.ok) throw new Error(`No grant for ${person.fullName}`);
  fake.queueRows("where r.status = 'pending'", PENDING_ROWS);
  fake.queueRows("from leave_types", [{ id: ANNUAL_ID, daysPerYear: "18.0" }]);
  const rows = view === undefined ? await listPendingForApprover(gate.grant) : await listPendingForApprover(gate.grant, view);
  return rows.map((row) => row.fullName);
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("listPendingForApprover", () => {
  it("as HR, by default lists only requests from people with no manager, and from her own report", async () => {
    await expect(listAs(priya)).resolves.toEqual(["Lena Fox", "Arjun Mehta"]);
  });

  it('as HR, "mine" is the default', async () => {
    await expect(listAs(priya, "mine")).resolves.toEqual(["Lena Fox", "Arjun Mehta"]);
  });

  it('as HR, "all" lists every request she may decide, oldest first, never her own', async () => {
    await expect(listAs(priya, "all")).resolves.toEqual(["Dev Rao", "Sara Khan", "Lena Fox", "Arjun Mehta"]);
  });

  it("as a manager, the list is unchanged: his direct report's request", async () => {
    await expect(listAs(arjun)).resolves.toEqual(["Sara Khan"]);
  });

  it('as a manager, "all" gives the same list', async () => {
    await expect(listAs(arjun, "all")).resolves.toEqual(["Sara Khan"]);
  });
});

// "Also off then" (006 Story 10 check 4; task T073): each row says who else on the requester's team
// is off on those dates, only leave the approver may already see (leave.view).
describe("listPendingForApprover: also off then", () => {
  const TEAMMATE_ID = "f6a7b8c9-0d1e-4f2a-8b3c-4d5e6f7a8b20";
  const OTHER_TEAM_ID = "a7b8c9d0-1e2f-4a3b-8c4d-5e6f7a8b9c30";

  async function rowsAs(person: CurrentUser, view: "mine" | "all") {
    mocks.readSessionEmployeeId.mockResolvedValue(person.id);
    mocks.getSessionUser.mockResolvedValue(person);
    const gate = await authorize("leave.list_pending", { kind: "none" });
    if (!gate.ok) throw new Error("no grant");
    fake.queueRows("where r.status = 'pending'", PENDING_ROWS);
    fake.queueRows("from leave_types", [{ id: ANNUAL_ID, daysPerYear: "18.0" }]);
    fake.queueRows("e.manager_id in", [
      { employeeId: TEAMMATE_ID, fullName: "Isha Pillai", managerId: ARJUN_ID, startDate: "2026-12-15", endDate: "2026-12-16", halfDay: false, status: "approved" },
      { employeeId: SARA_ID, fullName: "Sara Khan", managerId: ARJUN_ID, startDate: "2026-12-14", endDate: "2026-12-15", halfDay: false, status: "pending" },
      { employeeId: OTHER_TEAM_ID, fullName: "Omar Lee", managerId: OTHER_MANAGER_ID, startDate: "2026-12-14", endDate: "2026-12-14", halfDay: false, status: "approved" },
    ]);
    return listPendingForApprover(gate.grant, view);
  }

  it("Arjun sees Isha on Sara's row, never Sara herself", async () => {
    const rows = await rowsAs(arjun, "mine");
    expect(rows).toHaveLength(1);
    expect(rows[0].alsoOff.map((off) => off.fullName)).toEqual(["Isha Pillai"]);
  });

  it("asks only for the listed requesters' teams, pending or approved, within the listed dates", async () => {
    await rowsAs(arjun, "mine");
    const [query] = fake.queriesWith("e.manager_id in");
    expect(query.text).toContain("r.status in ('pending', 'approved')");
    expect(query.text).toContain("e.status <> 'exited'");
    expect(query.values).toContainEqual({ helper: { first: [ARJUN_ID], rest: [] } });
    expect(query.values).toContain("2026-12-15");
    expect(query.values).toContain("2026-12-14");
  });

  it("HR on all: Dev Rao's row shows Omar from his team; Sara's row shows Isha", async () => {
    const rows = await rowsAs(priya, "all");
    const byName = Object.fromEntries(rows.map((row) => [row.fullName, row.alsoOff.map((off) => off.fullName)]));
    expect(byName["Dev Rao"]).toEqual(["Omar Lee"]);
    expect(byName["Sara Khan"]).toEqual(["Isha Pillai"]);
    expect(byName["Lena Fox"]).toEqual([]);
  });
});

// My team's "Next leave" (006 Story 10 check 1; task T073): each direct report's next approved
// leave that has not ended, read with the grant My team already uses (employee.view_team_today).
describe("listTeamNextLeave", () => {
  async function teamGrant(person: CurrentUser) {
    mocks.readSessionEmployeeId.mockResolvedValue(person.id);
    mocks.getSessionUser.mockResolvedValue(person);
    mocks.getEmployeeFacts.mockResolvedValue({ id: person.id, managerId: person.managerId, status: "active" });
    const target = await employeeTarget(person.id);
    if (!target) throw new Error("no target");
    const gate = await authorize("employee.view_team_today", target);
    if (!gate.ok) throw new Error("no grant");
    return gate.grant;
  }

  it("reads the grant's own reports' approved leave that ends today or later, earliest first per person", async () => {
    const grant = await teamGrant(arjun);
    fake.queueRows("distinct on", [
      { employeeId: SARA_ID, startDate: "2026-12-23", endDate: "2026-12-24", halfDay: false },
    ]);

    const rows = await listTeamNextLeave(grant, "2026-12-07");

    expect(rows).toEqual([{ employeeId: SARA_ID, startDate: "2026-12-23", endDate: "2026-12-24", halfDay: false }]);
    const [query] = fake.queriesWith("distinct on");
    expect(query.text).toContain("r.status = 'approved'");
    expect(query.text).toContain("e.status <> 'exited'");
    expect(query.values).toEqual([ARJUN_ID, "2026-12-07"]);
  });

  it("a grant for another action throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
    mocks.getSessionUser.mockResolvedValue(arjun);
    const gate = await authorize("leave.list_pending", { kind: "none" });
    if (!gate.ok) throw new Error("no grant");
    await expect(listTeamNextLeave(gate.grant, "2026-12-07")).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });
});

// The confirm step of "End leave early" (006 Story 10 check 13; task T077): it says how many days
// come back, using the same rule the change uses, before anything is written.
describe("getEndEarlyPreview", () => {
  const REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d01";

  async function endGrant() {
    mocks.readSessionEmployeeId.mockResolvedValue(SARA_ID);
    mocks.getSessionUser.mockResolvedValue({ ...priya, id: SARA_ID, role: "employee", managerId: ARJUN_ID, directReportCount: 0 });
    mocks.getLeaveRequestFacts.mockResolvedValue({ requestId: REQUEST_ID, employeeId: SARA_ID, managerId: ARJUN_ID });
    const target = await leaveRequestTarget(REQUEST_ID);
    if (!target) throw new Error("no target");
    const gate = await authorize("leave.end_early", target);
    if (!gate.ok) throw new Error("no grant");
    return gate.grant;
  }

  function queueRequest(overrides: Record<string, unknown>) {
    fake.queueRows("from leave_requests r", [
      {
        employeeId: SARA_ID,
        decidedBy: ARJUN_ID,
        fullName: "Sara Khan",
        typeName: "Annual",
        startDate: "2026-11-30",
        endDate: "2026-12-09",
        halfDay: false,
        reason: null,
        status: "approved",
        ...overrides,
      },
    ]);
  }

  it("leave in progress: shortened, with the days from today on", async () => {
    const grant = await endGrant();
    queueRequest({});

    const preview = await getEndEarlyPreview(grant, "2026-12-04");

    expect(preview?.result).toEqual({ ok: true, outcome: "shortened", daysBack: 4 });
    expect(fake.queries.some((q) => /\b(insert|update|delete)\b/i.test(q.text))).toBe(false);
  });

  it("leave already over: the rule's refusal", async () => {
    const grant = await endGrant();
    queueRequest({ endDate: "2026-12-03" });

    const preview = await getEndEarlyPreview(grant, "2026-12-04");

    expect(preview?.result).toEqual({ ok: false, formError: "end_leave_over" });
  });
});

// getHolidayRemoval(grant, holidayDate, now): whether the Leave settings notice offers Undo after a
// holiday was removed (006 spec R-2). Only the signed-in HR user's own recent `holiday.delete` row
// for that date counts; the address gives only the date.
describe("getHolidayRemoval", () => {
  const NOW = "2026-12-04T10:00:00.000Z";

  async function configureGrant() {
    mocks.readSessionEmployeeId.mockResolvedValue(PRIYA_ID);
    mocks.getSessionUser.mockResolvedValue(priya);
    const result = await authorize("leave.configure", { kind: "none" });
    if (!result.ok) throw new Error("Priya should be allowed leave.configure");
    return result.grant;
  }

  it("reads Priya's own removal of that date and gives back its date and name", async () => {
    const grant = await configureGrant();
    fake.queueRows("from activity_log", [
      { actorId: PRIYA_ID, at: "2026-12-04T09:59:00.000Z", before: { holiday_date: "2026-12-25", name: "Christmas Day" } },
    ]);

    await expect(getHolidayRemoval(grant, "2026-12-25", NOW)).resolves.toEqual({
      holidayDate: "2026-12-25",
      name: "Christmas Day",
    });
    const [read] = fake.queriesWith("from activity_log");
    expect(read.text).toContain("action = 'holiday.delete'");
    expect(read.values).toEqual([PRIYA_ID, "2026-12-25"]);
  });

  it("no removal of hers for that date (a hand-made address) → null, so no Undo", async () => {
    const grant = await configureGrant();
    await expect(getHolidayRemoval(grant, "2026-12-25", NOW)).resolves.toBeNull();
  });
});
