import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize, employeeTarget, leaveRequestTarget } from "@/lib/auth/guard";
import { applyForLeave, approveLeave, cancelLeave, endLeaveEarly, recordLeave, undoApproval } from "@/lib/data/leave-changes";
import { undoSelectedAction } from "@/app/(app)/approvals/actions";
import type { Action, CurrentUser, EmployeeStatus } from "@/lib/types";

// Two corrections to leave, and HR's cancel (006 Story 10 checks 1 and 6; PRD LV-5, LV-6 and §5 red
// lines of 5 Dec 2026; tasks T071 and T072).
// - undoApproval(grant, today): the approver puts their approval back to waiting. The leave lock,
//   the request read, one update and one log row, in one transaction.
// - recordLeave(grant, input, today, now): HR records leave for someone, approved at once. The leave
//   lock, the person, the person's snapshot (the same five reads as applying, so the balance check
//   is in the same transaction), one insert and one log row.
// - cancelLeave(grant, today) with HR's grant: the same change as the person's own cancel; HR is the
//   log row's actor.
// The database client is the fake in tests/helpers/fake-tx.ts, so no test reaches a database. Every
// grant is a real one from authorize(), with the session and the lookups mocked.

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
  getEmployeeFacts:
    vi.fn<(id: string) => Promise<{ id: string; managerId: string | null; status?: EmployeeStatus } | null>>(),
  listDemoUsers: vi.fn(),
  getLeaveRequestFacts:
    vi.fn<(id: string) => Promise<{ requestId: string; employeeId: string; managerId: string | null } | null>>(),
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
vi.mock("@/lib/data/leave-facts", () => ({ getLeaveRequestFacts: mocks.getLeaveRequestFacts }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
// The batch Undo (below) revalidates the pages, and reads the company's time zone for today.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/config", () => ({ getConfig: () => ({ COMPANY_TIME_ZONE: "Asia/Kolkata" }) }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const TODAY = "2026-12-04";
const NOW = "2026-12-04T10:00:00.000Z";

const SARA_ID = "5c7e9a1b-2d4f-4a6b-8c0d-3e5f7a9b1c33";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d01";
const ANNUAL_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01";

const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: PRIYA_ID,
  directReportCount: 1,
};
const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 1,
};

const LOCK = "pg_advisory_xact_lock";
const REQUESTS_READ = "from leave_requests";
const EMPLOYEES_READ = "from employees";
const TYPES_READ = "from leave_types";
const ALLOCATIONS_READ = "from leave_allocations";
const HOLIDAYS_READ = "from holidays";
const REQUEST_UPDATE = "update leave_requests";
const REQUEST_INSERT = "insert into leave_requests";
const LOG_INSERT = "insert into activity_log";
const RECORD_LOG_READ = "from activity_log";

function storedRequest(overrides: Record<string, unknown> = {}) {
  return {
    id: REQUEST_ID,
    employeeId: SARA_ID,
    leaveTypeId: ANNUAL_ID,
    startDate: "2026-12-07",
    endDate: "2026-12-09",
    halfDay: false,
    reason: null,
    status: "approved",
    decidedBy: ARJUN_ID,
    decidedAt: "2026-12-04 09:00:00+00",
    decisionComment: null,
    ...overrides,
  };
}

/** A grant for an action on Sara's request, signed in as `user`. */
async function requestGrant(user: CurrentUser, action: Action) {
  mocks.readSessionEmployeeId.mockResolvedValue(user.id);
  mocks.getSessionUser.mockResolvedValue(user);
  mocks.getLeaveRequestFacts.mockResolvedValue({ requestId: REQUEST_ID, employeeId: SARA_ID, managerId: ARJUN_ID });
  const target = await leaveRequestTarget(REQUEST_ID);
  if (!target) throw new Error("Sara's request should be found");
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`${user.fullName} should be allowed ${action}`);
  return result.grant;
}

