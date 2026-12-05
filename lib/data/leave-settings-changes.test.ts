import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize, type Grant } from "@/lib/auth/guard";
import {
  addHoliday,
  addLeaveType,
  editHoliday,
  editLeaveType,
  removeHoliday,
  restoreHoliday,
  setAllocationForEveryone,
} from "@/lib/data/leave-settings-changes";
import type { FakeHandle } from "@/tests/helpers/fake-tx";
import type { CurrentUser, EmployeeStatus } from "@/lib/types";

// The leave type, "set days for everyone" and holiday changes: the leave lock, the reads, the write
// and its one log row, all in one transaction (contracts/changes.md §2,
// "lib/data/leave-settings-changes.ts"; research.md 6 and 9; data-model.md "leave_types: what each
// change sets", "leave_allocations: set days for everyone", "holidays: what each change sets" and
// "activity_log"; tasks T044, T045, T050 and T051). The holiday tests are T050's. The
// database client is the fake in tests/helpers/fake-tx.ts, so no test reaches a database. Every
// grant that should work is a real one from authorize('leave.configure', { kind: 'none' }), with
// the session and the lookups mocked as lib/data/people-changes.test.ts does (contracts/changes.md
// §2, "Grants in tests").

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

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged, so no result is kept from one test to the next.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Today is Friday 4 December 2026, in the company's time zone.
const TODAY = "2026-12-04";

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";

const ANNUAL_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01";
const SICK_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c02";
const UNPAID_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c03";
const STUDY_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c04";
const MISSING_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4cff";

const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

// The leave type rows as the driver gives them: numeric columns as text.
const LEAVE_TYPE_ROWS = [
  { id: ANNUAL_ID, code: "annual", name: "Annual", daysPerYear: "18.0", isPaid: true, isActive: true, sortOrder: 1 },
  { id: SICK_ID, code: "sick", name: "Sick", daysPerYear: "10.0", isPaid: true, isActive: true, sortOrder: 2 },
  { id: UNPAID_ID, code: "unpaid", name: "Unpaid", daysPerYear: null, isPaid: false, isActive: true, sortOrder: 3 },
  { id: STUDY_ID, code: "study", name: "Study", daysPerYear: "5.0", isPaid: true, isActive: false, sortOrder: 4 },
];

/** A good add form: a new type, "Comp off", 5 days, paid. */
const newType = { name: "Comp off", daysPerYear: "5", isPaid: "paid" };
/** Annual's edit form exactly as it is stored: saving it changes nothing. */
const annualAsStored = { name: "Annual", daysPerYear: "18", isPaid: "paid", isActive: "on" };
/** "Set days for everyone": Annual, next year, 20 days. */
const annualNextYear = { leaveTypeId: ANNUAL_ID, year: "2027", days: "20" };

const LOCK = "pg_advisory_xact_lock";
const TYPES_READ = "from leave_types";
const PEOPLE_READ = "left join leave_allocations";
const TYPE_INSERT = "insert into leave_types";
const TYPE_UPDATE = "update leave_types";
const ALLOCATION_UPSERT = "insert into leave_allocations";
const LOG_INSERT = "insert into activity_log";
const HOLIDAYS_READ = "from holidays";
const HOLIDAY_INSERT = "insert into holidays";
const HOLIDAY_UPDATE = "update holidays";
const HOLIDAY_DELETE = "delete from holidays";

const CHRISTMAS_ID = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01";
const REPUBLIC_DAY_ID = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d02";
const MISSING_HOLIDAY_ID = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5dff";

// The holiday rows as the change functions read them: the date as YYYY-MM-DD text.
const HOLIDAY_ROWS = [
  { id: CHRISTMAS_ID, holidayDate: "2026-12-25", name: "Christmas Day" },
  { id: REPUBLIC_DAY_ID, holidayDate: "2027-01-26", name: "Republic Day" },
];

/** A good add form: New Year's Day next year. */
const newHoliday = { holidayDate: "2027-01-01", name: "New Year's Day" };
/** Christmas's edit form exactly as it is stored: saving it changes nothing. */
const christmasAsStored = { holidayDate: "2026-12-25", name: "Christmas Day" };

/** The rows "set days for everyone" reads: each person who is not Exited and their days (text). */
function peopleAt(...days: (string | null)[]) {
  return days.map((d, i) => ({ employeeId: `0000000${i}-0000-4000-8000-000000000000`, days: d }));
}

