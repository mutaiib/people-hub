import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { getApplyChoices, getLeaveOverview, listPendingForApprover } from "@/lib/data/leave";
import type { CurrentUser } from "@/lib/types";

// Every read that works out a balance uses the late-joiner rule and the days HR set for one person
// (006 Story 9 checks 4 and 6; PRD LV-1 and LV-7, red lines of 5 Dec 2026;
// specs/006-ui-polish/contracts/balances.md; task T057): the cards (My leave, Home, a person's
// leave and the assistant's balance tool all read getLeaveOverview), the apply form's cards, and
// the approval list's "available". The database client is the fake in tests/helpers/fake-tx.ts;
// the grant is a real one from authorize(), with the session mocked as lib/data/leave.test.ts does.

const { fake } = await vi.hoisted(async () => {
  const { createFakeSql } = await import("@/tests/helpers/fake-tx");
  return { fake: createFakeSql() };
});

const mocks = vi.hoisted(() => ({
  readSessionEmployeeId: vi.fn<() => Promise<string | null>>(),
  getSessionUser: vi.fn<(id: string) => Promise<CurrentUser | null>>(),
}));

vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));
vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: mocks.readSessionEmployeeId,
  setSession: vi.fn(),
  clearSession: vi.fn(),
}));
vi.mock("@/lib/data/employees", () => ({
  getSessionUser: mocks.getSessionUser,
  getEmployeeFacts: vi.fn(),
  listDemoUsers: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
}));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const ANNUAL_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01";
const SICK_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c02";

const sara: CurrentUser = {
  id: SARA_ID,
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
  directReportCount: 0,
};
const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: null,
  directReportCount: 1,
};

const TYPE_ROWS = [
  { id: ANNUAL_ID, name: "Annual", daysPerYear: "18.0", isActive: true, sortOrder: 1 },
  { id: SICK_ID, name: "Sick", daysPerYear: "10.0", isActive: true, sortOrder: 2 },
];

/** Sara joined on 1 June 2026: 7 months left, so Annual 18 → 10.5 and Sick 10 → 5.5 in 2026. */
const JOINED_JUNE = [{ joinDate: "2026-06-01" }];

async function grantAs(person: CurrentUser, action: "leave.view" | "leave.apply" | "leave.list_pending") {
  mocks.readSessionEmployeeId.mockResolvedValue(person.id);
  mocks.getSessionUser.mockResolvedValue(person);
  const target =
    action === "leave.list_pending"
      ? ({ kind: "none" } as const)
      : ({ kind: "employee", employeeId: SARA_ID, managerId: ARJUN_ID } as const);
  const gate = await authorize(action, target);
  if (!gate.ok) throw new Error(`No grant for ${person.fullName}`);
  return gate.grant;
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("getLeaveOverview (My leave, Home, a person's leave, the assistant's balances)", () => {
  it("cuts a June joiner's days in 2026 and says why; the join date is read for the granted person", async () => {
    const grant = await grantAs(sara, "leave.view");
    fake.queueRows("from leave_types", TYPE_ROWS);
    fake.queueRows("join_date", JOINED_JUNE);

    const { cards } = await getLeaveOverview(grant, 2026);

    expect(cards.map((card) => card.allocated)).toEqual([10.5, 5.5]);
    expect(cards[0]?.given).toEqual({
      days: 10.5,
      why: "joined_this_year",
      yearlyDays: 18,
      monthsLeft: 7,
    });
    const joinRead = fake.queriesWith("join_date");
    expect(joinRead).toHaveLength(1);
    expect(joinRead[0]?.values).toEqual([SARA_ID]);
  });

  it("a company row is cut too in the join year: 20 × 7 ÷ 12 = 11.67 → 11.5; no allocation reason is read", async () => {
    const grant = await grantAs(sara, "leave.view");
    fake.queueRows("from leave_types", TYPE_ROWS);
    fake.queueRows("from leave_allocations", [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "20.0" }]);
    fake.queueRows("join_date", JOINED_JUNE);

    const { cards } = await getLeaveOverview(grant, 2026);

    expect(cards[0]).toMatchObject({ allocated: 11.5, given: { why: "joined_this_year", yearlyDays: 20 } });
    expect(fake.queriesWith("from leave_allocations")[0]?.text).not.toContain("reason");
  });

  it("the next year is not cut", async () => {
    const grant = await grantAs(sara, "leave.view");
    fake.queueRows("from leave_types", TYPE_ROWS);
    fake.queueRows("join_date", JOINED_JUNE);

    const { cards } = await getLeaveOverview(grant, 2027);
    expect(cards.map((card) => card.allocated)).toEqual([18, 10]);
  });

  it("lists each request that used or holds days on its card", async () => {
    const grant = await grantAs(sara, "leave.view");
    fake.queueRows("from leave_types", TYPE_ROWS);
    fake.queueRows("from leave_requests", [
      {
        id: "r1",
        leaveTypeId: ANNUAL_ID,
        typeName: "Annual",
        startDate: "2026-08-03",
        endDate: "2026-08-04",
        halfDay: false,
        reason: null,
        status: "approved",
        decidedByName: "Arjun Mehta",
        decisionComment: null,
      },
    ]);
    fake.queueRows("join_date", JOINED_JUNE);

    const { cards } = await getLeaveOverview(grant, 2026);
    expect(cards[0]?.requests).toEqual([
      { id: "r1", startDate: "2026-08-03", endDate: "2026-08-04", halfDay: false, status: "approved", days: 2 },
    ]);
    expect(cards[0]?.available).toBe(8.5);
  });
});

