import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertGrant, authorize, employeeTarget, leaveRequestTarget, type Grant } from "@/lib/auth/guard";
import { applyForLeave, approveLeave, cancelLeave, rejectLeave } from "@/lib/data/leave-changes";
import { approveSelectedAction } from "@/app/(app)/approvals/actions";
import { can } from "@/lib/domain/permissions";
import type { FakeHandle } from "@/tests/helpers/fake-tx";
import type { Action, CurrentUser, EmployeeStatus } from "@/lib/types";

// applyForLeave(grant, input, today): a person applies for leave. The leave lock, the snapshot
// reads, the new request and its one log row, all in one transaction (contracts/changes.md §2,
// "lib/data/leave-changes.ts"; research.md 6; data-model.md "leave_requests: what each change
// sets" and "activity_log"; tasks T021 and T022). The database client is the fake in
// tests/helpers/fake-tx.ts, so no test reaches a database. Every grant is a real one from
// authorize(), with the session and the lookups mocked as lib/data/people-changes.test.ts does
// (contracts/changes.md §2, "Grants in tests").
//
// cancelLeave(grant, today): a person cancels their own request. The leave lock, the request read
// by the grant's id, one update of its status and one log row, all in one transaction (tasks T035
// and T036). Its grants come from leaveRequestTarget() and authorize().
//
// approveLeave(grant, now) and rejectLeave(grant, input, now): a manager or HR decides a request.
// The leave lock, the request, the requester and (for approve) the requester's snapshot, then one
// update and one log row, all in one transaction: the balance check and the approval share it
// (tasks T028 and T029). Their grants come from leaveRequestTarget() and authorize().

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

vi.mock("@/lib/data/leave-facts", () => ({
  getLeaveRequestFacts: mocks.getLeaveRequestFacts,
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

// Approve selected (below) revalidates the pages after its approvals.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

vi.mock("@/lib/domain/permissions", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/domain/permissions")>();
  return { ...real, can: vi.fn(real.can) };
});

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged, so no result is kept from one test to the next.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Today is Friday 4 December 2026, in the company's time zone.
const TODAY = "2026-12-04";

const SARA_ID = "5c7e9a1b-2d4f-4a6b-8c0d-3e5f7a9b1c33";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";

const ANNUAL_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01";
const SICK_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c02";
const UNPAID_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c03";
const STUDY_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c04";

const sara: CurrentUser = {
  id: SARA_ID,
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
  directReportCount: 0,
};

// The rows the snapshot reads get back, as the driver gives them: numeric columns as text, and
// dates as YYYY-MM-DD text because the queries read them with ::text.
const LEAVE_TYPE_ROWS = [
  { id: ANNUAL_ID, name: "Annual", daysPerYear: "18.0", isActive: true, sortOrder: 1 },
  { id: SICK_ID, name: "Sick", daysPerYear: "10.0", isActive: true, sortOrder: 2 },
  { id: UNPAID_ID, name: "Unpaid", daysPerYear: null, isActive: true, sortOrder: 3 },
  { id: STUDY_ID, name: "Study", daysPerYear: "5.0", isActive: false, sortOrder: 4 },
];
const ALLOCATION_ROWS = [
  { leaveTypeId: ANNUAL_ID, year: 2026, days: "18.0" },
  { leaveTypeId: ANNUAL_ID, year: 2027, days: "18.0" },
];
const HOLIDAY_ROWS = [{ date: "2026-12-25" }, { date: "2027-01-26" }];

/** One of Sara's stored requests, as the snapshot query names its columns. */
function storedRequest(id: string, startDate: string, endDate: string, status: string) {
  return {
    id,
    employeeId: SARA_ID,
    leaveTypeId: ANNUAL_ID,
    startDate,
    endDate,
    halfDay: false,
    reason: null,
    status,
    decidedBy: status === "pending" ? null : ARJUN_ID,
    decidedAt: status === "pending" ? null : "2026-11-02 09:00:00+00",
    decisionComment: null,
  };
}

/** A good apply form: Annual, Monday 7 to Wednesday 9 December 2026, 3 working days. */
const goodInput: Record<string, string | undefined> = {
  leaveTypeId: ANNUAL_ID,
  startDate: "2026-12-07",
  endDate: "2026-12-09",
  reason: "Family visit",
};

const LOCK = "pg_advisory_xact_lock";
const TYPES_READ = "from leave_types";
const ALLOCATIONS_READ = "from leave_allocations";
const REQUESTS_READ = "from leave_requests";
const HOLIDAYS_READ = "from holidays";
const REQUEST_INSERT = "insert into leave_requests";
const LOG_INSERT = "insert into activity_log";

/** The rows the four snapshot reads return. */
function queueSnapshot({
  allocations = ALLOCATION_ROWS,
  requests = [] as unknown[],
}: { allocations?: unknown[]; requests?: unknown[] } = {}) {
  fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
  fake.queueRows(ALLOCATIONS_READ, allocations);
  fake.queueRows(REQUESTS_READ, requests);
  fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);
}

/** Sara's grant for an action on her own record, through employeeTarget() and authorize(). */
async function sarasGrant(action: Action = "leave.apply") {
  mocks.readSessionEmployeeId.mockResolvedValue(sara.id);
  mocks.getSessionUser.mockResolvedValue(sara);
  mocks.getEmployeeFacts.mockResolvedValue({ id: SARA_ID, managerId: ARJUN_ID, status: "active" });
  const target = await employeeTarget(SARA_ID);
  if (!target) throw new Error("Sara's record should be found");
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`Sara should be allowed ${action}`);
  return { grant: result.grant, target };
}