/** Priya's real grant for an action with no target, from authorize(). */
async function priyasGrant(): Promise<Grant> {
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
  const result = await authorize("leave.configure", { kind: "none" });
  if (!result.ok) throw new Error("Priya should be allowed leave.configure");
  return result.grant;
}

/** Priya's real grant for another action: opening the Leave settings section. */
async function priyasSectionGrant(): Promise<Grant> {
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
  const result = await authorize("section.view", { kind: "section", section: "leave_settings" });
  if (!result.ok) throw new Error("Priya should be allowed to open Leave settings");
  return result.grant;
}

/** Queries that write: any insert, update or delete. */
function writes() {
  return fake.queries.filter((q) => /\b(insert|update|delete)\b/i.test(q.text));
}

type Run = (grant: Grant) => Promise<unknown>;

/** Each change, with what a save needs queued. */
const CHANGES: [string, Run, () => void][] = [
  ["addLeaveType", (grant) => addLeaveType(grant, newType), () => fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS)],
  [
    "editLeaveType",
    (grant) => editLeaveType(grant, ANNUAL_ID, { ...annualAsStored, daysPerYear: "21" }),
    () => fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS),
  ],
  [
    "setAllocationForEveryone",
    (grant) => setAllocationForEveryone(grant, annualNextYear, TODAY),
    () => {
      fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
      fake.queueRows(PEOPLE_READ, peopleAt("18.0", "18.0", null));
    },
  ],
  ["addHoliday", (grant) => addHoliday(grant, newHoliday, TODAY), () => fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS)],
  [
    "editHoliday",
    (grant) => editHoliday(grant, CHRISTMAS_ID, { ...christmasAsStored, name: "Christmas" }, TODAY),
    () => fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS),
  ],
  ["removeHoliday", (grant) => removeHoliday(grant, CHRISTMAS_ID), () => fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS)],
];

/** Each change, with a form the rules refuse and what that refusal is. */
const REFUSALS: [string, Run, unknown][] = [
  [
    "addLeaveType, a name Annual has",
    (grant) => addLeaveType(grant, { ...newType, name: " annual " }),
    { ok: false, fieldErrors: { name: "type_name_taken" } },
  ],
  [
    "addLeaveType, an empty form",
    (grant) => addLeaveType(grant, {}),
    { ok: false, fieldErrors: { name: "type_name_required", isPaid: "paid_required" } },
  ],
  [
    "editLeaveType, Sick's name",
    (grant) => editLeaveType(grant, ANNUAL_ID, { ...annualAsStored, name: "Sick" }),
    { ok: false, fieldErrors: { name: "type_name_taken" } },
  ],
  [
    "editLeaveType, a type that is not there",
    (grant) => editLeaveType(grant, MISSING_ID, annualAsStored),
    { ok: false, fieldErrors: {}, formError: "type_not_found" },
  ],
  [
    "setAllocationForEveryone, a year not allowed",
    (grant) => setAllocationForEveryone(grant, { ...annualNextYear, year: "2028" }, TODAY),
    { ok: false, fieldErrors: { year: "alloc_year_invalid" } },
  ],
  [
    "setAllocationForEveryone, a leave type that is not there",
    (grant) => setAllocationForEveryone(grant, { ...annualNextYear, leaveTypeId: MISSING_ID }, TODAY),
    { ok: false, fieldErrors: { leaveTypeId: "alloc_type_required" } },
  ],
];

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe.each(CHANGES)("%s: the grant", (_name, run, queue) => {
  it("a grant for another action throws before any query", async () => {
    const grant = await priyasSectionGrant();
    queue();

    await expect(run(grant)).rejects.toThrow(
      'A grant for "section.view" was used where only [leave.configure] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    [
      "a grant forged with a cast",
      async () =>
        ({
          [Symbol("grant")]: true,
          user: priya,
          action: "leave.configure",
          target: { kind: "none" },
        }) as unknown as Grant,
    ],
    ["a copy of a real grant", async () => ({ ...(await priyasGrant()) })],
  ])("%s: throws before any query, and begin is never called", async (_label, makeGrant) => {
    const grant = await makeGrant();
    queue();

    await expect(run(grant)).rejects.toThrow("This grant was not made by authorize().");

    // begin() records a transaction before anything else, so none means it was never called.
    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});

describe.each(CHANGES)("%s: one transaction, one query at a time", (_name, run, queue) => {
  it("the lock is the first query, and every query ran through the transaction's handle", async () => {
    const grant = await priyasGrant();
    queue();

    await run(grant);

    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7003)");
    expect(first.handle).toBe(handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
    // None through the shared client.
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
  });

  it("each query on the transaction's handle is answered before the next one starts", async () => {
    const grant = await priyasGrant();
    queue();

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
      const result = await run(grant);
      expect(result).toMatchObject({ ok: true, changed: true });
    } finally {
      begin.mockRestore();
    }

    // The lock, the reads, one write and the log row.
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
    expect(mostWaiting).toBe(1);
  });

  it("a save runs its one write and then exactly one activity_log insert, through the same handle, and commits", async () => {
    const grant = await priyasGrant();
    queue();

    await run(grant);

    const handle = fake.transactions[0].handle;
    const written = writes();
    expect(written).toHaveLength(2);
    expect(written[1].text).toContain(LOG_INSERT);
    expect(written.every((q) => q.handle === handle)).toBe(true);
    expect(fake.queries.at(-1)?.text).toContain(LOG_INSERT);
    // Priya is the actor.
    expect(written[1].values[0]).toBe(PRIYA_ID);
    expect(fake.transactions[0].state).toBe("committed");
  });
});

describe("a refusal writes nothing", () => {
  it.each(REFUSALS)("%s: no write, no log row, rolled back, and the refusal returned", async (_name, run, expected) => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, peopleAt("18.0"));

    const result = await run(grant);

    expect(result).toEqual(expected);
    expect(writes()).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("rolled_back");
    expect(fake.queries[0].text).toBe("select pg_advisory_xact_lock(7003)");
  });
});

