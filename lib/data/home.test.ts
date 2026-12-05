import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { listChanges, listOffThisMonth } from "@/lib/data/home";
import type { CurrentUser } from "@/lib/types";

// listChanges(grant, today, timeZone): "What's changed" on Home (006 Story 9 check 3; PRD DA-1,
// line added 5 Dec 2026; task T060). One read of the activity log for the last 7 days, never a
// reason, a comment or contact details, then the rule in lib/domain/whats-changed.ts.
// The database client is the fake in tests/helpers/fake-tx.ts. The grant is a real one from
// authorize(), with the session and the lookups mocked as lib/data/leave.test.ts does.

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
}));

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
const NEW_HIRE_ID = "e5f6a7b8-9c0d-4e1f-8a2b-3c4d5e6f7a10";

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
  directReportCount: 2,
};
const sara: CurrentUser = {
  id: SARA_ID,
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
  directReportCount: 0,
};

/** One log row as the query names its columns. */
function logRow(overrides: Record<string, unknown>) {
  return {
    logId: "1",
    action: "leave.approve",
    actorId: ARJUN_ID,
    createdAt: new Date("2026-12-04T09:30:00.000Z"),
    managerBefore: null,
    managerAfter: null,
    statusAfter: null,
    personId: SARA_ID,
    personName: "Sara Khan",
    personManagerId: ARJUN_ID,
    personStatus: "active",
    startDate: "2026-12-14",
    endDate: "2026-12-15",
    halfDay: false,
    requestStatus: "approved",
    ...overrides,
  };
}

const NEW_HIRE_ADDED = logRow({
  logId: "2",
  action: "employee.create",
  actorId: PRIYA_ID,
  managerAfter: ARJUN_ID,
  personId: NEW_HIRE_ID,
  personName: "Lena Fox",
  personManagerId: ARJUN_ID,
  personStatus: "onboarding",
  startDate: null,
  endDate: null,
  halfDay: null,
  requestStatus: null,
});

/** Lena's open checklist: two HR tasks, one IT, two for her manager, one for her. */
const LENA_TASKS = [
  ["hr", "1"],
  ["hr", "2"],
  ["it", "3"],
  ["manager", "4"],
  ["manager", "5"],
  ["new_hire", "6"],
].map(([owner, n]) => ({
  taskId: `20000000-0000-4000-8000-00000000000${n}`,
  owner,
  employeeId: NEW_HIRE_ID,
  managerId: ARJUN_ID,
}));