/** Queries that write: any insert, update or delete. */
function writes() {
  return fake.queries.filter((q) => /\b(insert|update|delete)\b/i.test(q.text));
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("applyForLeave: the grant", () => {
  it("a grant for another action throws before any query", async () => {
    const { grant } = await sarasGrant("leave.view");

    await expect(applyForLeave(grant, goodInput, TODAY)).rejects.toThrow(
      'A grant for "leave.view" was used where only [leave.apply] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("a grant whose target is not an employee throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(sara.id);
    mocks.getSessionUser.mockResolvedValue(sara);
    // The real can() refuses leave.apply on any other kind of target. Here it says yes once, so
    // authorize() makes a real leave.apply grant whose only fault is its target.
    vi.mocked(can).mockReturnValueOnce(true);
    const result = await authorize("leave.apply", { kind: "none" });
    if (!result.ok) throw new Error("authorize() should have made the grant");
    expect(() => assertGrant(result.grant, "leave.apply")).not.toThrow();

    await expect(applyForLeave(result.grant, goodInput, TODAY)).rejects.toThrow(
      'A grant for a "none" target was used where an employee is needed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    [
      "a grant forged with a cast",
      async () => {
        const { target } = await sarasGrant();
        return { [Symbol("grant")]: true, user: sara, action: "leave.apply", target } as unknown as Grant;
      },
    ],
    ["a copy of a real grant", async () => ({ ...(await sarasGrant()).grant })],
  ])("%s: throws before any query, and begin is never called", async (_name, makeGrant) => {
    const grant = await makeGrant();
    queueSnapshot();

    await expect(applyForLeave(grant, goodInput, TODAY)).rejects.toThrow("This grant was not made by authorize().");

    // begin() records a transaction before anything else, so none means it was never called.
    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});

describe("applyForLeave: one transaction, one query at a time", () => {
  it.each([
    ["a good request", goodInput],
    ["a refused form", {}],
  ])("%s: the lock is the first query, and every query ran through the transaction's handle", async (_name, input) => {
    const { grant } = await sarasGrant();
    queueSnapshot();

    await applyForLeave(grant, input, TODAY);

    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7003)");
    expect(first.handle).toBe(handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
    // None through the shared client.
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
  });

  it("after the lock it reads the four parts of the snapshot, then inserts, then logs", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();

    await applyForLeave(grant, goodInput, TODAY);

    const order = fake.queries.map((q) => q.text);
    const at = (fragment: string) => order.findIndex((text) => text.includes(fragment));
    expect(at(LOCK)).toBe(0);
    for (const read of [TYPES_READ, ALLOCATIONS_READ, REQUESTS_READ, HOLIDAYS_READ]) {
      expect(fake.queriesWith(read)).toHaveLength(1);
      expect(at(read)).toBeGreaterThan(at(LOCK));
      expect(at(read)).toBeLessThan(at(REQUEST_INSERT));
    }
    expect(at(REQUEST_INSERT)).toBeLessThan(at(LOG_INSERT));
    expect(order.at(-1)).toContain(LOG_INSERT);
  });

  it("each query on the transaction's handle is answered before the next one starts", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();

    // Count the queries still waiting for an answer each time a new one starts. Each answer comes
    // a timer tick later, as a database's would, so queries started together (Promise.all, or one
    // left un-awaited) make the count above 1 (research.md 6).
    let waiting = 0;
    let mostWaiting = 0;
    const realBegin = fake.sql.begin;
    const begin = vi.spyOn(fake.sql, "begin").mockImplementation((fn) =>
      realBegin((tx) => {
        const counted = ((first: unknown, ...rest: unknown[]) => {
          const answer = (tx as (first: unknown, ...rest: unknown[]) => unknown)(first, ...rest);
          if (!(answer instanceof Promise)) return answer;
          waiting += 1;
          mostWaiting = Math.max(mostWaiting, waiting);
          return answer
            .then((rows) => new Promise((resolve) => setTimeout(() => resolve(rows), 0)))
            .finally(() => {
              waiting -= 1;
            });
        }) as FakeHandle;
        counted.json = tx.json;
        return fn(counted);
      }),
    );

    try {
      const result = await applyForLeave(grant, goodInput, TODAY);
      expect(result).toMatchObject({ ok: true });
    } finally {
      begin.mockRestore();
    }

    // The lock, five reads (the join date added by 006 T057), the insert and the log row.
    expect(fake.queries).toHaveLength(8);
    expect(mostWaiting).toBe(1);
  });
});

describe("applyForLeave: a late joiner (006 Story 9 check 4, task T057)", () => {
  it("reads the join date in the transaction; joined 1 December 2026 → 1.5 Annual days, so 3 days are refused and nothing is written", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();
    fake.queueRows("join_date", [{ joinDate: "2026-12-01" }]);

    const result = await applyForLeave(grant, goodInput, TODAY);

    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 1.5, needed: 3 },
    });
    const joinRead = fake.queriesWith("join_date");
    expect(joinRead).toHaveLength(1);
    expect(joinRead[0]?.values).toEqual([SARA_ID]);
    expect(fake.queriesWith(REQUEST_INSERT)).toHaveLength(0);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
  });

  it("a company row for Sara is cut too in her join year: 36 × 1 ÷ 12 = 3, so 3 days are accepted", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot({ allocations: [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "36.0" }] });
    fake.queueRows("join_date", [{ joinDate: "2026-12-01" }]);

    await expect(applyForLeave(grant, goodInput, TODAY)).resolves.toMatchObject({ ok: true });
  });

  it("the allocation read takes no reason: every row is the company's number", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();
    await applyForLeave(grant, goodInput, TODAY);
    expect(fake.queriesWith(ALLOCATIONS_READ)[0]?.text).not.toContain("reason");
  });
});

describe("applyForLeave: what it reads, writes and logs", () => {
  it("a good request: one insert into leave_requests and exactly one activity_log insert, through one handle", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();

    const result = await applyForLeave(grant, goodInput, TODAY);

    // The new request's id is made here, and it is the id written and logged.
    expect(result).toEqual({ ok: true, requestId: expect.stringMatching(UUID) });
    if (!result.ok) throw new Error("unreachable");
    const newId = result.requestId;

    const inserts = fake.queriesWith(REQUEST_INSERT);
    expect(inserts).toHaveLength(1);
    expect(inserts[0].text).toContain(
      "(id, employee_id, leave_type_id, start_date, end_date, half_day, reason, status)",
    );
    expect(inserts[0].values).toEqual([
      newId,
      SARA_ID,
      ANNUAL_ID,
      "2026-12-07",
      "2026-12-09",
      false,
      "Family visit",
      "pending",
    ]);

    // Exactly one log row: Sara applied, before null, and no day count in it.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values.slice(0, 5)).toEqual([SARA_ID, "leave.apply", "leave_request", newId, null]);
    expect(logInserts[0].values[5]).toEqual({
      json: {
        employee_id: SARA_ID,
        leave_type_id: ANNUAL_ID,
        start_date: "2026-12-07",
        end_date: "2026-12-09",
        half_day: false,
        reason: "Family visit",
        status: "pending",
      },
    });

    expect(writes()).toHaveLength(2);
    const handle = fake.transactions[0].handle;
    expect(inserts[0].handle).toBe(handle);
    expect(logInserts[0].handle).toBe(handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("the person is the grant's target, whatever ids the form holds", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();
    // Ids in the form are not fields: they must not choose the person.
    const input = { ...goodInput, employeeId: PRIYA_ID, employee_id: PRIYA_ID, id: PRIYA_ID };

    const result = await applyForLeave(grant, input, TODAY);

    expect(result).toMatchObject({ ok: true });
    // The person's own allocations and requests are read by the grant's id only.
    for (const read of [ALLOCATIONS_READ, REQUESTS_READ]) {
      const [query] = fake.queriesWith(read);
      expect(query.values).toEqual([SARA_ID]);
    }
    // Written and logged for Sara, never for the id in the form.
    const [insert] = fake.queriesWith(REQUEST_INSERT);
    expect(insert.values[1]).toBe(SARA_ID);
    expect(insert.values).not.toContain(PRIYA_ID);
    expect(insert.values[0]).not.toBe(PRIYA_ID);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[0]).toBe(SARA_ID);
    expect(logInsert.values[5]).toEqual({ json: expect.objectContaining({ employee_id: SARA_ID }) });
  });

  it("reads dates as YYYY-MM-DD text and the holidays of this year and next", async () => {
    const { grant } = await sarasGrant();
    queueSnapshot();

    await applyForLeave(grant, goodInput, TODAY);

    // A Date object from the driver would never match the form's text or the holiday set.
    const [requestsRead] = fake.queriesWith(REQUESTS_READ);
    expect(requestsRead.text).toContain("start_date::text");
    expect(requestsRead.text).toContain("end_date::text");
    const [holidaysRead] = fake.queriesWith(HOLIDAYS_READ);
    expect(holidaysRead.text).toContain("holiday_date::text");
    // This year and next, from `today`.
    const sent = JSON.stringify(holidaysRead.values);
    expect(sent).toContain("2026");
    expect(sent).toContain("2027");
  });

  it.each([
    [
      "an empty form",
      {},
      {},
      {
        ok: false,
        fieldErrors: {
          leaveTypeId: "leave_type_required",
          startDate: "start_date_required",
          endDate: "end_date_required",
        },
        details: { thisYear: 2026, nextYear: 2027 },
      },
    ],
    [
      "an inactive leave type",
      { ...goodInput, leaveTypeId: STUDY_ID },
      {},
      {
        ok: false,
        fieldErrors: { leaveTypeId: "leave_type_not_available" },
        details: { thisYear: 2026, nextYear: 2027 },
      },
    ],
    [
      "an overlap with a stored pending request",
      goodInput,
      { requests: [storedRequest("9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c01", "2026-12-08", "2026-12-08", "pending")] },
      {
        ok: false,
        fieldErrors: { startDate: "overlap" },
        details: { start: "2026-12-08", end: "2026-12-08", thisYear: 2026, nextYear: 2027 },
      },
    ],
    [
      "a stored holiday as the only day",
      { ...goodInput, startDate: "2026-12-25", endDate: "2026-12-25" },
      {},
      {
        ok: false,
        fieldErrors: { startDate: "no_working_days" },
        details: { thisYear: 2026, nextYear: 2027 },
      },
    ],
    [
      "more days than the stored allocation leaves",
      goodInput,
      { allocations: [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "2.0" }] },
      {
        ok: false,
        fieldErrors: { leaveTypeId: "over_balance" },
        details: { available: 2, needed: 3, typeName: "Annual", thisYear: 2026, nextYear: 2027 },
      },
    ],
  ])(
    "a refusal (%s) runs no insert, writes no log row, rolls back, and returns the refusal",
    async (_name, input, stored, expected) => {
      const { grant } = await sarasGrant();
      queueSnapshot(stored);

      const result = await applyForLeave(grant, input, TODAY);

      expect(result).toEqual(expected);
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );
});

