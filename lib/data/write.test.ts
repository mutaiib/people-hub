import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize, type Grant } from "@/lib/auth/guard";
import { saveChange } from "@/lib/data/write";
import type { LogEntry } from "@/lib/domain/change-log";
import type { CurrentUser } from "@/lib/types";

// saveChange(grant, work): the one way to save a change and its log row together
// (contracts/changes.md section 1; tasks T009 and T010). The database client is the fake in
// tests/helpers/fake-tx.ts, so no test reaches a database. The grant is a real one from
// authorize(), with the session and the employee lookup mocked as in lib/auth/guard.test.ts
// (contracts/changes.md section 5, "Grants in tests").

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

const priya: CurrentUser = {
  id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11",
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

const NEW_EMPLOYEE_ID = "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c77";

/** A log entry for adding someone: `before` is null, as for every create. */
const createLog: LogEntry = {
  action: "employee.create",
  entityType: "employee",
  entityId: NEW_EMPLOYEE_ID,
  before: null,
  after: { full_name: "Asha Rao", status: "onboarding", checklist_tasks: 8 },
};

const LOG_INSERT = "insert into activity_log";

/** Priya's grant for employee.create, made the only way there is: through authorize(). */
async function priyasGrant() {
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
  const result = await authorize("employee.create", { kind: "none" });
  if (!result.ok) throw new Error("Priya should be allowed to add an employee");
  return result.grant;
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("saveChange", () => {
  it("saved: one activity_log insert, through work's handle, after work's queries, with the grant's actor; commits", async () => {
    const grant = await priyasGrant();
    let workHandle: unknown;

    const result = await saveChange(grant, async (tx) => {
      workHandle = tx;
      await tx`insert into employees (id, full_name) values (${NEW_EMPLOYEE_ID}, ${"Asha Rao"})`;
      await tx`insert into onboarding_tasks (id, employee_id) values (${"t1"}, ${NEW_EMPLOYEE_ID})`;
      return { outcome: "saved", result: { employeeId: NEW_EMPLOYEE_ID }, log: createLog };
    });

    expect(result).toEqual({ employeeId: NEW_EMPLOYEE_ID });

    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    const [logInsert] = logInserts;

    // The same handle work got, and that handle is the transaction's.
    expect(workHandle).toBeDefined();
    expect(logInsert.handle).toBe(workHandle);
    expect(fake.transactions).toHaveLength(1);
    expect(logInsert.handle).toBe(fake.transactions[0].handle);

    // After work's own queries: it is the last query run.
    expect(fake.queries).toHaveLength(3);
    expect(fake.queries[2]).toBe(logInsert);

    // The columns, and the values in the same order. The actor comes from the grant.
    expect(logInsert.text).toContain("actor_id, action, entity_type, entity_id, before, after");
    expect(logInsert.values).toHaveLength(6);
    expect(logInsert.values.slice(0, 4)).toEqual([
      priya.id,
      "employee.create",
      "employee",
      NEW_EMPLOYEE_ID,
    ]);
    // A null `before` is stored as SQL null, not as the json value null.
    expect(logInsert.values[4]).toBeNull();
    expect(logInsert.values[5]).toEqual({ json: createLog.after });

    expect(fake.transactions[0].state).toBe("committed");
  });

  it("saved: `before` with values is sent as json", async () => {
    const grant = await priyasGrant();
    const before = { job_title: "Analyst" };
    const after = { job_title: "Senior Analyst" };

    await saveChange(grant, async () => ({
      outcome: "saved",
      result: null,
      log: { action: "employee.edit", entityType: "employee", entityId: NEW_EMPLOYEE_ID, before, after },
    }));

    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values.slice(4)).toEqual([{ json: before }, { json: after }]);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("saved with several log entries (006 Story 10): one activity_log insert per entry, in order, through work's handle", async () => {
    const grant = await priyasGrant();
    const promoteLog: LogEntry = {
      action: "employee.edit",
      entityType: "employee",
      entityId: "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c88",
      before: { role: "employee" },
      after: { role: "manager" },
    };

    await saveChange(grant, async (tx) => {
      await tx`insert into employees (id, full_name) values (${NEW_EMPLOYEE_ID}, ${"Asha Rao"})`;
      return { outcome: "saved", result: null, log: [createLog, promoteLog] };
    });

    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(2);
    expect(logInserts.map((q) => q.values.slice(0, 4))).toEqual([
      [priya.id, "employee.create", "employee", NEW_EMPLOYEE_ID],
      [priya.id, "employee.edit", "employee", promoteLog.entityId],
    ]);
    expect(logInserts[1].values.slice(4)).toEqual([{ json: { role: "employee" } }, { json: { role: "manager" } }]);
    expect(logInserts.every((q) => q.handle === fake.transactions[0].handle)).toBe(true);
    expect(fake.queries.slice(-2)).toEqual(logInserts);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it.each(["no_change", "refused"] as const)(
    "%s: no activity_log insert, the transaction is rolled back, and the caller gets the result",
    async (outcome) => {
      const grant = await priyasGrant();
      const answer = { ok: false, reason: outcome };

      const result = await saveChange(grant, async (tx) => {
        // A write that must not be kept.
        await tx`update employees set job_title = ${"Lead"} where id = ${NEW_EMPLOYEE_ID}`;
        return { outcome, result: answer };
      });

      expect(result).toBe(answer);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("work throws: no activity_log insert, rolled back, and the same error reaches the caller", async () => {
    const grant = await priyasGrant();
    const failure = new Error("work failed");

    await expect(
      saveChange(grant, async (tx) => {
        await tx`update employees set job_title = ${"Lead"} where id = ${NEW_EMPLOYEE_ID}`;
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("the log insert fails: saveChange rejects, and the transaction was not committed", async () => {
    const grant = await priyasGrant();
    fake.failOn(LOG_INSERT, { code: "23503", constraint_name: "activity_log_actor_id_fkey" });

    await expect(
      saveChange(grant, async (tx) => {
        await tx`insert into employees (id, full_name) values (${NEW_EMPLOYEE_ID}, ${"Asha Rao"})`;
        return { outcome: "saved", result: { employeeId: NEW_EMPLOYEE_ID }, log: createLog };
      }),
    ).rejects.toMatchObject({ code: "23503", constraint_name: "activity_log_actor_id_fkey" });

    // The insert was tried once, inside the transaction, and the change went with it.
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  // Amendment B4: the grant's user becomes the log's actor, so saveChange itself refuses a grant
  // authorize() did not make, before it opens the transaction.
  it.each([
    [
      "a grant forged with a cast",
      async () =>
        ({
          [Symbol("grant")]: true,
          user: priya,
          action: "employee.create",
          target: { kind: "none" },
        }) as unknown as Grant,
    ],
    ["a copy of a real grant", async () => ({ ...(await priyasGrant()) })],
  ])("%s: throws, begin is never called, and work never runs", async (_name, makeGrant) => {
    const grant = await makeGrant();
    const work = vi.fn(async () => ({ outcome: "saved" as const, result: null, log: createLog }));

    await expect(saveChange(grant, work)).rejects.toThrow("This grant was not made by authorize().");

    expect(work).not.toHaveBeenCalled();
    // begin() records a transaction before anything else, so none means it was never called.
    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});
