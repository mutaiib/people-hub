import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertGrant, authorize, employeeTarget, leaveRequestTarget, type Grant } from "@/lib/auth/guard";
import { applyForLeave, cancelLeave } from "@/lib/data/leave-changes";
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

    // The lock, four reads, the insert and the log row.
    expect(fake.queries).toHaveLength(7);
    expect(mostWaiting).toBe(1);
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