// ---------------------------------------------------------------------------------------------
// cancelLeave(grant, today) (contracts/changes.md §2; data-model.md "leave_requests: what each
// change sets" and "activity_log"; FR-026 to FR-028; tasks T035 and T036).

/** Sara's request, as stored. The guard gives this id, whatever letter case was typed. */
const SARAS_REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d01";

const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: PRIYA_ID,
  directReportCount: 0,
};

const REQUEST_UPDATE = "update leave_requests";

/**
 * A grant for an action on Sara's request, signed in as `user`, through leaveRequestTarget() and
 * authorize(). `typedId` is the id as it came in; the facts give the stored one.
 */
async function requestGrant(user: CurrentUser, action: Action, typedId: string = SARAS_REQUEST_ID) {
  mocks.readSessionEmployeeId.mockResolvedValue(user.id);
  mocks.getSessionUser.mockResolvedValue(user);
  mocks.getLeaveRequestFacts.mockResolvedValue({
    requestId: SARAS_REQUEST_ID,
    employeeId: SARA_ID,
    managerId: ARJUN_ID,
  });
  const target = await leaveRequestTarget(typedId);
  if (!target) throw new Error("Sara's request should be found");
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`${user.fullName} should be allowed ${action} on Sara's request`);
  return { grant: result.grant, target };
}

/** The row the request read gets back: Sara's request, Annual, as the read names its columns. */
function queueSarasRequest(startDate: string, endDate: string, status: string) {
  fake.queueRows(REQUESTS_READ, [storedRequest(SARAS_REQUEST_ID, startDate, endDate, status)]);
}