describe("getApplyChoices (the apply form's cards)", () => {
  it("cuts a June joiner's days in 2026", async () => {
    const grant = await grantAs(sara, "leave.apply");
    fake.queueRows("from leave_types", TYPE_ROWS);
    fake.queueRows("join_date", JOINED_JUNE);

    const { cards } = await getApplyChoices(grant, 2026);
    expect(cards.map((card) => card.allocated)).toEqual([10.5, 5.5]);
    expect(fake.queriesWith("join_date")[0]?.values).toEqual([SARA_ID]);
  });
});

describe("listPendingForApprover (the approval list's available days)", () => {
  it("a June joiner's 2026 request shows the cut days as available: 10.5 − 2 pending = 8.5", async () => {
    const grant = await grantAs(arjun, "leave.list_pending");
    fake.queueRows("where r.status = 'pending'", [
      {
        requestId: "10000000-0000-4000-8000-000000000001",
        employeeId: SARA_ID,
        fullName: "Sara Khan",
        managerId: ARJUN_ID,
        managerName: "Arjun Mehta",
        leaveTypeId: ANNUAL_ID,
        typeName: "Annual",
        startDate: "2026-12-14",
        endDate: "2026-12-15",
        halfDay: false,
        reason: null,
      },
    ]);
    fake.queueRows("from leave_types", [{ id: ANNUAL_ID, daysPerYear: "18.0" }]);
    fake.queueRows("from leave_allocations", [
      { employeeId: SARA_ID, leaveTypeId: ANNUAL_ID, year: 2026, days: "18.0" },
    ]);
    fake.queueRows("and status in ('pending', 'approved')", [
      {
        employeeId: SARA_ID,
        leaveTypeId: ANNUAL_ID,
        startDate: "2026-12-14",
        endDate: "2026-12-15",
        halfDay: false,
        status: "pending",
      },
    ]);
    fake.queueRows("join_date", [{ id: SARA_ID, joinDate: "2026-06-01" }]);

    const rows = await listPendingForApprover(grant, "mine");
    expect(rows.map((row) => row.available)).toEqual([8.5]);
  });

  it("a company row is cut in the list too: 20 × 7 ÷ 12 → 11.5 available", async () => {
    const grant = await grantAs(arjun, "leave.list_pending");
    fake.queueRows("where r.status = 'pending'", [
      {
        requestId: "10000000-0000-4000-8000-000000000001",
        employeeId: SARA_ID,
        fullName: "Sara Khan",
        managerId: ARJUN_ID,
        managerName: "Arjun Mehta",
        leaveTypeId: ANNUAL_ID,
        typeName: "Annual",
        startDate: "2026-12-14",
        endDate: "2026-12-15",
        halfDay: false,
        reason: null,
      },
    ]);
    fake.queueRows("from leave_types", [{ id: ANNUAL_ID, daysPerYear: "18.0" }]);
    fake.queueRows("from leave_allocations", [
      { employeeId: SARA_ID, leaveTypeId: ANNUAL_ID, year: 2026, days: "20.0" },
    ]);
    fake.queueRows("join_date", [{ id: SARA_ID, joinDate: "2026-06-01" }]);

    const rows = await listPendingForApprover(grant, "mine");
    expect(rows.map((row) => row.available)).toEqual([11.5]);
  });
});