describe("addLeaveType", () => {
  it("inserts the new type, active, last, with its code, and logs it", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);

    const result = await addLeaveType(grant, { ...newType, isActive: "off", code: "x", sortOrder: "1" });

    expect(result).toEqual({ ok: true, id: expect.stringMatching(UUID), changed: true });
    if (!result.ok) throw new Error("unreachable");

    const inserts = fake.queriesWith(TYPE_INSERT);
    expect(inserts).toHaveLength(1);
    expect(inserts[0].text).toContain("(id, code, name, days_per_year, is_paid, is_active, sort_order)");
    expect(inserts[0].values).toEqual([result.id, "comp_off", "Comp off", 5, true, true, 5]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values.slice(0, 5)).toEqual([PRIYA_ID, "leave_type.create", "leave_type", result.id, null]);
    expect(log.values[5]).toEqual({
      json: { code: "comp_off", name: "Comp off", days_per_year: 5, is_paid: true, is_active: true, sort_order: 5 },
    });
  });

  it("reads every leave type, inactive ones too, so their names and codes are taken", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);

    const result = await addLeaveType(grant, { ...newType, name: "STUDY" });

    expect(result).toEqual({ ok: false, fieldErrors: { name: "type_name_taken" } });
    const [read] = fake.queriesWith(TYPES_READ);
    expect(read.text).not.toContain("where");
  });

  it("23505 on leave_types_name_key (someone took the name after the rules looked) → type_name_taken, rolled back", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.failOn(TYPE_INSERT, { code: "23505", constraint_name: "leave_types_name_key" });

    const result = await addLeaveType(grant, newType);

    expect(result).toEqual({ ok: false, fieldErrors: { name: "type_name_taken" } });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it.each([
    ["another unique rule", { code: "23505", constraint_name: "leave_types_code_key" }],
    ["another error on the name", { code: "23514", constraint_name: "leave_types_name_key" }],
  ])("%s is not a taken name: the error goes on to the caller, rolled back", async (_name, error) => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.failOn(TYPE_INSERT, error);

    await expect(addLeaveType(grant, newType)).rejects.toThrow("Fake failure");

    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

describe("editLeaveType", () => {
  it("days 18 → 21: updates only days_per_year of that type, and logs only it", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);

    const result = await editLeaveType(grant, ANNUAL_ID, { ...annualAsStored, daysPerYear: "21" });

    expect(result).toEqual({ ok: true, id: ANNUAL_ID, changed: true });
    const updates = fake.queriesWith(TYPE_UPDATE);
    expect(updates).toHaveLength(1);
    expect(updates[0].text).toMatch(/where id = \$\d+$/);
    expect(updates[0].values).toEqual([
      { helper: { first: { days_per_year: 21 }, rest: [["days_per_year"]] } },
      ANNUAL_ID,
    ]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "leave_type.edit",
      "leave_type",
      ANNUAL_ID,
      { json: { days_per_year: 18 } },
      { json: { days_per_year: 21 } },
    ]);
  });

  it("writes column names only, never code or sort_order, whatever the form holds", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    const raw = { name: "Annual leave", daysPerYear: "", isPaid: "unpaid", code: "x", sort_order: "9" };

    await editLeaveType(grant, ANNUAL_ID, raw);

    const [update] = fake.queriesWith(TYPE_UPDATE);
    expect(update.values[0]).toEqual({
      helper: {
        first: { name: "Annual leave", days_per_year: null, is_paid: false, is_active: false },
        rest: [["name", "days_per_year", "is_paid", "is_active"]],
      },
    });
  });

  it("nothing changed: no write and no log row", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);

    const result = await editLeaveType(grant, ANNUAL_ID, annualAsStored);

    expect(result).toEqual({ ok: true, id: ANNUAL_ID, changed: false });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it.each(["not-a-uuid", "", "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01; drop table leave_types"])(
    "a leave type id that is not a UUID (%j) → type_not_found and no query after the lock",
    async (id) => {
      const grant = await priyasGrant();
      fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);

      const result = await editLeaveType(grant, id, annualAsStored);

      expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "type_not_found" });
      expect(fake.queries.map((q) => q.text)).toEqual(["select pg_advisory_xact_lock(7003)"]);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("23505 on leave_types_name_key → type_name_taken, rolled back", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.failOn(TYPE_UPDATE, { code: "23505", constraint_name: "leave_types_name_key" });

    const result = await editLeaveType(grant, ANNUAL_ID, { ...annualAsStored, name: "Holiday" });

    expect(result).toEqual({ ok: false, fieldErrors: { name: "type_name_taken" } });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

describe("setAllocationForEveryone", () => {
  it.each([
    ["three people", peopleAt("18.0", "18.0", null)],
    ["two hundred people", peopleAt(...Array.from({ length: 200 }, (_, i) => (i % 3 === 0 ? null : "18.0")))],
  ])("%s: one insert into leave_allocations … on conflict, and one log row", async (_name, people) => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, people);

    const result = await setAllocationForEveryone(grant, annualNextYear, TODAY);

    expect(result).toEqual({ ok: true, id: ANNUAL_ID, changed: true });
    const upserts = fake.queriesWith(ALLOCATION_UPSERT);
    expect(upserts).toHaveLength(1);
    const [upsert] = upserts;
    expect(upsert.text).toContain("insert into leave_allocations (id, employee_id, leave_type_id, year, days)");
    expect(upsert.text).toContain("gen_random_uuid()");
    expect(upsert.text).toContain("from employees where status <> 'exited'");
    expect(upsert.text).toContain(
      "on conflict (employee_id, leave_type_id, year) do update set days = excluded.days",
    );
    expect(upsert.values).toEqual([ANNUAL_ID, 2027, 20]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
    expect(writes()).toHaveLength(2);
  });

  it("logs the old values counted per value, and how many people change", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, peopleAt("18.0", "18.0", "20.0", null));

    await setAllocationForEveryone(grant, annualNextYear, TODAY);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "leave_allocation.set",
      "leave_allocation",
      `${ANNUAL_ID}:2027`,
      { json: { leave_type_id: ANNUAL_ID, year: 2027, previous: { "18": 2, "20": 1, none: 1 } } },
      { json: { leave_type_id: ANNUAL_ID, year: 2027, days: 20, people_changed: 3 } },
    ]);
  });

  it("reads, for the chosen type and year, every person who is not Exited with their present days", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, peopleAt("18.0"));

    await setAllocationForEveryone(grant, annualNextYear, TODAY);

    const [read] = fake.queriesWith(PEOPLE_READ);
    expect(read.text).toContain("from employees");
    expect(read.text).toContain("status <> 'exited'");
    expect(read.values).toEqual([ANNUAL_ID, 2027]);
  });

  it("everyone already at that number: no write and no log row", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, peopleAt("20.0", "20.0", "20.0"));

    const result = await setAllocationForEveryone(grant, annualNextYear, TODAY);

    expect(result).toEqual({ ok: true, id: ANNUAL_ID, changed: false });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("nobody who is not Exited: no write and no log row", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, []);

    const result = await setAllocationForEveryone(grant, annualNextYear, TODAY);

    expect(result).toEqual({ ok: true, id: ANNUAL_ID, changed: false });
    expect(writes()).toEqual([]);
  });

  it.each([
    ["a leave type id that is not a UUID", "not-a-uuid"],
    ["a UUID that is no leave type", MISSING_ID],
  ])("%s → alloc_type_required, and no query after reading the leave types", async (_name, leaveTypeId) => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);

    const result = await setAllocationForEveryone(grant, { ...annualNextYear, leaveTypeId }, TODAY);

    expect(result).toEqual({ ok: false, fieldErrors: { leaveTypeId: "alloc_type_required" } });
    expect(fake.queriesWith(PEOPLE_READ)).toHaveLength(0);
    expect(writes()).toEqual([]);
  });

  it("this year and next year come from `today`", async () => {
    const grant = await priyasGrant();
    fake.queueRows(TYPES_READ, LEAVE_TYPE_ROWS);
    fake.queueRows(PEOPLE_READ, peopleAt("18.0"));

    const result = await setAllocationForEveryone(grant, { ...annualNextYear, year: "2028" }, "2027-01-04");

    expect(result).toMatchObject({ ok: true, changed: true });
    expect(fake.queriesWith(ALLOCATION_UPSERT)[0].values).toEqual([ANNUAL_ID, 2028, 20]);
  });
});