describe("cancelLeave: the grant", () => {
  it.each([
    [
      "Arjun's real leave.reject grant for the same request",
      async () => (await requestGrant(arjun, "leave.reject")).grant,
      'A grant for "leave.reject" was used where only [leave.cancel] is allowed.',
    ],
    [
      "Sara's real leave.apply grant",
      async () => (await sarasGrant("leave.apply")).grant,
      'A grant for "leave.apply" was used where only [leave.cancel] is allowed.',
    ],
  ])("a grant for another action (%s) throws before any query", async (_name, makeGrant, message) => {
    const grant = await makeGrant();
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    await expect(cancelLeave(grant, TODAY)).rejects.toThrow(message);

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("a grant whose target is not a leave request throws before any query", async () => {
    // The real can() refuses leave.cancel on an employee target. Here it says yes once, so
    // authorize() makes a real leave.cancel grant whose only fault is its target.
    vi.mocked(can).mockReturnValueOnce(true);
    const { grant } = await sarasGrant("leave.cancel");
    expect(() => assertGrant(grant, "leave.cancel")).not.toThrow();
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    await expect(cancelLeave(grant, TODAY)).rejects.toThrow(
      'A grant for a "employee" target was used where a leave request is needed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    [
      "a grant forged with a cast",
      async () => {
        const { target } = await requestGrant(sara, "leave.cancel");
        return { [Symbol("grant")]: true, user: sara, action: "leave.cancel", target } as unknown as Grant;
      },
    ],
    ["a copy of a real grant", async () => ({ ...(await requestGrant(sara, "leave.cancel")).grant })],
  ])("%s: throws before any query, and begin is never called", async (_name, makeGrant) => {
    const grant = await makeGrant();
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    await expect(cancelLeave(grant, TODAY)).rejects.toThrow("This grant was not made by authorize().");

    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});

describe("cancelLeave: one transaction, one query at a time", () => {
  it.each([
    ["a pending request (saved)", () => queueSarasRequest("2026-12-07", "2026-12-09", "pending")],
    ["an approved request that has started (refused)", () => queueSarasRequest(TODAY, "2026-12-08", "approved")],
    ["a request that is no longer there (refused)", () => {}],
  ])("%s: the lock is the first query, and every query ran through the transaction's handle", async (_name, queue) => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queue();

    await cancelLeave(grant, TODAY);

    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7003)");
    expect(first.handle).toBe(handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
    // None through the shared client.
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
  });

  it("after the lock it reads the request, then updates it, then logs: four queries", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    await cancelLeave(grant, TODAY);

    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(4);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(REQUESTS_READ);
    expect(order[2]).toContain(REQUEST_UPDATE);
    expect(order[3]).toContain(LOG_INSERT);
  });

  it("each query on the transaction's handle is answered before the next one starts", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    // As in the applyForLeave test above: each answer comes a timer tick later, so queries started
    // together (Promise.all, or one left un-awaited) make the count above 1 (research.md 6).
    let waiting = 0;
    let mostWaiting = 0;
    const realBegin = fake.sql.begin;
    const begin = vi.spyOn(fake.sql, "begin").mockImplementation((fn) =>
      realBegin((tx) => {
        const counted = ((first: unknown, ...rest: unknown[]) => {
          const answer = (tx as (first: unknown, ...rest: unknown[]) => unknown)(first, ...rest);
          if (!(answer instanceof Promise)) return answer;
          waiting += 1;
          mostWaiting = Math.max(mostWaiting, waiting);
          return answer
            .then((rows) => new Promise((resolve) => setTimeout(() => resolve(rows), 0)))
            .finally(() => {
              waiting -= 1;
            });
        }) as FakeHandle;
        counted.json = tx.json;
        return fn(counted);
      }),
    );

    try {
      const result = await cancelLeave(grant, TODAY);
      expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    } finally {
      begin.mockRestore();
    }

    // The lock, the request, the update and the log row.
    expect(fake.queries).toHaveLength(4);
    expect(mostWaiting).toBe(1);
  });
});

describe("cancelLeave: what it reads, writes and logs", () => {
  it("a pending request: one update of its status only, where its status is still pending, and one log row", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    const result = await cancelLeave(grant, TODAY);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });

    const updates = fake.queriesWith(REQUEST_UPDATE);
    expect(updates).toHaveLength(1);
    expect(updates[0].text).toBe("update leave_requests set status = $1 where id = $2 and status = $3");
    expect(updates[0].values).toEqual(["cancelled", SARAS_REQUEST_ID, "pending"]);

    // Exactly one log row: Sara is the actor, and it holds the status only.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      SARA_ID,
      "leave.cancel",
      "leave_request",
      SARAS_REQUEST_ID,
      { json: { status: "pending" } },
      { json: { status: "cancelled" } },
    ]);

    expect(writes()).toHaveLength(2);
    const handle = fake.transactions[0].handle;
    expect(updates[0].handle).toBe(handle);
    expect(logInserts[0].handle).toBe(handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("an approved request that starts tomorrow: the update's condition is the status read, approved", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-05", "2026-12-08", "approved");

    const result = await cancelLeave(grant, TODAY);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).toBe("update leave_requests set status = $1 where id = $2 and status = $3");
    expect(update.values).toEqual(["cancelled", SARAS_REQUEST_ID, "approved"]);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values.slice(1)).toEqual([
      "leave.cancel",
      "leave_request",
      SARAS_REQUEST_ID,
      { json: { status: "approved" } },
      { json: { status: "cancelled" } },
    ]);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("decided_by, decided_at and decision_comment keep their values: the update names none of them", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-05", "2026-12-08", "approved");

    await cancelLeave(grant, TODAY);

    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.text).not.toMatch(/decided_by|decided_at|decision_comment/);
    expect(update.values).not.toContain(ARJUN_ID);
    // The one who acted is in the log row as its actor: the grant's user.
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[0]).toBe(grant.user.id);
  });

  it("the row read and updated is the grant's request, as stored, whatever letter case was typed", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel", SARAS_REQUEST_ID.toUpperCase());
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    const result = await cancelLeave(grant, TODAY);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    const reads = fake.queriesWith(REQUESTS_READ);
    expect(reads).toHaveLength(1);
    expect(reads[0].values).toEqual([SARAS_REQUEST_ID]);
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.values[1]).toBe(SARAS_REQUEST_ID);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[3]).toBe(SARAS_REQUEST_ID);
  });

  it("reads the request's dates as YYYY-MM-DD text, so the rule compares them with today", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-07", "2026-12-09", "pending");

    await cancelLeave(grant, TODAY);

    const [read] = fake.queriesWith(REQUESTS_READ);
    expect(read.text).toContain("start_date::text");
    expect(read.text).toContain("end_date::text");
  });

  it("uses the caller's today: an approved request that starts on the 7th is saved on the 4th, refused on the 7th", async () => {
    const { grant } = await requestGrant(sara, "leave.cancel");
    queueSarasRequest("2026-12-07", "2026-12-09", "approved");
    expect(await cancelLeave(grant, "2026-12-04")).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });

    fake.reset();
    queueSarasRequest("2026-12-07", "2026-12-09", "approved");
    expect(await cancelLeave(grant, "2026-12-07")).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "leave_started",
    });
    expect(writes()).toEqual([]);
  });

  it.each([
    ["an approved request that starts today", () => queueSarasRequest(TODAY, "2026-12-08", "approved"), "leave_started"],
    [
      "an approved request that started yesterday",
      () => queueSarasRequest("2026-12-03", "2026-12-08", "approved"),
      "leave_started",
    ],
    ["a rejected request", () => queueSarasRequest("2026-12-07", "2026-12-09", "rejected"), "not_cancellable"],
    ["a cancelled request", () => queueSarasRequest("2026-12-07", "2026-12-09", "cancelled"), "not_cancellable"],
    ["a request that is no longer there", () => {}, "not_found"],
  ])(
    "a refusal (%s) runs no update, writes no log row, rolls back, and returns the refusal",
    async (_name, queue, formError) => {
      const { grant } = await requestGrant(sara, "leave.cancel");
      queue();

      const result = await cancelLeave(grant, TODAY);

      expect(result).toEqual({ ok: false, fieldErrors: {}, formError });
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(REQUEST_UPDATE)).toHaveLength(0);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );
});

// ---------------------------------------------------------------------------------------------
// approveLeave(grant, now) and rejectLeave(grant, input, now) (contracts/changes.md §2, "Which
// holiday years", "A request that is not there", "An update that changes no row"; data-model.md
// "leave_requests: what each change sets" and "activity_log"; FR-019 to FR-025, FR-041; tasks
// T028 and T029).

/** When the decision is made, as the caller's new Date().toISOString() gives it. */
const NOW = "2026-12-04T10:15:00.000Z";

/** Sara's second request, for the "two approvals one after the other" case. */
const SARAS_OTHER_REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d02";

const EMPLOYEES_READ = "from employees";
const SNAPSHOT_ONLY_READS = [TYPES_READ, ALLOCATIONS_READ, HOLIDAYS_READ];

/** The row the requester read gets back: their status and full name, as the read names them. */
function queueRequester(status: EmployeeStatus = "active", fullName = "Sara Khan") {
  fake.queueRows(EMPLOYEES_READ, [{ status, fullName }]);
}

/**
 * A grant for an action on one of Sara's requests, by its stored id, signed in as `user`, through
 * leaveRequestTarget() and authorize().
 */
async function grantOn(user: CurrentUser, action: Action, requestId: string) {
  mocks.readSessionEmployeeId.mockResolvedValue(user.id);
  mocks.getSessionUser.mockResolvedValue(user);
  mocks.getLeaveRequestFacts.mockResolvedValue({ requestId, employeeId: SARA_ID, managerId: ARJUN_ID });
  const target = await leaveRequestTarget(requestId);
  if (!target) throw new Error("Sara's request should be found");
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`${user.fullName} should be allowed ${action} on Sara's request`);
  return result.grant;
}

/**
 * Arjun's real grant for `action` with Sara's employee record as its target. The real can() never
 * allows leave.approve or leave.reject on an employee target, so here it says yes once, and
 * authorize() makes a real grant whose only fault is its target (contracts/changes.md §2, "Grants
 * in tests").
 */
async function arjunsGrantOnSarasRecord(action: Action) {
  mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
  mocks.getSessionUser.mockResolvedValue(arjun);
  mocks.getEmployeeFacts.mockResolvedValue({ id: SARA_ID, managerId: ARJUN_ID, status: "active" });
  const target = await employeeTarget(SARA_ID);
  if (!target) throw new Error("Sara's record should be found");
  vi.mocked(can).mockReturnValueOnce(true);
  const result = await authorize(action, target);
  if (!result.ok) throw new Error("authorize() should have made the grant");
  expect(() => assertGrant(result.grant, action)).not.toThrow();
  return result.grant;
}

/**
 * Makes each answer on the transaction's handle come a timer tick later, as a database's would,
 * and counts the queries still waiting each time a new one starts, as the applyForLeave test above
 * does. Queries started together (Promise.all, or one left un-awaited) make `most` above 1
 * (research.md 6). Call `restore` when done.
 */
