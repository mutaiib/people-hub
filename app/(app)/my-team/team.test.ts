import { beforeEach, describe, expect, it, vi } from "vitest";
import { readMyTeam } from "@/app/(app)/my-team/team";
import { authorize } from "@/lib/auth/guard";
import type { CurrentUser } from "@/lib/types";

// My team (006 Story 8 check 1, R-1; plan tasks T044 and T045).
// - The menu shows My team only to a person with at least one direct report (can(), in
//   lib/domain/permissions.test.ts and lib/domain/sections.test.ts). Here: a /my-team request by
//   anyone else is refused by the guard.
// - readMyTeam(grant, today) runs only on a grant for section.view my_team. It reads the asker's own
//   direct reports with the reads the profile uses (getProfile's directReports, listReportsOnLeave),
//   each behind its own grant, and marks each report Working or On leave today.
// - The session lookup counts the person's direct reports who have not exited (B3).
// The real guard runs. The session and the employee lookups are mocked; the database client is the
// fake in tests/helpers/fake-tx.ts.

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

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged, so no result is kept from one test to the next.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const KABIR_ID = "e4f6b8d0-3e5a-4c7d-a9f1-4a6b8c0d2e44";
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const TODAY = "2026-12-07";

const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: null,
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
const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

function signedInAs(person: CurrentUser) {
  mocks.readSessionEmployeeId.mockResolvedValue(person.id);
  mocks.getSessionUser.mockResolvedValue(person);
  // employeeTarget() looks up whose record it is: only the signed-in person's own record exists here.
  mocks.getEmployeeFacts.mockImplementation(async (id: string) =>
    id === person.id ? { id: person.id, managerId: person.managerId, status: person.status } : null,
  );
}

async function myTeamGrant() {
  const gate = await authorize("section.view", { kind: "section", section: "my_team" });
  if (!gate.ok) throw new Error("No grant for My team");
  return gate.grant;
}

/** The rows the profile reads give back for Arjun: his record, his two reports, and Kabir on leave. */
function queueArjunsTeam() {
  fake.queueRows("d.name as", [
    {
      id: ARJUN_ID,
      fullName: "Arjun Mehta",
      workEmail: "arjun@example.com",
      jobTitle: "Engineering Manager",
      role: "manager",
      status: "active",
      joinDate: "2024-01-01",
      exitDate: null,
      departmentName: "Engineering",
      managerId: null,
      managerName: null,
    },
  ]);
  fake.queueRows("where manager_id", [
    { id: KABIR_ID, fullName: "Kabir Das", jobTitle: "Engineer", status: "onboarding", joinDate: "2026-12-01" },
    { id: SARA_ID, fullName: "Sara Khan", jobTitle: "Senior Engineer", status: "active", joinDate: "2024-01-16" },
  ]);
  fake.queueRows("join leave_requests", [{ id: KABIR_ID }]);
}

beforeEach(() => {
  fake.reset();
  vi.clearAllMocks();
});

describe("a /my-team request (006 Story 8)", () => {
  it("is allowed for a manager with direct reports", async () => {
    signedInAs(arjun);
    const gate = await authorize("section.view", { kind: "section", section: "my_team" });
    expect(gate.ok).toBe(true);
  });

  it.each([
    ["an Employee", sara],
    ["a manager with no direct reports", { ...arjun, directReportCount: 0 }],
    ["an HR Admin with no direct reports", priya],
  ])("is refused for %s", async (_who, person) => {
    signedInAs(person);
    const gate = await authorize("section.view", { kind: "section", section: "my_team" });
    expect(gate.ok).toBe(false);
  });
});