/** Each holiday change, with a form or an id the rules refuse and what that refusal is. */
const HOLIDAY_REFUSALS: [string, Run, unknown][] = [
  [
    "addHoliday, Christmas's date",
    (grant) => addHoliday(grant, { holidayDate: "2026-12-25", name: "Another" }, TODAY),
    { ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } },
  ],
  [
    "addHoliday, an empty form",
    (grant) => addHoliday(grant, {}, TODAY),
    { ok: false, fieldErrors: { holidayDate: "holiday_date_required", name: "holiday_name_required" } },
  ],
  [
    "addHoliday, a year not allowed",
    (grant) => addHoliday(grant, { ...newHoliday, holidayDate: "2028-01-01" }, TODAY),
    { ok: false, fieldErrors: { holidayDate: "holiday_year_not_allowed" } },
  ],
  [
    "editHoliday, Republic Day's date",
    (grant) => editHoliday(grant, CHRISTMAS_ID, { ...christmasAsStored, holidayDate: "2027-01-26" }, TODAY),
    { ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } },
  ],
  [
    "editHoliday, a holiday that is not there",
    (grant) => editHoliday(grant, MISSING_HOLIDAY_ID, christmasAsStored, TODAY),
    { ok: false, fieldErrors: {}, formError: "holiday_not_found" },
  ],
  [
    "removeHoliday, a holiday that is not there",
    (grant) => removeHoliday(grant, MISSING_HOLIDAY_ID),
    { ok: false, fieldErrors: {}, formError: "holiday_not_found" },
  ],
];