/** A grant for an action on Sara's record, signed in as `user`. */
async function personGrant(user: CurrentUser, action: Action) {
  mocks.readSessionEmployeeId.mockResolvedValue(user.id);
  mocks.getSessionUser.mockResolvedValue(user);
  mocks.getEmployeeFacts.mockResolvedValue({ id: SARA_ID, managerId: ARJUN_ID, status: "active" });
  const target = await employeeTarget(SARA_ID);
  if (!target) throw new Error("Sara should be found");
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`${user.fullName} should be allowed ${action}`);
  return result.grant;
}

function writes() {
  return fake.queries.filter((q) => /\b(insert|update|delete)\b/i.test(q.text));
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

// ---------------------------------------------------------------------------------------------
// undoApproval
// ---------------------------------------------------------------------------------------------

describe("undoApproval: the grant", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await requestGrant(arjun, "leave.approve");
    await expect(undoApproval(grant, TODAY)).rejects.toThrow(
      'A grant for "leave.approve" was used where only [leave.undo_approve] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });
});

describe("undoApproval: one transaction", () => {
  it("the lock, the request, the update back to waiting, then one log row with Arjun as actor", async () => {
    const grant = await requestGrant(arjun, "leave.undo_approve");
    fake.queueRows(REQUESTS_READ, [storedRequest()]);

    const result = await undoApproval(grant, TODAY);

    expect(result).toEqual({ ok: true, requestId: REQUEST_ID });
    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(5);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(REQUESTS_READ);
    expect(order[2]).toContain(RECORD_LOG_READ);
    expect(order[3]).toContain(REQUEST_UPDATE);
    expect(order[4]).toContain(LOG_INSERT);

    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).toBe(
      "update leave_requests set status = $1, decided_by = null, decided_at = null, decision_comment = null where id = $2 and status = $3 and decided_by = $4",
    );
    expect(update.values).toEqual(["pending", REQUEST_ID, "approved", ARJUN_ID]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      ARJUN_ID,
      "leave.undo_approve",
      "leave_request",
      REQUEST_ID,
      { json: { status: "approved", decided_by: ARJUN_ID, decided_at: "2026-12-04 09:00:00+00", decision_comment: null } },
      { json: { status: "pending", decided_by: null, decided_at: null, decision_comment: null } },
    ]);

    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it.each([
    ["the leave has started", storedRequest({ startDate: TODAY }), "undo_leave_started"],
    ["someone else approved it", storedRequest({ decidedBy: PRIYA_ID }), "not_your_approval"],
    ["it is no longer approved", storedRequest({ status: "cancelled" }), "not_approved"],
  ])("refused when %s: nothing written, rolled back", async (_name, row, formError) => {
    const grant = await requestGrant(arjun, "leave.undo_approve");
    fake.queueRows(REQUESTS_READ, [row]);

    const result = await undoApproval(grant, TODAY);

    expect(result).toMatchObject({ ok: false, formError });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("asks, in the same transaction, whether HR recorded this request (its leave.record log row)", async () => {
    const grant = await requestGrant(arjun, "leave.undo_approve");
    fake.queueRows(REQUESTS_READ, [storedRequest()]);

    await undoApproval(grant, TODAY);

    const [read] = fake.queriesWith(RECORD_LOG_READ);
    expect(read.text).toContain("action = 'leave.record'");
    expect(read.text).toContain("entity_type = 'leave_request'");
    expect(read.values).toEqual([REQUEST_ID]);
    expect(read.handle).toBe(fake.transactions[0].handle);
  });

  it("refused when HR recorded the leave, even for the HR user who recorded it: nothing written, rolled back", async () => {
    const grant = await requestGrant(priya, "leave.undo_approve");
    fake.queueRows(REQUESTS_READ, [storedRequest({ decidedBy: PRIYA_ID })]);
    fake.queueRows(RECORD_LOG_READ, [{ recorded: 1 }]);

    const result = await undoApproval(grant, TODAY);

    expect(result).toMatchObject({ ok: false, formError: "undo_recorded_leave" });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("refused when the request is no longer there", async () => {
    const grant = await requestGrant(arjun, "leave.undo_approve");
    const result = await undoApproval(grant, TODAY);
    expect(result).toMatchObject({ ok: false, formError: "not_found" });
    expect(writes()).toEqual([]);
  });
});

// Undo after Approve selected (006 Story 12 check 8; LV-5; task T158), end to end on the fake
// database: the real action, the real guard and the real undoApproval. Arjun undoes two of his
// approvals; the second has started. Each is its own undo: its own can() check, transaction and log
// row. The first goes back to waiting; the second is refused under the lock, writes nothing and
// stays approved.
describe("undoSelectedAction: one undone, one that has started", () => {
  const STARTED_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d02";

  it("undoes the first in its own transaction with its own log row, and keeps the second approved", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(NOW));
    try {
      mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
      mocks.getSessionUser.mockResolvedValue(arjun);
      // Each request's row is queued when the guard looks it up, just before its own undo.
      mocks.getLeaveRequestFacts.mockImplementation(async (requestId: string) => {
        fake.queueRows(
          REQUESTS_READ,
          [requestId === REQUEST_ID ? storedRequest() : storedRequest({ id: STARTED_ID, startDate: "2026-12-01", endDate: "2026-12-09" })],
        );
        return { requestId, employeeId: SARA_ID, managerId: ARJUN_ID };
      });
      const data = new FormData();
      data.append("request", REQUEST_ID);
      data.append("request", STARTED_ID);

      await expect(undoSelectedAction("approvals", data)).rejects.toThrow(
        `redirect(/approvals?notice=selected_undone&undone=${REQUEST_ID}&kept=${STARTED_ID}.undo_leave_started&n=`,
      );

      expect(fake.transactions.map((t) => t.state)).toEqual(["committed", "rolled_back"]);
      for (const transaction of fake.transactions) {
        const own = fake.queries.filter((q) => q.handle === transaction.handle);
        expect(own[0].text).toContain(LOCK);
      }
      const updates = fake.queriesWith(REQUEST_UPDATE);
      expect(updates).toHaveLength(1);
      expect(updates[0].values).toEqual(["pending", REQUEST_ID, "approved", ARJUN_ID]);
      const logs = fake.queriesWith(LOG_INSERT);
      expect(logs).toHaveLength(1);
      expect(logs[0].values.slice(0, 4)).toEqual([ARJUN_ID, "leave.undo_approve", "leave_request", REQUEST_ID]);
      // The change and its log row share the first transaction; nothing is written in the second.
      expect(writes().every((q) => q.handle === fake.transactions[0].handle)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("someone else's approval, or his own leave, is refused by the guard and begins nothing", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
    mocks.getSessionUser.mockResolvedValue(arjun);
    mocks.getLeaveRequestFacts.mockImplementation(async (requestId: string) => ({ requestId, employeeId: ARJUN_ID, managerId: PRIYA_ID }));
    const data = new FormData();
    data.append("request", REQUEST_ID);

    await expect(undoSelectedAction("approvals", data)).rejects.toThrow(
      `redirect(/approvals?notice=selected_undone&undone=&kept=${REQUEST_ID}.no_access&n=`,
    );
    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------------------------
// recordLeave
// ---------------------------------------------------------------------------------------------

const LEAVE_TYPE_ROWS = [{ id: ANNUAL_ID, name: "Annual", daysPerYear: "18.0", isActive: true, sortOrder: 1 }];
const ALLOCATION_ROWS = [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "18.0" }];
const GOOD = { leaveTypeId: ANNUAL_ID, startDate: "2026-12-07", endDate: "2026-12-09", reason: "Called in sick" };

function queuePersonAndSnapshot({
  person = { status: "active", fullName: "Sara Khan" } as unknown,
  requests = [] as unknown[],
  allocations = ALLOCATION_ROWS as unknown[],
} = {}) {
  fake.queueRows(EMPLOYEES_READ, person === null ? [] : [person]);
  fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
  fake.queueRows(ALLOCATIONS_READ, allocations);
  fake.queueRows(REQUESTS_READ, requests);
  fake.queueRows(HOLIDAYS_READ, [{ date: "2026-12-25" }]);
  fake.queueRows("join_date", [{ joinDate: "2020-01-01" }]);
}

describe("recordLeave: the grant", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await personGrant(priya, "leave.view");
    await expect(recordLeave(grant, GOOD, TODAY, NOW)).rejects.toThrow(
      'A grant for "leave.view" was used where only [leave.record] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
  });
});

describe("recordLeave: one transaction", () => {
  it("the lock, the person, the snapshot, one insert as approved by Priya, then one log row", async () => {
    const grant = await personGrant(priya, "leave.record");
    queuePersonAndSnapshot();

    const result = await recordLeave(grant, { ...GOOD, employeeId: PRIYA_ID }, TODAY, NOW);

    expect(result).toMatchObject({ ok: true });
    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(9);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(EMPLOYEES_READ);
    expect(order[2]).toContain(TYPES_READ);
    expect(order[3]).toContain(ALLOCATIONS_READ);
    expect(order[4]).toContain(REQUESTS_READ);
    expect(order[5]).toContain(HOLIDAYS_READ);
    expect(order[6]).toContain("join_date");
    expect(order[7]).toContain(REQUEST_INSERT);
    expect(order[8]).toContain(LOG_INSERT);

    // Every read is about Sara, the grant's person, whatever the form said.
    expect(fake.queries[1].values).toEqual([SARA_ID]);
    const [insert] = fake.queriesWith(REQUEST_INSERT);
    expect(insert.values.slice(1)).toEqual([
      SARA_ID,
      ANNUAL_ID,
      "2026-12-07",
      "2026-12-09",
      false,
      "Called in sick",
      "approved",
      PRIYA_ID,
      NOW,
    ]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values.slice(0, 3)).toEqual([PRIYA_ID, "leave.record", "leave_request"]);
    expect(log.values[4]).toBeNull();
    expect(log.values[5]).toEqual({
      json: expect.objectContaining({ employee_id: SARA_ID, status: "approved", decided_by: PRIYA_ID }),
    });

    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("checks the balance inside the transaction: 2 days given, 3 asked, refused and nothing written", async () => {
    const grant = await personGrant(priya, "leave.record");
    queuePersonAndSnapshot({ allocations: [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "2.0" }] });

    const result = await recordLeave(grant, GOOD, TODAY, NOW);

    expect(result).toMatchObject({ ok: false, fieldErrors: { leaveTypeId: "record_over_balance" } });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("refuses an overlap with Sara's approved leave", async () => {
    const grant = await personGrant(priya, "leave.record");
    queuePersonAndSnapshot({ requests: [storedRequest({ startDate: "2026-12-08", endDate: "2026-12-08" })] });

    const result = await recordLeave(grant, GOOD, TODAY, NOW);
    expect(result).toMatchObject({ ok: false, fieldErrors: { startDate: "record_overlap" } });
    expect(writes()).toEqual([]);
  });

  it("refuses with no reason", async () => {
    const grant = await personGrant(priya, "leave.record");
    queuePersonAndSnapshot();

    const result = await recordLeave(grant, { ...GOOD, reason: " " }, TODAY, NOW);
    expect(result).toMatchObject({ ok: false, fieldErrors: { reason: "record_reason_required" } });
    expect(writes()).toEqual([]);
  });

  it("refuses an exited person", async () => {
    const grant = await personGrant(priya, "leave.record");
    queuePersonAndSnapshot({ person: { status: "exited", fullName: "Sara Khan" } });

    const result = await recordLeave(grant, GOOD, TODAY, NOW);
    expect(result).toMatchObject({ ok: false, formError: "record_person_exited" });
    expect(writes()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// cancelLeave with HR's grant
// ---------------------------------------------------------------------------------------------

describe("cancelLeave: HR cancels Sara's leave, as Sara could", () => {
  it("Priya's leave.cancel grant on Sara's approved request: one update and one log row with Priya as actor", async () => {
    const grant = await requestGrant(priya, "leave.cancel");
    fake.queueRows(REQUESTS_READ, [storedRequest()]);

    const result = await cancelLeave(grant, TODAY);

    expect(result).toEqual({ ok: true, requestId: REQUEST_ID });
    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "leave.cancel",
      "leave_request",
      REQUEST_ID,
      { json: { status: "approved" } },
      { json: { status: "cancelled" } },
    ]);
  });

  it("the same rule as Sara's own cancel: approved leave that has started is refused", async () => {
    const grant = await requestGrant(priya, "leave.cancel");
    fake.queueRows(REQUESTS_READ, [storedRequest({ startDate: TODAY })]);

    const result = await cancelLeave(grant, TODAY);
    expect(result).toMatchObject({ ok: false, formError: "leave_started" });
    expect(writes()).toEqual([]);
  });

  it("a manager can't get a leave.cancel grant for a report's request", async () => {
    await expect(requestGrant(arjun, "leave.cancel")).rejects.toThrow("should be allowed leave.cancel");
  });
});

// ---------------------------------------------------------------------------------------------
// endLeaveEarly (006 Story 10 check 13; LV-6 red line of 5 Dec 2026; task T077)
// ---------------------------------------------------------------------------------------------

describe("endLeaveEarly", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await requestGrant(priya, "leave.cancel");
    await expect(endLeaveEarly(grant, TODAY)).rejects.toThrow(
      'A grant for "leave.cancel" was used where only [leave.end_early] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
  });

  it("leave in progress: the lock, the request, its holidays, one update of the end date, one log row", async () => {
    const grant = await requestGrant(priya, "leave.end_early");
    fake.queueRows(REQUESTS_READ, [storedRequest({ startDate: "2026-11-30", endDate: "2026-12-09" })]);

    const result = await endLeaveEarly(grant, TODAY);

    expect(result).toEqual({ ok: true, requestId: REQUEST_ID, outcome: "shortened", daysBack: 4 });
    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(5);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(REQUESTS_READ);
    expect(order[2]).toContain(HOLIDAYS_READ);
    expect(order[3]).toContain(REQUEST_UPDATE);
    expect(order[4]).toContain(LOG_INSERT);

    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).toBe(
      "update leave_requests set end_date = $1 where id = $2 and status = $3 and end_date = $4",
    );
    expect(update.values).toEqual(["2026-12-03", REQUEST_ID, "approved", "2026-12-09"]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "leave.end_early",
      "leave_request",
      REQUEST_ID,
      { json: { status: "approved", end_date: "2026-12-09" } },
      { json: { status: "approved", end_date: "2026-12-03" } },
    ]);
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("its first day: the status becomes cancelled", async () => {
    const grant = await requestGrant(priya, "leave.end_early");
    fake.queueRows(REQUESTS_READ, [storedRequest({ startDate: TODAY, endDate: "2026-12-09" })]);

    const result = await endLeaveEarly(grant, TODAY);

    expect(result).toMatchObject({ ok: true, outcome: "cancelled" });
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).toBe("update leave_requests set status = $1 where id = $2 and status = $3 and end_date = $4");
    expect(update.values).toEqual(["cancelled", REQUEST_ID, "approved", "2026-12-09"]);
  });

  it("leave that has fully ended: refused, nothing written", async () => {
    const grant = await requestGrant(priya, "leave.end_early");
    fake.queueRows(REQUESTS_READ, [storedRequest({ startDate: "2026-11-30", endDate: "2026-12-03" })]);

    const result = await endLeaveEarly(grant, TODAY);

    expect(result).toMatchObject({ ok: false, formError: "end_leave_over" });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// ---------------------------------------------------------------------------------------------
// approveLeave with a note (006 Story 10 check 14; LV-5 red line of 5 Dec 2026; task T078)
// ---------------------------------------------------------------------------------------------

describe("approveLeave: an optional note", () => {
  function queueApprovable() {
    fake.queueRows(REQUESTS_READ, [storedRequest({ status: "pending", decidedBy: null, decidedAt: null })]);
    fake.queueRows(EMPLOYEES_READ, [{ status: "active", fullName: "Sara Khan" }]);
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(ALLOCATIONS_READ, ALLOCATION_ROWS);
  }

  it("with a note: the update sets decision_comment too, in the same transaction as the log row that holds it", async () => {
    const grant = await requestGrant(arjun, "leave.approve");
    queueApprovable();

    const result = await approveLeave(grant, NOW, { note: "Enjoy the break" });

    expect(result).toEqual({ ok: true, requestId: REQUEST_ID });
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).toBe(
      "update leave_requests set status = $1, decided_by = $2, decided_at = $3, decision_comment = $4 where id = $5 and status = $6",
    );
    expect(update.values).toEqual(["approved", ARJUN_ID, NOW, "Enjoy the break", REQUEST_ID, "pending"]);
    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values[5]).toEqual({
      json: { status: "approved", decided_by: ARJUN_ID, decided_at: NOW, decision_comment: "Enjoy the break" },
    });
    expect(update.handle).toBe(log.handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("without a note: one click, the update names no comment", async () => {
    const grant = await requestGrant(arjun, "leave.approve");
    queueApprovable();

    await approveLeave(grant, NOW);

    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).not.toContain("decision_comment");
  });

  it("a note over 500 characters: refused, nothing written", async () => {
    const grant = await requestGrant(arjun, "leave.approve");
    queueApprovable();

    const result = await approveLeave(grant, NOW, { note: "x".repeat(501) });

    expect(result).toMatchObject({ ok: false, fieldErrors: { comment: "note_too_long" } });
    expect(writes()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// applyForLeave across New Year (006 Story 10 check 18; LV-2 red line of 5 Dec 2026; task T083)
// ---------------------------------------------------------------------------------------------

describe("applyForLeave: across New Year", () => {
  it("one transaction: two inserts, one per year, and two leave.apply log rows", async () => {
    const grant = await personGrant({ ...arjun, id: SARA_ID, role: "employee", managerId: ARJUN_ID, directReportCount: 0 }, "leave.apply");
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(ALLOCATIONS_READ, ALLOCATION_ROWS);

    const result = await applyForLeave(
      grant,
      { leaveTypeId: ANNUAL_ID, startDate: "2026-12-29", endDate: "2027-01-02", reason: "Trip" },
      TODAY,
    );

    expect(result).toMatchObject({ ok: true });
    const inserts = fake.queriesWith(REQUEST_INSERT);
    expect(inserts).toHaveLength(2);
    expect(inserts[0].values.slice(3, 5)).toEqual(["2026-12-29", "2026-12-31"]);
    expect(inserts[1].values.slice(3, 5)).toEqual(["2027-01-01", "2027-01-02"]);
    const logs = fake.queriesWith(LOG_INSERT);
    expect(logs.map((log) => log.values[1])).toEqual(["leave.apply", "leave.apply"]);
    expect(logs.map((log) => log.values[3])).toEqual([inserts[0].values[0], inserts[1].values[0]]);
    expect(new Set(fake.queries.map((q) => q.handle)).size).toBe(1);
    expect(fake.transactions[0].state).toBe("committed");
  });
});