describe("readMyTeam", () => {
  it("gives a report whose join date is ahead a startsOn date (006 Story 12 check 13)", async () => {
    signedInAs(arjun);
    queueArjunsTeam();
    const team = await readMyTeam(await myTeamGrant(), "2026-11-30");
    expect(team.map((member) => member.startsOn)).toEqual(["2026-12-01", null]);
  });

  it("gives the asker's own direct reports, each Working or On leave today", async () => {
    signedInAs(arjun);
    queueArjunsTeam();

    const team = await readMyTeam(await myTeamGrant(), TODAY);

    expect(team).toEqual([
      { id: KABIR_ID, fullName: "Kabir Das", jobTitle: "Engineer", status: "onboarding", today: "on_leave", startsOn: null, nextLeave: null },
      { id: SARA_ID, fullName: "Sara Khan", jobTitle: "Senior Engineer", status: "active", today: "working", startsOn: null, nextLeave: null },
    ]);
  });

  // 006 Story 11, task T152: each report's status, so My team can show Onboarding. It comes from the
  // profile's own direct reports read (getProfile), which the manager already sees on their profile.
  it("gives each report's status from the profile's read, and reads nothing new for it", async () => {
    signedInAs(arjun);
    queueArjunsTeam();

    const team = await readMyTeam(await myTeamGrant(), TODAY);

    expect(team.map((member) => member.status)).toEqual(["onboarding", "active"]);
    const [reports] = fake.queriesWith("where manager_id");
    expect(reports.text).toContain("status");
  });

  // 006 Story 10 check 1 (task T073): each report's next leave, with the same grant. 006 Story 11
  // check 4 (task T096): waiting leave counts too, marked `waiting`.
  it("gives each report's next leave, approved or waiting, read for the asker's own reports", async () => {
    signedInAs(arjun);
    queueArjunsTeam();
    fake.queueRows("distinct on", [
      { employeeId: SARA_ID, startDate: "2026-12-23", endDate: "2026-12-24", halfDay: false, status: "pending" },
    ]);

    const team = await readMyTeam(await myTeamGrant(), TODAY);

    expect(team.find((member) => member.id === SARA_ID)?.nextLeave).toEqual({
      startDate: "2026-12-23",
      endDate: "2026-12-24",
      halfDay: false,
      waiting: true,
    });
    expect(team.find((member) => member.id === KABIR_ID)?.nextLeave).toBeNull();
    expect(fake.queriesWith("distinct on")[0].values).toEqual([ARJUN_ID, TODAY]);
  });

  it("an approved next leave is not marked waiting", async () => {
    signedInAs(arjun);
    queueArjunsTeam();
    fake.queueRows("distinct on", [
      { employeeId: KABIR_ID, startDate: "2026-12-07", endDate: "2026-12-08", halfDay: false, status: "approved" },
    ]);

    const team = await readMyTeam(await myTeamGrant(), TODAY);

    expect(team.find((member) => member.id === KABIR_ID)?.nextLeave).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-08",
      halfDay: false,
      waiting: false,
    });
  });

  it("reads only about the asker: every query is for the asker's own id", async () => {
    signedInAs(arjun);
    queueArjunsTeam();

    await readMyTeam(await myTeamGrant(), TODAY);

    expect(fake.queries.length).toBeGreaterThan(0);
    for (const query of fake.queries) {
      const ids = query.values.filter((value) => typeof value === "string" && value !== TODAY);
      expect(ids).toEqual([ARJUN_ID]);
    }
    // Working or On leave is for today only.
    expect(fake.queriesWith("join leave_requests")[0].values).toContain(TODAY);
  });

  it("gives an HR Admin with reports their own reports only", async () => {
    signedInAs({ ...priya, directReportCount: 1 });

    await readMyTeam(await myTeamGrant(), TODAY);

    for (const query of fake.queries) {
      expect(query.values).not.toContain(ARJUN_ID);
      expect(query.values).toContain(PRIYA_ID);
    }
  });

  it("gives an empty list when every report has exited since the count was read", async () => {
    signedInAs(arjun);
    fake.queueRows("d.name as", [{ id: ARJUN_ID, fullName: "Arjun Mehta" }]);

    await expect(readMyTeam(await myTeamGrant(), TODAY)).resolves.toEqual([]);
    expect(fake.queriesWith("join leave_requests")).toHaveLength(0);
  });

  it("throws before any query on a grant for another section", async () => {
    signedInAs(arjun);
    const gate = await authorize("section.view", { kind: "section", section: "people" });
    if (!gate.ok) throw new Error("No grant for People");

    await expect(readMyTeam(gate.grant, TODAY)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });

  it("throws before any query on a grant for another action", async () => {
    signedInAs(arjun);
    const gate = await authorize("employee.list", { kind: "none" });
    if (!gate.ok) throw new Error("No grant for the directory");

    await expect(readMyTeam(gate.grant, TODAY)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });
});

describe("getSessionUser counts direct reports (B3)", () => {
  it("counts only reports who have not exited, and gives the count as a number", async () => {
    const { getSessionUser } = await vi.importActual<typeof import("@/lib/data/employees")>(
      "@/lib/data/employees",
    );
    fake.queueRows("from employees", [
      { id: ARJUN_ID, fullName: "Arjun Mehta", role: "manager", status: "active", managerId: null, directReportCount: "2" },
    ]);

    const user = await getSessionUser(ARJUN_ID);

    expect(user?.directReportCount).toBe(2);
    const [query] = fake.queries;
    expect(query.text).toContain('as "directReportCount"');
    expect(query.text).toMatch(/manager_id = \w+\.id/);
    expect(query.text).toContain("status <> 'exited'");
  });
});