describe("a holiday refusal writes nothing", () => {
  it.each(HOLIDAY_REFUSALS)(
    "%s: no write, no log row, rolled back, and the refusal returned",
    async (_name, run, expected) => {
      const grant = await priyasGrant();
      fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

      const result = await run(grant);

      expect(result).toEqual(expected);
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
      expect(fake.queries[0].text).toBe("select pg_advisory_xact_lock(7003)");
    },
  );
});

describe("addHoliday", () => {
  it("inserts the new holiday and logs it", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await addHoliday(grant, { holidayDate: " 2027-01-01 ", name: " New Year's Day ", id: "x" }, TODAY);

    expect(result).toEqual({ ok: true, id: expect.stringMatching(UUID), changed: true });
    if (!result.ok) throw new Error("unreachable");

    const inserts = fake.queriesWith(HOLIDAY_INSERT);
    expect(inserts).toHaveLength(1);
    expect(inserts[0].text).toContain("insert into holidays (id, holiday_date, name)");
    expect(inserts[0].values).toEqual([result.id, "2027-01-01", "New Year's Day"]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "holiday.create",
      "holiday",
      result.id,
      null,
      { json: { holiday_date: "2027-01-01", name: "New Year's Day" } },
    ]);
  });

  it("reads every holiday through the transaction, with the date as YYYY-MM-DD text", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    await addHoliday(grant, newHoliday, TODAY);

    const reads = fake.queriesWith(HOLIDAYS_READ);
    expect(reads).toHaveLength(1);
    expect(reads[0].text).toContain("holiday_date::text");
    expect(reads[0].handle).toBe(fake.transactions[0].handle);
  });

  it("23505 on holidays_holiday_date_key (someone took the date after the rules looked) → holiday_date_taken, rolled back", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);
    fake.failOn(HOLIDAY_INSERT, { code: "23505", constraint_name: "holidays_holiday_date_key" });

    const result = await addHoliday(grant, newHoliday, TODAY);

    expect(result).toEqual({ ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it.each([
    ["another unique rule", { code: "23505", constraint_name: "holidays_pkey" }],
    ["another error on the date", { code: "23514", constraint_name: "holidays_holiday_date_key" }],
  ])("%s is not a taken date: the error goes on to the caller, rolled back", async (_name, error) => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);
    fake.failOn(HOLIDAY_INSERT, error);

    await expect(addHoliday(grant, newHoliday, TODAY)).rejects.toThrow("Fake failure");

    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("this year and next year come from `today`", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await addHoliday(grant, { ...newHoliday, holidayDate: "2028-01-03" }, "2027-01-04");

    expect(result).toMatchObject({ ok: true, changed: true });
    expect(fake.queriesWith(HOLIDAY_INSERT)[0].values[1]).toBe("2028-01-03");
  });
});