function countWaitingQueries() {
  const count = { waiting: 0, most: 0 };
  const realBegin = fake.sql.begin;
  const begin = vi.spyOn(fake.sql, "begin").mockImplementation((fn) =>
    realBegin((tx) => {
      const counted = ((first: unknown, ...rest: unknown[]) => {
        const answer = (tx as (first: unknown, ...rest: unknown[]) => unknown)(first, ...rest);
        if (!(answer instanceof Promise)) return answer;
        count.waiting += 1;
        count.most = Math.max(count.most, count.waiting);
        return answer
          .then((rows) => new Promise((resolve) => setTimeout(() => resolve(rows), 0)))
          .finally(() => {
            count.waiting -= 1;
          });
      }) as FakeHandle;
      counted.json = tx.json;
      return fn(counted);
    }),
  );
  return { count, restore: () => begin.mockRestore() };
}

/**
 * Everything approveLeave reads for one of Sara's requests, in the order it reads them: the
 * request, Sara, then her snapshot. The snapshot's own requests are queued after the request row,
 * so the request read (the first "from leave_requests") gets the request.
 */
function queueApproval({
  request = storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "pending") as unknown,
  requester = { status: "active" as EmployeeStatus, fullName: "Sara Khan" },
  allocations = ALLOCATION_ROWS as unknown[],
  requests = undefined as unknown[] | undefined,
  holidays = HOLIDAY_ROWS as unknown[],
} = {}) {
  fake.queueRows(REQUESTS_READ, [request]);
  queueRequester(requester.status, requester.fullName);
  fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
  fake.queueRows(ALLOCATIONS_READ, allocations);
  fake.queueRows(REQUESTS_READ, requests ?? [request]);
  fake.queueRows(HOLIDAYS_READ, holidays);
}

/** Everything rejectLeave reads for Sara's request: the request, then Sara. */
function queueRejection(status = "pending", requesterStatus: EmployeeStatus = "active") {
  queueSarasRequest("2026-12-07", "2026-12-09", status);
  queueRequester(requesterStatus);
}

const callApprove = (grant: Grant) => approveLeave(grant, NOW);
const callReject = (grant: Grant) => rejectLeave(grant, { comment: "Busy week" }, NOW);

