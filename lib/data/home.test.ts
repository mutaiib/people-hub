import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { listChanges } from "@/lib/data/home";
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

async function grantFor(person: CurrentUser, action: "home.view_changes" | "home.view_company" = "home.view_changes") {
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
    for (const word of ["reason", "decision_comment", "phone", "emergency_contact", "work_email", "*"]) {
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