describe("editHoliday", () => {
  it("a new name only: updates only name of that holiday, and logs only it", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await editHoliday(grant, CHRISTMAS_ID, { ...christmasAsStored, name: "Christmas" }, TODAY);

    expect(result).toEqual({ ok: true, id: CHRISTMAS_ID, changed: true });
    const updates = fake.queriesWith(HOLIDAY_UPDATE);
    expect(updates).toHaveLength(1);
    expect(updates[0].text).toMatch(/where id = \$\d+$/);
    expect(updates[0].values).toEqual([{ helper: { first: { name: "Christmas" }, rest: [["name"]] } }, CHRISTMAS_ID]);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "holiday.edit",
      "holiday",
      CHRISTMAS_ID,
      { json: { name: "Christmas Day" } },
      { json: { name: "Christmas" } },
    ]);
  });

  it("a new date and name: updates holiday_date and name, by column name, whatever the form holds", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);
    const raw = { holidayDate: "2026-12-24", name: "Christmas Eve", id: REPUBLIC_DAY_ID, holiday_date: "2026-01-01" };

    await editHoliday(grant, CHRISTMAS_ID, raw, TODAY);

    const [update] = fake.queriesWith(HOLIDAY_UPDATE);
    expect(update.values).toEqual([
      { helper: { first: { holiday_date: "2026-12-24", name: "Christmas Eve" }, rest: [["holiday_date", "name"]] } },
      CHRISTMAS_ID,
    ]);
  });

  it("nothing changed: no write and no log row", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await editHoliday(grant, CHRISTMAS_ID, christmasAsStored, TODAY);

    expect(result).toEqual({ ok: true, id: CHRISTMAS_ID, changed: false });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it.each(["not-a-uuid", "", "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01; drop table holidays"])(
    "a holiday id that is not a UUID (%j) → holiday_not_found and no query after the lock",
    async (id) => {
      const grant = await priyasGrant();
      fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

      const result = await editHoliday(grant, id, christmasAsStored, TODAY);

      expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "holiday_not_found" });
      expect(fake.queries.map((q) => q.text)).toEqual(["select pg_advisory_xact_lock(7003)"]);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("23505 on holidays_holiday_date_key → holiday_date_taken, rolled back", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);
    fake.failOn(HOLIDAY_UPDATE, { code: "23505", constraint_name: "holidays_holiday_date_key" });

    const result = await editHoliday(grant, CHRISTMAS_ID, { ...christmasAsStored, holidayDate: "2026-12-24" }, TODAY);

    expect(result).toEqual({ ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("another error on the update goes on to the caller, rolled back", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);
    fake.failOn(HOLIDAY_UPDATE, { code: "23505", constraint_name: "holidays_pkey" });

    await expect(
      editHoliday(grant, CHRISTMAS_ID, { ...christmasAsStored, holidayDate: "2026-12-24" }, TODAY),
    ).rejects.toThrow("Fake failure");

    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

describe("removeHoliday", () => {
  it("one delete from holidays of that holiday; the log row's before holds the date and name, after null", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await removeHoliday(grant, CHRISTMAS_ID);

    expect(result).toEqual({ ok: true, id: CHRISTMAS_ID, changed: true });
    const deletes = fake.queriesWith(HOLIDAY_DELETE);
    expect(deletes).toHaveLength(1);
    expect(deletes[0].text).toBe("delete from holidays where id = $1");
    expect(deletes[0].values).toEqual([CHRISTMAS_ID]);
    expect(deletes[0].handle).toBe(fake.transactions[0].handle);

    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values).toEqual([
      PRIYA_ID,
      "holiday.delete",
      "holiday",
      CHRISTMAS_ID,
      { json: { holiday_date: "2026-12-25", name: "Christmas Day" } },
      null,
    ]);
    expect(writes()).toHaveLength(2);
  });

  it.each(["not-a-uuid", "", "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01 or 1=1"])(
    "a holiday id that is not a UUID (%j) → holiday_not_found and no query after the lock",
    async (id) => {
      const grant = await priyasGrant();
      fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

      const result = await removeHoliday(grant, id);

      expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "holiday_not_found" });
      expect(fake.queries.map((q) => q.text)).toEqual(["select pg_advisory_xact_lock(7003)"]);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );
});