describe("approveLeave and rejectLeave: the grant", () => {
  it.each([
    [
      "approveLeave, with Arjun's real leave.reject grant for the same request",
      callApprove,
      async () => (await requestGrant(arjun, "leave.reject")).grant,
      'A grant for "leave.reject" was used where only [leave.approve] is allowed.',
    ],
    [
      "approveLeave, with Sara's real leave.cancel grant",
      callApprove,
      async () => (await requestGrant(sara, "leave.cancel")).grant,
      'A grant for "leave.cancel" was used where only [leave.approve] is allowed.',
    ],
    [
      "rejectLeave, with Arjun's real leave.approve grant for the same request",
      callReject,
      async () => (await requestGrant(arjun, "leave.approve")).grant,
      'A grant for "leave.approve" was used where only [leave.reject] is allowed.',
    ],
    [
      "rejectLeave, with Sara's real leave.cancel grant",
      callReject,
      async () => (await requestGrant(sara, "leave.cancel")).grant,
      'A grant for "leave.cancel" was used where only [leave.reject] is allowed.',
    ],
  ])("a grant for another action (%s) throws before any query", async (_name, call, makeGrant, message) => {
    const grant = await makeGrant();
    queueApproval();

    await expect(call(grant)).rejects.toThrow(message);

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    ["approveLeave", callApprove, "leave.approve" as const],
    ["rejectLeave", callReject, "leave.reject" as const],
  ])("%s: a grant whose target is not a leave request throws before any query", async (_name, call, action) => {
    const grant = await arjunsGrantOnSarasRecord(action);
    queueApproval();

    await expect(call(grant)).rejects.toThrow(
      'A grant for a "employee" target was used where a leave request is needed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    [
      "approveLeave, a grant forged with a cast",
      callApprove,
      async () => {
        const { target } = await requestGrant(arjun, "leave.approve");
        return { [Symbol("grant")]: true, user: arjun, action: "leave.approve", target } as unknown as Grant;
      },
    ],
    ["approveLeave, a copy of a real grant", callApprove, async () => ({ ...(await requestGrant(arjun, "leave.approve")).grant })],
    [
      "rejectLeave, a grant forged with a cast",
      callReject,
      async () => {
        const { target } = await requestGrant(arjun, "leave.reject");
        return { [Symbol("grant")]: true, user: arjun, action: "leave.reject", target } as unknown as Grant;
      },
    ],
    ["rejectLeave, a copy of a real grant", callReject, async () => ({ ...(await requestGrant(arjun, "leave.reject")).grant })],
  ])("%s: throws before any query, and begin is never called", async (_name, call, makeGrant) => {
    const grant = await makeGrant();
    queueApproval();

    await expect(call(grant)).rejects.toThrow("This grant was not made by authorize().");

    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});

describe("approveLeave: one transaction, one query at a time", () => {
  it.each([
    ["a pending request that fits (saved)", () => queueApproval()],
    [
      "a request that is no longer pending (refused)",
      () => queueApproval({ request: storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "approved") }),
    ],
    [
      "a request over the balance (refused)",
      () => queueApproval({ allocations: [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "2.0" }] }),
    ],
    ["a request that is no longer there (refused)", () => {}],
  ])("%s: the lock is the first query, and every query ran through the transaction's handle", async (_name, queue) => {
    const { grant } = await requestGrant(arjun, "leave.approve");
    queue();

    await approveLeave(grant, NOW);

    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7003)");
    expect(first.handle).toBe(handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
    // None through the shared client.
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
  });

  it("after the lock it reads the request, the requester, the five parts of the snapshot, then updates, then logs", async () => {
    const { grant } = await requestGrant(arjun, "leave.approve");
    queueApproval();

    await approveLeave(grant, NOW);

    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(10);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(REQUESTS_READ);
    expect(order[1]).toContain("where id = $1");
    expect(order[2]).toContain(EMPLOYEES_READ);
    expect(order[3]).toContain(TYPES_READ);
    expect(order[4]).toContain(ALLOCATIONS_READ);
    expect(order[5]).toContain(REQUESTS_READ);
    expect(order[5]).toContain("where employee_id = $1");
    expect(order[6]).toContain(HOLIDAYS_READ);
    // The requester's join date, for a late joiner's days (006 T057).
    expect(order[7]).toContain(EMPLOYEES_READ);
    expect(order[7]).toContain("join_date");
    expect(order[8]).toContain(REQUEST_UPDATE);
    expect(order[9]).toContain(LOG_INSERT);
  });

  it.each([
    ["a pending request that fits (saved)", () => queueApproval(), 10, { ok: true, requestId: SARAS_REQUEST_ID }],
    [
      "a request over the balance (refused)",
      () => queueApproval({ allocations: [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "2.0" }] }),
      8,
      { ok: false, formError: "approve_over_balance" },
    ],
  ])(
    "%s: each query on the transaction's handle is answered before the next one starts",
    async (_name, queue, queryCount, expected) => {
      const { grant } = await requestGrant(arjun, "leave.approve");
      queue();

      const { count, restore } = countWaitingQueries();
      try {
        const result = await approveLeave(grant, NOW);
        expect(result).toMatchObject(expected);
      } finally {
        restore();
      }

      // Saved: the lock, the request, the requester, five snapshot reads, the update and the log
      // row. Refused: the same reads, and no write.
      expect(fake.queries).toHaveLength(queryCount);
      expect(count.most).toBe(1);
    },
  );

  it("a request that is no longer there: after the lock and the request read it reads nothing more", async () => {
    const { grant } = await requestGrant(arjun, "leave.approve");

    const result = await approveLeave(grant, NOW);

    expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "not_found" });
    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(2);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(REQUESTS_READ);
    expect(fake.queriesWith(EMPLOYEES_READ)).toHaveLength(0);
    for (const read of SNAPSHOT_ONLY_READS) expect(fake.queriesWith(read)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

describe("approveLeave: what it reads, writes and logs", () => {
  it("a pending request that fits: one update of the decision columns, where its status is still pending, and one log row", async () => {
    const { grant } = await requestGrant(arjun, "leave.approve");
    queueApproval();

    const result = await approveLeave(grant, NOW);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });

    // Only the columns in `set`, and decided_by is the grant's user.
    const updates = fake.queriesWith(REQUEST_UPDATE);
    expect(updates).toHaveLength(1);
    expect(updates[0].text).toBe(
      "update leave_requests set status = $1, decided_by = $2, decided_at = $3 where id = $4 and status = $5",
    );
    expect(updates[0].values).toEqual(["approved", grant.user.id, NOW, SARAS_REQUEST_ID, "pending"]);
    expect(grant.user.id).toBe(ARJUN_ID);

    // Exactly one log row: Arjun is the actor; status, decided_by and decided_at before and after.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      ARJUN_ID,
      "leave.approve",
      "leave_request",
      SARAS_REQUEST_ID,
      { json: { status: "pending", decided_by: null, decided_at: null } },
      { json: { status: "approved", decided_by: ARJUN_ID, decided_at: NOW } },
    ]);

    expect(writes()).toHaveLength(2);
    const handle = fake.transactions[0].handle;
    expect(updates[0].handle).toBe(handle);
    expect(logInserts[0].handle).toBe(handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("the row read and updated is the grant's request, as stored, whatever letter case was typed", async () => {
    const { grant } = await requestGrant(arjun, "leave.approve", SARAS_REQUEST_ID.toUpperCase());
    queueApproval();

    const result = await approveLeave(grant, NOW);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    const [requestRead] = fake.queriesWith("where id = $1");
    expect(requestRead.text).toContain(REQUESTS_READ);
    expect(requestRead.values).toEqual([SARAS_REQUEST_ID]);
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.values[3]).toBe(SARAS_REQUEST_ID);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[3]).toBe(SARAS_REQUEST_ID);
  });

  it("reads the requester and the snapshot for the request's employee, never for the one deciding", async () => {
    const { grant } = await requestGrant(arjun, "leave.approve");
    queueApproval();

    await approveLeave(grant, NOW);

    const [requesterRead] = fake.queriesWith(EMPLOYEES_READ);
    expect(requesterRead.text).toContain("status");
    expect(requesterRead.text).toContain("full_name");
    expect(requesterRead.values).toEqual([SARA_ID]);
    for (const read of [ALLOCATIONS_READ, "where employee_id = $1"]) {
      const [query] = fake.queriesWith(read);
      expect(query.values).toEqual([SARA_ID]);
    }
    expect(JSON.stringify(fake.queries.slice(1, -2).map((q) => q.values))).not.toContain(ARJUN_ID);
  });

  it.each([
    ["a request in 2025, decided in January 2026", "2025-12-29", "2025-12-31", "2026-01-05T09:00:00.000Z", ["2025", "2026"], "2027"],
    ["a request in 2025, decided in 2027", "2025-12-29", "2025-12-31", "2027-02-01T09:00:00.000Z", ["2025", "2026"], "2027"],
    ["a request in 2027, decided in December 2026", "2027-01-04", "2027-01-05", NOW, ["2027", "2028"], "2026"],
  ])(
    "%s: the holiday read is for the request's own year and the year after, whatever now is",
    async (_name, startDate, endDate, now, years, notRead) => {
      const { grant } = await requestGrant(arjun, "leave.approve");
      queueApproval({ request: storedRequest(SARAS_REQUEST_ID, startDate, endDate, "pending"), allocations: [] });

      const result = await approveLeave(grant, now);

      expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
      const holidaysReads = fake.queriesWith(HOLIDAYS_READ);
      expect(holidaysReads).toHaveLength(1);
      expect(holidaysReads[0].text).toContain("holiday_date::text");
      const sent = JSON.stringify(holidaysReads[0].values);
      for (const year of years) expect(sent).toContain(year);
      expect(sent).not.toContain(notRead);
    },
  );

  it("counts the request's days with the holidays it read, against the allocation of the request's year", async () => {
    // Monday 29 to Wednesday 31 December 2025 is 3 working days; 2 with 31 December as a holiday.
    // Sara had 2 days of Annual leave in 2025 and none in 2026.
    const request = storedRequest(SARAS_REQUEST_ID, "2025-12-29", "2025-12-31", "pending");
    const allocations = [
      { leaveTypeId: ANNUAL_ID, year: 2025, days: "2.0" },
      { leaveTypeId: ANNUAL_ID, year: 2026, days: "0.0" },
    ];
    const now = "2026-01-05T09:00:00.000Z";

    const { grant } = await requestGrant(arjun, "leave.approve");
    queueApproval({ request, allocations, holidays: [{ date: "2025-12-31" }] });
    expect(await approveLeave(grant, now)).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });

    fake.reset();
    queueApproval({ request, allocations, holidays: [] });
    expect(await approveLeave(grant, now)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "approve_over_balance",
      details: { firstName: "Sara", typeName: "Annual", year: 2025, available: 2, needed: 3 },
    });
    expect(writes()).toEqual([]);
  });

  it.each([
    ["a request that is no longer there", () => {}, { formError: "not_found" }],
    [
      "an approved request",
      () => queueApproval({ request: storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "approved") }),
      { formError: "not_pending" },
    ],
    [
      "a rejected request",
      () => queueApproval({ request: storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "rejected") }),
      { formError: "not_pending" },
    ],
    [
      "a cancelled request",
      () => queueApproval({ request: storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "cancelled") }),
      { formError: "not_pending" },
    ],
    [
      "a requester who has exited",
      () => queueApproval({ requester: { status: "exited", fullName: "Sara Khan" } }),
      { formError: "requester_exited", details: { firstName: "Sara" } },
    ],
    [
      "a stored request whose requester is the one deciding",
      () =>
        queueApproval({
          request: { ...storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "pending"), employeeId: ARJUN_ID },
          requester: { status: "active", fullName: "Arjun Mehta" },
        }),
      { formError: "no_access" },
    ],
    [
      "a request over the balance",
      () => queueApproval({ allocations: [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "2.0" }] }),
      {
        formError: "approve_over_balance",
        details: { firstName: "Sara", typeName: "Annual", year: 2026, available: 2, needed: 3 },
      },
    ],
  ])(
    "a refusal (%s) runs no update, writes no log row, rolls back, and returns the refusal",
    async (_name, queue, refusal) => {
      const { grant } = await requestGrant(arjun, "leave.approve");
      queue();

      const result = await approveLeave(grant, NOW);

      expect(result).toEqual({ ok: false, fieldErrors: {}, ...refusal });
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(REQUEST_UPDATE)).toHaveLength(0);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("two approvals one after the other, for two requests that together don't fit: the second is refused and writes nothing", async () => {
    // Sara has 3 days of Annual leave in 2026 and two pending requests of 2 days each.
    const first = storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-08", "pending");
    const second = storedRequest(SARAS_OTHER_REQUEST_ID, "2026-12-09", "2026-12-10", "pending");
    const allocations = [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "3.0" }];

    // The first fits: 0 used + 2 ≤ 3.
    const firstGrant = await grantOn(arjun, "leave.approve", SARAS_REQUEST_ID);
    queueApproval({ request: first, allocations, requests: [first, second] });
    expect(await approveLeave(firstGrant, NOW)).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    expect(fake.queriesWith(REQUEST_UPDATE)).toHaveLength(1);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("committed");

    // The second, given rows that show the first as approved: 2 used + 2 > 3.
    fake.reset();
    const approvedFirst = { ...first, status: "approved", decidedBy: ARJUN_ID, decidedAt: NOW };
    const secondGrant = await grantOn(arjun, "leave.approve", SARAS_OTHER_REQUEST_ID);
    queueApproval({ request: second, allocations, requests: [approvedFirst, second] });

    const result = await approveLeave(secondGrant, NOW);

    expect(result).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "approve_over_balance",
      details: { firstName: "Sara", typeName: "Annual", year: 2026, available: 1, needed: 2 },
    });
    expect(fake.queriesWith("where id = $1")[0].values).toEqual([SARAS_OTHER_REQUEST_ID]);
    expect(writes()).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// Approve selected (006 Story 11 check 3; LV-5 line of 5 Dec 2026; task T092), end to end on the