async function grantFor(
  person: CurrentUser,
  action: "home.view_changes" | "home.view_company" | "leave.list_off_week" = "home.view_changes",
) {
  mocks.readSessionEmployeeId.mockResolvedValue(person.id);
  mocks.getSessionUser.mockResolvedValue(person);
  const gate = await authorize(action, { kind: "none" });
  if (!gate.ok) throw new Error(`No grant for ${person.fullName}`);
  return gate.grant;
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("listChanges", () => {
  it("refuses a grant for another action, before any query", async () => {
    const grant = await grantFor(priya, "home.view_company");
    await expect(listChanges(grant, "2026-12-05", "Asia/Kolkata")).rejects.toThrow(/home\.view_company/);
    expect(fake.queries).toHaveLength(0);
  });

  it("reads the log from the first of the last 7 days in the company time zone, only the change kinds", async () => {
    await listChanges(await grantFor(sara), "2026-12-05", "Asia/Kolkata");
    const [query] = fake.queriesWith("from activity_log");
    expect(query).toBeDefined();
    expect(query.values).toContain("2026-11-29");
    expect(query.values).toContain("Asia/Kolkata");
    expect(query.text).toMatch(/created_at >= \(\$\d+\)::date::timestamp at time zone \$\d+/);
    expect(query.text).toMatch(/order by a\.created_at desc/);
  });

  it("never reads a reason, a comment, contact details or a whole before or after", async () => {
    await listChanges(await grantFor(priya), "2026-12-05", "Asia/Kolkata");
    const text = fake.queries.map((q) => q.text).join("\n");
    // "reason" also covers why someone left (006 Story 11 check 36): only HR sees it, never on Home.
    for (const word of ["reason", "exit_note", "decision_comment", "phone", "emergency_contact", "work_email", "*"]) {
      expect(text, word).not.toContain(word);
    }
    expect(text).not.toMatch(/a\.(before|after)\s*(,|as|from)/);
  });

  it("gives Sara the decision on her leave, with the time as ISO text", async () => {
    fake.queueRows("from activity_log", [logRow({})]);
    const { lines, total } = await listChanges(await grantFor(sara), "2026-12-05", "Asia/Kolkata");
    expect(total).toBe(1);
    expect(lines).toEqual([
      {
        kind: "leave_decided",
        logId: "1",
        at: "2026-12-04T09:30:00.000Z",
        decision: "approved",
        startDate: "2026-12-14",
        endDate: "2026-12-15",
        halfDay: false,
        href: "/my-leave",
      },
    ]);
  });

  it("does not read checklists when nobody was added", async () => {
    fake.queueRows("from activity_log", [logRow({})]);
    await listChanges(await grantFor(sara), "2026-12-05", "Asia/Kolkata");
    expect(fake.queriesWith("from onboarding_tasks")).toHaveLength(0);
  });

  it("counts for Arjun only the open tasks of the new hire he may mark done: his two", async () => {
    fake.queueRows("from activity_log", [NEW_HIRE_ADDED]);
    fake.queueRows("from onboarding_tasks", LENA_TASKS);
    const { lines } = await listChanges(await grantFor(arjun), "2026-12-05", "Asia/Kolkata");
    expect(lines).toEqual([expect.objectContaining({ kind: "joined_team", name: "Lena Fox", tasks: 2 })]);
    const [tasks] = fake.queriesWith("from onboarding_tasks");
    expect(tasks.text).toContain("done_by is null");
  });

  it("counts for Priya the HR and IT tasks: three", async () => {
    fake.queueRows("from activity_log", [NEW_HIRE_ADDED]);
    fake.queueRows("from onboarding_tasks", LENA_TASKS);
    const { lines } = await listChanges(await grantFor(priya), "2026-12-05", "Asia/Kolkata");
    expect(lines).toEqual([expect.objectContaining({ kind: "person_added", name: "Lena Fox", tasks: 3 })]);
  });

  it("gives an employee nothing about a new hire on someone's team", async () => {
    fake.queueRows("from activity_log", [NEW_HIRE_ADDED]);
    fake.queueRows("from onboarding_tasks", LENA_TASKS);
    const { lines } = await listChanges(await grantFor(sara), "2026-12-05", "Asia/Kolkata");
    expect(lines).toEqual([]);
  });

  it("treats the manager of an Exited person as none", async () => {
    // A no-manager request reaches HR's list. An Exited requester has no manager (B3, C3).
    fake.queueRows("from activity_log", [
      logRow({ action: "leave.apply", actorId: SARA_ID, personStatus: "exited", requestStatus: "pending" }),
    ]);
    const { lines } = await listChanges(await grantFor(priya), "2026-12-05", "Asia/Kolkata");
    expect(lines).toEqual([expect.objectContaining({ kind: "request_no_manager", name: "Sara Khan" })]);
  });
});

// listOffThisMonth(grant, month, today): the month view on Home (006 Story 11 check 22, task T131).
// It reads as listOffThisWeek does, for a month: the grant from can(leave.list_off_week), each row
// kept by leave.view_off_week, approved and waiting leave only, and the same fields.

const KABIR_ID = "d4f6b8c0-3e5a-4c7d-9e9f-4a6b8c0d2e44";
const VIKRAM_ID = "f7a9c1e3-5b7d-4e8f-8a0b-6c8e0f2a4b55";

/** One leave row as the month query names its columns. */
function offRow(overrides: Record<string, unknown>) {
  return {
    employeeId: SARA_ID,
    managerId: ARJUN_ID,
    fullName: "Sara Khan",
    startDate: "2026-12-14",
    endDate: "2026-12-15",
    halfDay: false,
    status: "approved",
    ...overrides,
  };
}

const MONTH_ROWS = [
  offRow({}),
  offRow({ employeeId: KABIR_ID, fullName: "Kabir Das", startDate: "2026-12-15", endDate: "2026-12-15", status: "pending" }),
  offRow({ employeeId: VIKRAM_ID, managerId: PRIYA_ID, fullName: "Vikram Rao", startDate: "2026-12-15", endDate: "2026-12-15" }),
  offRow({ employeeId: ARJUN_ID, managerId: PRIYA_ID, fullName: "Arjun Mehta", startDate: "2026-12-15", endDate: "2026-12-15" }),
];

function namesOn(days: { date: string; people: { fullName: string }[] }[], date: string): string[] {
  return days.find((d) => d.date === date)?.people.map((p) => p.fullName) ?? [];
}

describe("listOffThisMonth", () => {
  it("refuses a grant for another action, before any query", async () => {
    const grant = await grantFor(priya, "home.view_company");
    await expect(listOffThisMonth(grant, "2026-12", "2026-12-05")).rejects.toThrow(/home\.view_company/);
    expect(fake.queries).toHaveLength(0);
  });

  it("gives an employee no grant at all", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(sara.id);
    mocks.getSessionUser.mockResolvedValue(sara);
    const gate = await authorize("leave.list_off_week", { kind: "none" });
    expect(gate.ok).toBe(false);
  });

  it("refuses a month outside this year and next, before any query", async () => {
    const grant = await grantFor(priya, "leave.list_off_week");
    for (const month of ["2025-12", "2028-01", "2026-13", "bad"]) {
      await expect(listOffThisMonth(grant, month, "2026-12-05"), month).rejects.toThrow(/month/i);
    }
    expect(fake.queries).toHaveLength(0);
  });

  it("reads approved and waiting leave of people not Exited that touches the month", async () => {
    await listOffThisMonth(await grantFor(priya, "leave.list_off_week"), "2026-12", "2026-12-05");
    const [query] = fake.queriesWith("from leave_requests");
    expect(query).toBeDefined();
    expect(query.text).toMatch(/r\.status in \('approved', 'pending'\)/);
    expect(query.text).toContain("e.status <> 'exited'");
    expect(query.values).toContain("2026-12-01");
    expect(query.values).toContain("2026-12-31");
  });

  it("reads the same fields as the week and no more: never a type, reason, comment or contact", async () => {
    await listOffThisMonth(await grantFor(priya, "leave.list_off_week"), "2026-12", "2026-12-05");
    const text = fake.queries.map((q) => q.text).join("\n");
    for (const word of ["reason", "decision_comment", "leave_type", "phone", "emergency_contact", "work_email", "*"]) {
      expect(text, word).not.toContain(word);
    }
  });

  it("gives HR the whole company, waiting marked, and the month's holidays", async () => {
    fake.queueRows("from leave_requests", MONTH_ROWS);
    fake.queueRows("from holidays", [{ date: "2026-12-25", name: "Christmas Day" }]);
    const { month, days } = await listOffThisMonth(await grantFor(priya, "leave.list_off_week"), "2026-12", "2026-12-05");
    expect(month).toEqual({ key: "2026-12", start: "2026-12-01", end: "2026-12-31" });
    expect(days).toHaveLength(31);
    expect(namesOn(days, "2026-12-15")).toEqual(["Arjun Mehta", "Kabir Das", "Sara Khan", "Vikram Rao"]);
    expect(days.find((d) => d.date === "2026-12-15")?.people.find((p) => p.fullName === "Kabir Das")?.waiting).toBe(true);
    expect(days.find((d) => d.date === "2026-12-25")?.holiday).toBe("Christmas Day");
  });

  it("gives a manager only their own reports, never themselves", async () => {
    fake.queueRows("from leave_requests", MONTH_ROWS);
    const { days } = await listOffThisMonth(await grantFor(arjun, "leave.list_off_week"), "2026-12", "2026-12-05");
    expect(namesOn(days, "2026-12-15")).toEqual(["Kabir Das", "Sara Khan"]);
    expect(namesOn(days, "2026-12-14")).toEqual(["Sara Khan"]);
  });
});