// Undo after removing a holiday (006 spec R-2): the lock, Priya's newest `holiday.delete` log row for
// that date, then the same add as "Add holiday" with the date and name from that row, in one
// transaction. The address gives only the date to look for.
describe("restoreHoliday", () => {
  const NOW = "2026-12-04T10:00:00.000Z";
  const REMOVALS_READ = "from activity_log";
  const newYearRemoved = {
    actorId: PRIYA_ID,
    at: "2026-12-04T09:58:00.000Z",
    before: { holiday_date: "2027-01-01", name: "New Year's Day" },
  };

  it("reads Priya's removal for that date in the transaction, then adds it back from the log row", async () => {
    const grant = await priyasGrant();
    fake.queueRows(REMOVALS_READ, [newYearRemoved]);
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await restoreHoliday(grant, "2027-01-01", TODAY, NOW);

    expect(result).toEqual({ ok: true, id: expect.stringMatching(UUID), changed: true });
    const [read] = fake.queriesWith(REMOVALS_READ);
    expect(read.text).toContain("action = 'holiday.delete'");
    expect(read.values).toEqual([PRIYA_ID, "2027-01-01"]);
    expect(read.handle).toBe(fake.transactions[0].handle);

    const [insert] = fake.queriesWith(HOLIDAY_INSERT);
    expect(insert.values).toEqual([expect.stringMatching(UUID), "2027-01-01", "New Year's Day"]);
    const [log] = fake.queriesWith(LOG_INSERT);
    expect(log.values.slice(0, 2)).toEqual([PRIYA_ID, "holiday.create"]);
    expect(fake.queries[0].text).toContain(LOCK);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("no removal by Priya for that date (a hand-made address) → refused, nothing written", async () => {
    const grant = await priyasGrant();
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await restoreHoliday(grant, "2027-01-01", TODAY, NOW);

    expect(result).toEqual({ ok: false, fieldErrors: {}, formError: "holiday_not_found" });
    // writes() would count the read itself: its text names 'holiday.delete'.
    expect(fake.queriesWith(HOLIDAY_INSERT)).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("a removal older than the Undo window → refused, nothing written", async () => {
    const grant = await priyasGrant();
    fake.queueRows(REMOVALS_READ, [{ ...newYearRemoved, at: "2026-12-04T08:00:00.000Z" }]);
    fake.queueRows(HOLIDAYS_READ, HOLIDAY_ROWS);

    const result = await restoreHoliday(grant, "2027-01-01", TODAY, NOW);

    expect(result).toMatchObject({ ok: false });
    // writes() would count the read itself: its text names 'holiday.delete'.
    expect(fake.queriesWith(HOLIDAY_INSERT)).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toEqual([]);
  });

  it("a grant for another action throws before any query", async () => {
    const grant = await priyasSectionGrant();
    await expect(restoreHoliday(grant, "2027-01-01", TODAY, NOW)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });
});