// fake database: the real action, the real guard and the real approveLeave. Arjun ticks two of
// Sara's requests that fit her balance one at a time but not together. Each is its own approval:
// its own guard check, transaction, balance check and log row. The first is saved; the second is
// refused under the lock with approve_over_balance, writes nothing, and the first stays approved.
describe("approveSelectedAction: two of one person's requests that together don't fit", () => {
  it("approves the first, refuses the second, each in its own transaction with its own log row", async () => {
    // Sara has 3 days of Annual leave in 2026 and two pending requests of 2 days each.
    const first = storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-08", "pending");
    const second = storedRequest(SARAS_OTHER_REQUEST_ID, "2026-12-09", "2026-12-10", "pending");
    const allocations = [{ leaveTypeId: ANNUAL_ID, year: 2026, days: "3.0" }];
    const approvedFirst = { ...first, status: "approved", decidedBy: ARJUN_ID, decidedAt: NOW };

    mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
    mocks.getSessionUser.mockResolvedValue(arjun);
    // The guard looks each request up just before its approval; that is when its rows are queued,
    // so the second approval reads the first as approved, as the database would after its commit.
    mocks.getLeaveRequestFacts.mockImplementation(async (requestId: string) => {
      if (requestId === SARAS_REQUEST_ID) queueApproval({ request: first, allocations, requests: [first, second] });
      else queueApproval({ request: second, allocations, requests: [approvedFirst, second] });
      return { requestId, employeeId: SARA_ID, managerId: ARJUN_ID };
    });
    const data = new FormData();
    data.append("request", SARAS_REQUEST_ID);
    data.append("request", SARAS_OTHER_REQUEST_ID);

    await expect(approveSelectedAction(data)).rejects.toThrow(
      `redirect(/approvals?notice=approved_selected&approved=${SARAS_REQUEST_ID}&refused=${SARAS_OTHER_REQUEST_ID}.approve_over_balance&n=`,
    );

    // One can() check per request, for leave.approve on that request.
    const approveChecks = vi.mocked(can).mock.calls.filter(([, action]) => action === "leave.approve");
    expect(approveChecks.map(([, , target]) => target)).toEqual([
      { kind: "leave_request", requestId: SARAS_REQUEST_ID, employeeId: SARA_ID, managerId: ARJUN_ID },
      { kind: "leave_request", requestId: SARAS_OTHER_REQUEST_ID, employeeId: SARA_ID, managerId: ARJUN_ID },
    ]);
    // Two transactions: the first committed, the second rolled back.
    expect(fake.transactions.map((t) => t.state)).toEqual(["committed", "rolled_back"]);
    // Each took the leave lock and checked the balance inside its own transaction.
    for (const transaction of fake.transactions) {
      const own = fake.queries.filter((q) => q.handle === transaction.handle);
      expect(own[0].text).toContain(LOCK);
      expect(own.some((q) => q.text.includes(ALLOCATIONS_READ))).toBe(true);
    }
    // One update and one log row, both for the first request, in the first transaction.
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(fake.queriesWith(REQUEST_UPDATE)).toHaveLength(1);
    expect(update.handle).toBe(fake.transactions[0].handle);
    expect(update.values).toContain(SARAS_REQUEST_ID);
    const logs = fake.queriesWith(LOG_INSERT);
    expect(logs).toHaveLength(1);
    expect(logs[0].handle).toBe(fake.transactions[0].handle);
    // Nothing undoes the first: no write outside the first transaction.
    expect(writes().every((q) => q.handle === fake.transactions[0].handle)).toBe(true);
  });
});

// Review fix (006 T120): the real guard on a mixed batch. Arjun ticks his report's request, a request
// from someone on another team, and his own. can() lets only the first through: one transaction, one
// log row, and the other two named no_access, with no transaction begun for either.
describe("approveSelectedAction: the real guard on a mixed batch", () => {
  const OTHER_TEAM_REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d31";
  const ARJUNS_OWN_REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d32";
  const OTHER_PERSON_ID = "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b61";
  const OTHER_MANAGER_ID = "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b62";

  it("approves only his report's request; the other team's and his own are no_access and begin nothing", async () => {
    const saras = storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-08", "pending");
    mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
    mocks.getSessionUser.mockResolvedValue(arjun);
    mocks.getLeaveRequestFacts.mockImplementation(async (requestId: string) => {
      if (requestId === SARAS_REQUEST_ID) {
        queueApproval({ request: saras, allocations: ALLOCATION_ROWS, requests: [saras] });
        return { requestId, employeeId: SARA_ID, managerId: ARJUN_ID };
      }
      if (requestId === OTHER_TEAM_REQUEST_ID) return { requestId, employeeId: OTHER_PERSON_ID, managerId: OTHER_MANAGER_ID };
      if (requestId === ARJUNS_OWN_REQUEST_ID) return { requestId, employeeId: ARJUN_ID, managerId: PRIYA_ID };
      return null;
    });
    const data = new FormData();
    for (const id of [SARAS_REQUEST_ID, OTHER_TEAM_REQUEST_ID, ARJUNS_OWN_REQUEST_ID]) data.append("request", id);

    const thrown = await approveSelectedAction(data).then(
      () => null,
      (error: unknown) => (error instanceof Error ? error.message : String(error)),
    );

    const address = new URL(/^redirect\((.*)\)$/.exec(thrown ?? "")![1], "http://x");
    expect(address.pathname).toBe("/approvals");
    expect(address.searchParams.get("notice")).toBe("approved_selected");
    expect(address.searchParams.get("approved")).toBe(SARAS_REQUEST_ID);
    expect(address.searchParams.get("refused")).toBe(`${OTHER_TEAM_REQUEST_ID}.no_access,${ARJUNS_OWN_REQUEST_ID}.no_access`);

    // Exactly one transaction, committed, and one log row in it, for Sara's request.
    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("committed");
    const logs = fake.queriesWith(LOG_INSERT);
    expect(logs).toHaveLength(1);
    expect(logs[0].handle).toBe(fake.transactions[0].handle);
    // Nothing was read or written about the two refused requests.
    const named = fake.queries.filter((q) => q.values.some((v) => v === OTHER_TEAM_REQUEST_ID || v === ARJUNS_OWN_REQUEST_ID));
    expect(named).toEqual([]);
    expect(writes().every((q) => q.handle === fake.transactions[0].handle)).toBe(true);
  });
});

describe("rejectLeave: one transaction, one query at a time", () => {
  it.each([
    ["a pending request with a comment (saved)", () => queueRejection(), { comment: "Busy week" }],
    ["no comment (refused)", () => queueRejection(), {}],
    ["a request that is no longer there (refused)", () => {}, { comment: "Busy week" }],
  ])(
    "%s: the lock is the first query, and every query ran through the transaction's handle",
    async (_name, queue, input) => {
      const { grant } = await requestGrant(arjun, "leave.reject");
      queue();

      await rejectLeave(grant, input, NOW);

      expect(fake.transactions).toHaveLength(1);
      const handle = fake.transactions[0].handle;
      const [first] = fake.queries;
      expect(first.text).toBe("select pg_advisory_xact_lock(7003)");
      expect(first.handle).toBe(handle);
      expect(fake.queriesWith(LOCK)).toHaveLength(1);
      // None through the shared client.
      expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    },
  );

  it("after the lock it reads the request, then the requester, then updates, then logs: five queries and no snapshot", async () => {
    const { grant } = await requestGrant(arjun, "leave.reject");
    queueRejection();

    await rejectLeave(grant, { comment: "Busy week" }, NOW);

    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(5);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(REQUESTS_READ);
    expect(order[1]).toContain("where id = $1");
    expect(order[2]).toContain(EMPLOYEES_READ);
    expect(order[3]).toContain(REQUEST_UPDATE);
    expect(order[4]).toContain(LOG_INSERT);
    // A rejection has no balance check, so it reads no snapshot.
    for (const read of SNAPSHOT_ONLY_READS) expect(fake.queriesWith(read)).toHaveLength(0);
  });

  it("each query on the transaction's handle is answered before the next one starts", async () => {
    const { grant } = await requestGrant(arjun, "leave.reject");
    queueRejection();

    const { count, restore } = countWaitingQueries();
    try {
      const result = await rejectLeave(grant, { comment: "Busy week" }, NOW);
      expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    } finally {
      restore();
    }

    // The lock, the request, the requester, the update and the log row.
    expect(fake.queries).toHaveLength(5);
    expect(count.most).toBe(1);
  });

  it("a request that is no longer there: after the lock and the request read it reads nothing more", async () => {
    const { grant } = await requestGrant(arjun, "leave.reject");

    const result = await rejectLeave(grant, { comment: "Busy week" }, NOW);

    expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "not_found" });
    expect(fake.queries).toHaveLength(2);
    expect(fake.queriesWith(EMPLOYEES_READ)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

describe("rejectLeave: what it reads, writes and logs", () => {
  it("a pending request with a comment: one update of the decision columns and the comment, where its status is still pending, and one log row", async () => {
    const { grant } = await requestGrant(arjun, "leave.reject");
    queueRejection();

    const result = await rejectLeave(grant, { comment: "  Busy week  " }, NOW);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });

    // Only the columns in `set`, the comment trimmed, and decided_by is the grant's user.
    const updates = fake.queriesWith(REQUEST_UPDATE);
    expect(updates).toHaveLength(1);
    expect(updates[0].text).toBe(
      "update leave_requests set status = $1, decided_by = $2, decided_at = $3, decision_comment = $4 where id = $5 and status = $6",
    );
    expect(updates[0].values).toEqual(["rejected", grant.user.id, NOW, "Busy week", SARAS_REQUEST_ID, "pending"]);
    expect(grant.user.id).toBe(ARJUN_ID);

    // Exactly one log row: Arjun is the actor; the four decision fields before and after.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      ARJUN_ID,
      "leave.reject",
      "leave_request",
      SARAS_REQUEST_ID,
      { json: { status: "pending", decided_by: null, decided_at: null, decision_comment: null } },
      { json: { status: "rejected", decided_by: ARJUN_ID, decided_at: NOW, decision_comment: "Busy week" } },
    ]);

    expect(writes()).toHaveLength(2);
    const handle = fake.transactions[0].handle;
    expect(updates[0].handle).toBe(handle);
    expect(logInserts[0].handle).toBe(handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("the row read and updated is the grant's request, as stored, whatever letter case was typed", async () => {
    const { grant } = await requestGrant(arjun, "leave.reject", SARAS_REQUEST_ID.toUpperCase());
    queueRejection();

    const result = await rejectLeave(grant, { comment: "Busy week" }, NOW);

    expect(result).toEqual({ ok: true, requestId: SARAS_REQUEST_ID });
    const [requestRead] = fake.queriesWith("where id = $1");
    expect(requestRead.text).toContain(REQUESTS_READ);
    expect(requestRead.values).toEqual([SARAS_REQUEST_ID]);
    const [update] = fake.queriesWith(REQUEST_UPDATE);
    expect(update.values[4]).toBe(SARAS_REQUEST_ID);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[3]).toBe(SARAS_REQUEST_ID);
  });

  it("reads the requester for the request's employee, never for the one deciding", async () => {
    const { grant } = await requestGrant(arjun, "leave.reject");
    queueRejection();

    await rejectLeave(grant, { comment: "Busy week" }, NOW);

    const [requesterRead] = fake.queriesWith(EMPLOYEES_READ);
    expect(requesterRead.text).toContain("status");
    expect(requesterRead.text).toContain("full_name");
    expect(requesterRead.values).toEqual([SARA_ID]);
  });

  it.each([
    ["a request that is no longer there", () => {}, { comment: "Busy week" }, { fieldErrors: {}, formError: "not_found" }],
    ["an approved request", () => queueRejection("approved"), { comment: "Busy week" }, { fieldErrors: {}, formError: "not_pending" }],
    ["a rejected request", () => queueRejection("rejected"), { comment: "Busy week" }, { fieldErrors: {}, formError: "not_pending" }],
    ["a cancelled request", () => queueRejection("cancelled"), { comment: "Busy week" }, { fieldErrors: {}, formError: "not_pending" }],
    [
      "a requester who has exited",
      () => queueRejection("pending", "exited"),
      { comment: "Busy week" },
      { fieldErrors: {}, formError: "requester_exited", details: { firstName: "Sara" } },
    ],
    [
      "a stored request whose requester is the one deciding",
      () => {
        fake.queueRows(REQUESTS_READ, [
          { ...storedRequest(SARAS_REQUEST_ID, "2026-12-07", "2026-12-09", "pending"), employeeId: ARJUN_ID },
        ]);
        queueRequester("active", "Arjun Mehta");
      },
      { comment: "Busy week" },
      { fieldErrors: {}, formError: "no_access" },
    ],
    ["no comment", () => queueRejection(), {}, { fieldErrors: { comment: "comment_required" } }],
    ["a comment of spaces only", () => queueRejection(), { comment: "   " }, { fieldErrors: { comment: "comment_required" } }],
  ])(
    "a refusal (%s) runs no update, writes no log row, rolls back, and returns the refusal",
    async (_name, queue, input, refusal) => {
      const { grant } = await requestGrant(arjun, "leave.reject");
      queue();

      const result = await rejectLeave(grant, input, NOW);

      expect(result).toEqual({ ok: false, ...refusal });
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(REQUEST_UPDATE)).toHaveLength(0);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );
});
