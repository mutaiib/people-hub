import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertGrant,
  authorize,
  employeeTarget,
  leaveRequestTarget,
  onboardingTaskTarget,
  type Grant,
} from "@/lib/auth/guard";
import { completeTask, reopenTask, undoReopen, undoTask } from "@/lib/data/onboarding-changes";
import { can } from "@/lib/domain/permissions";
import type { FakeHandle } from "@/tests/helpers/fake-tx";
import type { Action, CurrentUser, EmployeeStatus, OnboardingOwner } from "@/lib/types";

// completeTask(grant, now): someone marks one checklist task done. The people lock, the task, the
// new hire and the new hire's tasks read through `tx`, then one update of the task, one update of
// the new hire's status when it was the last open task, and one log row, all in one transaction
// (contracts/changes.md §2, "lib/data/onboarding-changes.ts"; research.md 5; data-model.md
// "onboarding_tasks: the one change" and "employees: the one change"; tasks T016 and T017).
// The database client is the fake in tests/helpers/fake-tx.ts, so no test reaches a database.
// Every grant is a real one from authorize(), with the session and the lookups mocked as
// lib/data/leave-changes.test.ts does (contracts/changes.md §2, "Grants in tests").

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
  getLeaveRequestFacts: vi.fn<
    (id: string) => Promise<{
      requestId: string;
      employeeId: string;
      managerId: string | null;
      requesterStatus: EmployeeStatus;
    } | null>
  >(),
  getOnboardingTaskFacts: vi.fn<
    (id: string) => Promise<{
      taskId: string;
      owner: OnboardingOwner;
      employeeId: string;
      managerId: string | null;
    } | null>
  >(),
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

vi.mock("@/lib/data/onboarding-facts", () => ({
  getOnboardingTaskFacts: mocks.getOnboardingTaskFacts,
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

/** When the task is marked done, as the caller's new Date().toISOString() gives it. */
const NOW = "2026-12-04T09:30:00.000Z";

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const KABIR_ID = "3d5f7b9c-2e4a-4c6e-8a1b-4f6b8d0e2a44";

/** Kabir's checklist, as stored: one task per owner, and a second manager task. */
const HR_TASK_ID = "c0a1b2c3-d4e5-4f60-8a1b-2c3d4e5f6a01";
const IT_TASK_ID = "c0a1b2c3-d4e5-4f60-8a1b-2c3d4e5f6a02";
const MANAGER_TASK_ID = "c0a1b2c3-d4e5-4f60-8a1b-2c3d4e5f6a03";
const MANAGER_TASK_2_ID = "c0a1b2c3-d4e5-4f60-8a1b-2c3d4e5f6a04";
const NEW_HIRE_TASK_ID = "c0a1b2c3-d4e5-4f60-8a1b-2c3d4e5f6a05";

const LEAVE_REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d01";

const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Sharma",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: PRIYA_ID,
  directReportCount: 0,
};

const kabir: CurrentUser = {
  id: KABIR_ID,
  fullName: "Kabir Rao",
  role: "employee",
  status: "onboarding",
  managerId: ARJUN_ID,
  directReportCount: 0,
};

const LOCK = "pg_advisory_xact_lock";
const TASK_READ = "from onboarding_tasks where id = $1";
const HIRE_READ = "from employees";
const HIRE_TASKS_READ = "from onboarding_tasks where employee_id = $1";
const TASK_UPDATE = "update onboarding_tasks";
const HIRE_UPDATE = "update employees";
const TASK_INSERT = "insert into onboarding_tasks";
const LOG_INSERT = "insert into activity_log";

/**
 * A real onboarding.complete_task grant for one of Kabir's tasks, signed in as `user`, through
 * onboardingTaskTarget() and authorize(). `typedId` is the id as it came in; the facts give the
 * stored one.
 */
async function taskGrant(user: CurrentUser, taskId: string, owner: OnboardingOwner, typedId: string = taskId) {
  mocks.readSessionEmployeeId.mockResolvedValue(user.id);
  mocks.getSessionUser.mockResolvedValue(user);
  mocks.getOnboardingTaskFacts.mockResolvedValue({ taskId, owner, employeeId: KABIR_ID, managerId: ARJUN_ID });
  const target = await onboardingTaskTarget(typedId);
  if (!target) throw new Error("Kabir's task should be found");
  const result = await authorize("onboarding.complete_task", target);
  if (!result.ok) throw new Error(`${user.fullName} should be allowed to mark task ${taskId} done`);
  return { grant: result.grant, target };
}

/** Priya's real grant for Kabir's HR task. */
const priyasHrGrant = () => taskGrant(priya, HR_TASK_ID, "hr");

/** One of Kabir's task rows, as the read names its columns. */
function taskRow(id: string, doneBy: string | null = null) {
  return { id, employeeId: KABIR_ID, doneBy };
}

/** Kabir's own row, as the read names its columns. */
function hireRow(status: EmployeeStatus = "onboarding") {
  return { id: KABIR_ID, fullName: "Kabir Rao", status };
}

/**
 * Everything completeTask reads, in the order it reads it: the task, the new hire, then every task
 * of the new hire (`hireTasks`, as `{ id, doneBy }` rows).
 */
function queueCompletion({
  task = taskRow(HR_TASK_ID) as unknown,
  hire = hireRow() as unknown,
  hireTasks = [
    { id: HR_TASK_ID, doneBy: null },
    { id: IT_TASK_ID, doneBy: null },
    { id: MANAGER_TASK_ID, doneBy: null },
  ] as unknown[],
} = {}) {
  fake.queueRows(TASK_READ, [task]);
  fake.queueRows(HIRE_READ, [hire]);
  fake.queueRows(HIRE_TASKS_READ, hireTasks);
}

/** Kabir's checklist with only `openId` still open: every other task done by Priya. */
function lastOpen(openId: string) {
  return [HR_TASK_ID, IT_TASK_ID, MANAGER_TASK_ID, MANAGER_TASK_2_ID, NEW_HIRE_TASK_ID].map((id) => ({
    id,
    doneBy: id === openId ? null : PRIYA_ID,
  }));
}

/** Queries that write: any insert, update or delete. */
function writes() {
  return fake.queries.filter((q) => /\b(insert|update|delete)\b/i.test(q.text));
}

/**
 * Makes each answer on the transaction's handle come a timer tick later, as a database's would,
 * and counts the queries still waiting each time a new one starts, as lib/data/leave-changes.test.ts
 * does. Queries started together (Promise.all, or one left un-awaited) make `most` above 1
 * (contracts/changes.md §2, "One query at a time"). Call `restore` when done.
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

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("completeTask: the grant", () => {
  it.each([
    [
      "Priya's real onboarding.view grant for Kabir",
      async () => {
        mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
        mocks.getSessionUser.mockResolvedValue(priya);
        mocks.getEmployeeFacts.mockResolvedValue({ id: KABIR_ID, managerId: ARJUN_ID, status: "onboarding" });
        const target = await employeeTarget(KABIR_ID);
        if (!target) throw new Error("Kabir's record should be found");
        const result = await authorize("onboarding.view", target);
        if (!result.ok) throw new Error("Priya should be allowed onboarding.view");
        return result.grant;
      },
      'A grant for "onboarding.view" was used where only [onboarding.complete_task] is allowed.',
    ],
    [
      "Priya's real onboarding.list grant",
      async () => {
        mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
        mocks.getSessionUser.mockResolvedValue(priya);
        const result = await authorize("onboarding.list", { kind: "none" });
        if (!result.ok) throw new Error("Priya should be allowed onboarding.list");
        return result.grant;
      },
      'A grant for "onboarding.list" was used where only [onboarding.complete_task] is allowed.',
    ],
  ])("a grant for another action (%s) throws before any query", async (_name, makeGrant, message) => {
    const grant = await makeGrant();
    queueCompletion();

    await expect(completeTask(grant, NOW)).rejects.toThrow(message);

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    [
      "an employee",
      async () => {
        mocks.getEmployeeFacts.mockResolvedValue({ id: KABIR_ID, managerId: ARJUN_ID, status: "onboarding" });
        const target = await employeeTarget(KABIR_ID);
        if (!target) throw new Error("Kabir's record should be found");
        return target;
      },
      'A grant for a "employee" target was used where a task is needed.',
    ],
    [
      "a leave request",
      async () => {
        mocks.getLeaveRequestFacts.mockResolvedValue({
          requestId: LEAVE_REQUEST_ID,
          employeeId: KABIR_ID,
          managerId: ARJUN_ID,
          requesterStatus: "onboarding",
        });
        const target = await leaveRequestTarget(LEAVE_REQUEST_ID);
        if (!target) throw new Error("Kabir's request should be found");
        return target;
      },
      'A grant for a "leave_request" target was used where a task is needed.',
    ],
  ])("a grant whose target is %s throws before any query", async (_name, makeTarget, message) => {
    mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
    mocks.getSessionUser.mockResolvedValue(priya);
    const target = await makeTarget();
    // The real can() never allows onboarding.complete_task on this kind of target. Here it says yes
    // once, so authorize() makes a real grant whose only fault is its target.
    vi.mocked(can).mockReturnValueOnce(true);
    const result = await authorize("onboarding.complete_task", target);
    if (!result.ok) throw new Error("authorize() should have made the grant");
    expect(() => assertGrant(result.grant, "onboarding.complete_task")).not.toThrow();
    queueCompletion();

    await expect(completeTask(result.grant, NOW)).rejects.toThrow(message);

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    [
      "a grant forged with a cast",
      async () => {
        const { target } = await priyasHrGrant();
        return {
          [Symbol("grant")]: true,
          user: priya,
          action: "onboarding.complete_task" as Action,
          target,
        } as unknown as Grant;
      },
    ],
    ["a copy of a real grant", async () => ({ ...(await priyasHrGrant()).grant })],
  ])("%s: throws before any query, and begin is never called", async (_name, makeGrant) => {
    const grant = await makeGrant();
    queueCompletion();

    await expect(completeTask(grant, NOW)).rejects.toThrow("This grant was not made by authorize().");

    // begin() records a transaction before anything else, so none means it was never called.
    expect(fake.transactions).toHaveLength(0);
    expect(fake.queries).toHaveLength(0);
  });
});

describe("completeTask: one transaction, one query at a time", () => {
  it.each([
    ["a task that is not the last (saved)", () => queueCompletion()],
    ["the last open task (saved)", () => queueCompletion({ hireTasks: lastOpen(HR_TASK_ID) })],
    ["a task already done (refused)", () => queueCompletion({ task: taskRow(HR_TASK_ID, ARJUN_ID) })],
    ["a task of an Exited new hire (refused)", () => queueCompletion({ hire: hireRow("exited") })],
    ["a task that is no longer there (refused)", () => {}],
  ])("%s: the people lock is the first query, and every query ran through the transaction's handle", async (_name, queue) => {
    const { grant } = await priyasHrGrant();
    queue();

    await completeTask(grant, NOW);

    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(first.handle).toBe(handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
    // None through the shared client.
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
  });

  it("the last open task: the lock, the task, the new hire, the new hire's tasks, the task update, the status update, then the log", async () => {
    const { grant } = await priyasHrGrant();
    queueCompletion({ hireTasks: lastOpen(HR_TASK_ID) });

    await completeTask(grant, NOW);

    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(7);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(TASK_READ);
    expect(order[2]).toContain(HIRE_READ);
    expect(order[3]).toContain(HIRE_TASKS_READ);
    expect(order[4]).toContain(TASK_UPDATE);
    expect(order[5]).toContain(HIRE_UPDATE);
    expect(order[6]).toContain(LOG_INSERT);
  });

  it("a task that is not the last: the same, with no status update", async () => {
    const { grant } = await priyasHrGrant();
    queueCompletion();

    await completeTask(grant, NOW);

    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(6);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(TASK_READ);
    expect(order[2]).toContain(HIRE_READ);
    expect(order[3]).toContain(HIRE_TASKS_READ);
    expect(order[4]).toContain(TASK_UPDATE);
    expect(order[5]).toContain(LOG_INSERT);
  });

  it.each([
    ["a task that is not the last (saved)", () => queueCompletion(), 6, { ok: true, becameActive: false }],
    [
      "the last open task (saved)",
      () => queueCompletion({ hireTasks: lastOpen(HR_TASK_ID) }),
      7,
      { ok: true, becameActive: true },
    ],
    [
      "a task already done (refused)",
      () => queueCompletion({ task: taskRow(HR_TASK_ID, ARJUN_ID) }),
      4,
      { ok: false, formError: "task_already_done" },
    ],
  ])(
    "%s: each query on the transaction's handle is answered before the next one starts",
    async (_name, queue, queryCount, expected) => {
      const { grant } = await priyasHrGrant();
      queue();

      const { count, restore } = countWaitingQueries();
      try {
        const result = await completeTask(grant, NOW);
        expect(result).toEqual(expected);
      } finally {
        restore();
      }

      expect(fake.queries).toHaveLength(queryCount);
      expect(count.most).toBe(1);
    },
  );
});

describe("completeTask: what it reads, writes and logs", () => {
  it("the task read and updated is the grant's task, and done_by is the grant's user", async () => {
    const { grant } = await taskGrant(arjun, MANAGER_TASK_ID, "manager");
    queueCompletion({ task: taskRow(MANAGER_TASK_ID) });

    const result = await completeTask(grant, NOW);

    expect(result).toEqual({ ok: true, becameActive: false });
    const [taskRead] = fake.queriesWith(TASK_READ);
    expect(taskRead.values).toEqual([MANAGER_TASK_ID]);
    const [update] = fake.queriesWith(TASK_UPDATE);
    expect(update.values).toEqual([grant.user.id, NOW, MANAGER_TASK_ID]);
    expect(grant.user.id).toBe(ARJUN_ID);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[0]).toBe(ARJUN_ID);
    expect(logInsert.values[3]).toBe(MANAGER_TASK_ID);
  });

  it("the new hire marks their own task: done_by is the new hire", async () => {
    const { grant } = await taskGrant(kabir, NEW_HIRE_TASK_ID, "new_hire");
    queueCompletion({ task: taskRow(NEW_HIRE_TASK_ID) });

    await completeTask(grant, NOW);

    const [update] = fake.queriesWith(TASK_UPDATE);
    expect(update.values).toEqual([KABIR_ID, NOW, NEW_HIRE_TASK_ID]);
  });

  it("the task is the grant's, as stored, whatever letter case was typed", async () => {
    const { grant } = await taskGrant(priya, HR_TASK_ID, "hr", HR_TASK_ID.toUpperCase());
    queueCompletion();

    await completeTask(grant, NOW);

    const [taskRead] = fake.queriesWith(TASK_READ);
    expect(taskRead.values).toEqual([HR_TASK_ID]);
    const [update] = fake.queriesWith(TASK_UPDATE);
    expect(update.values[2]).toBe(HR_TASK_ID);
  });

  it("reads the task only as a checklist row, then the new hire and their tasks by the task's employee", async () => {
    const { grant } = await priyasHrGrant();
    queueCompletion();

    await completeTask(grant, NOW);

    // Never a template row: a template row has no employee_id.
    const [taskRead] = fake.queriesWith(TASK_READ);
    expect(taskRead.text).toContain("employee_id is not null");
    const [hireRead] = fake.queriesWith(HIRE_READ);
    expect(hireRead.text).toContain("full_name");
    expect(hireRead.text).toContain("status");
    expect(hireRead.values).toEqual([KABIR_ID]);
    const [hireTasksRead] = fake.queriesWith(HIRE_TASKS_READ);
    expect(hireTasksRead.text).toContain("done_by");
    expect(hireTasksRead.values).toEqual([KABIR_ID]);
  });

  it("a task that is not the last: one task update, no status update, and exactly one log row, through one handle", async () => {
    const { grant } = await priyasHrGrant();
    queueCompletion();

    const result = await completeTask(grant, NOW);

    expect(result).toEqual({ ok: true, becameActive: false });

    const updates = fake.queriesWith(TASK_UPDATE);
    expect(updates).toHaveLength(1);
    expect(updates[0].text).toBe(
      "update onboarding_tasks set done_by = $1, done_at = $2 where id = $3 and done_by is null",
    );
    expect(updates[0].values).toEqual([PRIYA_ID, NOW, HR_TASK_ID]);
    expect(fake.queriesWith(HIRE_UPDATE)).toHaveLength(0);

    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      PRIYA_ID,
      "onboarding.complete_task",
      "onboarding_task",
      HR_TASK_ID,
      { json: { done_by: null, done_at: null } },
      { json: { done_by: PRIYA_ID, done_at: NOW } },
    ]);

    expect(writes()).toHaveLength(2);
    const handle = fake.transactions[0].handle;
    expect(updates[0].handle).toBe(handle);
    expect(logInserts[0].handle).toBe(handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("the last open task: one task update, one status update to active, and exactly one log row, through one handle", async () => {
    const { grant } = await priyasHrGrant();
    queueCompletion({ hireTasks: lastOpen(HR_TASK_ID) });

    const result = await completeTask(grant, NOW);

    expect(result).toEqual({ ok: true, becameActive: true });

    const taskUpdates = fake.queriesWith(TASK_UPDATE);
    expect(taskUpdates).toHaveLength(1);
    expect(taskUpdates[0].values).toEqual([PRIYA_ID, NOW, HR_TASK_ID]);

    const hireUpdates = fake.queriesWith(HIRE_UPDATE);
    expect(hireUpdates).toHaveLength(1);
    expect(hireUpdates[0].text).toBe(
      "update employees set status = 'active', updated_at = now() where id = $1 and status = 'onboarding'",
    );
    expect(hireUpdates[0].values).toEqual([KABIR_ID]);

    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      PRIYA_ID,
      "onboarding.complete_task",
      "onboarding_task",
      HR_TASK_ID,
      { json: { done_by: null, done_at: null, employee_status: "onboarding" } },
      { json: { done_by: PRIYA_ID, done_at: NOW, employee_status: "active" } },
    ]);

    expect(writes()).toHaveLength(3);
    const handle = fake.transactions[0].handle;
    expect(taskUpdates[0].handle).toBe(handle);
    expect(hireUpdates[0].handle).toBe(handle);
    expect(logInserts[0].handle).toBe(handle);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("a checklist of one task: marking it makes the new hire active", async () => {
    const { grant } = await priyasHrGrant();
    queueCompletion({ hireTasks: [{ id: HR_TASK_ID, doneBy: null }] });

    const result = await completeTask(grant, NOW);

    expect(result).toEqual({ ok: true, becameActive: true });
    expect(fake.queriesWith(HIRE_UPDATE)).toHaveLength(1);
  });

  it("two completions one after the other for the last two tasks: the second sets the status to active", async () => {
    const first = await taskGrant(arjun, MANAGER_TASK_ID, "manager");
    const second = await taskGrant(arjun, MANAGER_TASK_2_ID, "manager");

    // The first: both manager tasks still open.
    const twoOpen = lastOpen(MANAGER_TASK_ID).map((row) =>
      row.id === MANAGER_TASK_2_ID ? { ...row, doneBy: null } : row,
    );
    queueCompletion({ task: taskRow(MANAGER_TASK_ID), hireTasks: twoOpen });
    expect(await completeTask(first.grant, NOW)).toEqual({ ok: true, becameActive: false });
    expect(fake.queriesWith(HIRE_UPDATE)).toHaveLength(0);

    // The second, read under the lock after the first committed: the first now shows as done.
    fake.reset();
    const oneOpen = lastOpen(MANAGER_TASK_2_ID).map((row) =>
      row.id === MANAGER_TASK_ID ? { ...row, doneBy: ARJUN_ID } : row,
    );
    queueCompletion({ task: taskRow(MANAGER_TASK_2_ID), hireTasks: oneOpen });
    expect(await completeTask(second.grant, NOW)).toEqual({ ok: true, becameActive: true });

    const [taskUpdate] = fake.queriesWith(TASK_UPDATE);
    expect(taskUpdate.values).toEqual([ARJUN_ID, NOW, MANAGER_TASK_2_ID]);
    const hireUpdates = fake.queriesWith(HIRE_UPDATE);
    expect(hireUpdates).toHaveLength(1);
    expect(hireUpdates[0].text).toContain("set status = 'active'");
    expect(hireUpdates[0].values).toEqual([KABIR_ID]);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[5]).toEqual({
      json: { done_by: ARJUN_ID, done_at: NOW, employee_status: "active" },
    });
  });

  it.each([
    [
      "a task already done",
      () => queueCompletion({ task: taskRow(HR_TASK_ID, ARJUN_ID) }),
      { ok: false, formError: "task_already_done" },
    ],
    [
      "a task already done, of an Exited new hire",
      () => queueCompletion({ task: taskRow(HR_TASK_ID, ARJUN_ID), hire: hireRow("exited") }),
      { ok: false, formError: "task_already_done" },
    ],
    [
      "an open task of an Exited new hire",
      () => queueCompletion({ hire: hireRow("exited") }),
      { ok: false, formError: "hire_exited", details: { fullName: "Kabir Rao" } },
    ],
    [
      "an open task of an Active person",
      () => queueCompletion({ hire: hireRow("active") }),
      { ok: false, formError: "hire_not_onboarding" },
    ],
  ])(
    "a refusal (%s) runs no update, writes no log row, rolls back, and returns the refusal",
    async (_name, queue, expected) => {
      const { grant } = await priyasHrGrant();
      queue();

      const result = await completeTask(grant, NOW);

      expect(result).toEqual(expected);
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(TASK_UPDATE)).toHaveLength(0);
      expect(fake.queriesWith(HIRE_UPDATE)).toHaveLength(0);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions).toHaveLength(1);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("an unknown task (no row): task_not_found, nothing more read, no write", async () => {
    const { grant } = await priyasHrGrant();

    const result = await completeTask(grant, NOW);

    expect(result).toEqual({ ok: false, formError: "task_not_found" });
    const order = fake.queries.map((q) => q.text);
    expect(order).toHaveLength(2);
    expect(order[0]).toContain(LOCK);
    expect(order[1]).toContain(TASK_READ);
    expect(writes()).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it.each([
    ["a task that is not the last", () => queueCompletion()],
    ["the last open task", () => queueCompletion({ hireTasks: lastOpen(HR_TASK_ID) })],
    ["a refusal", () => queueCompletion({ hire: hireRow("exited") })],
    ["an unknown task", () => {}],
  ])("%s: never inserts into onboarding_tasks", async (_name, queue) => {
    const { grant } = await priyasHrGrant();
    queue();

    await completeTask(grant, NOW);

    expect(fake.queriesWith(TASK_INSERT)).toHaveLength(0);
    expect(fake.queries.some((q) => /insert\s+into\s+onboarding_tasks/i.test(q.text))).toBe(false);
  });
});

// undoTask(grant): the person who marked a task done takes it back, straight after (006 Story 10
// check 16; OB-3 red line of 5 Dec 2026). Under the people lock it reads the task, the new hire and
// the latest log row about the new hire's checklist, then reopens the task, puts a person the mark
// made Active back to Onboarding, and writes one onboarding.undo_task row, all in one transaction.
// The grant is the onboarding.complete_task one: whoever may mark a task may ask to take their own
// mark back; decideUndoTask then lets only the person who marked it.
describe("undoTask", () => {
  const LATEST_READ = "from activity_log";
  const DONE_AT = "2026-12-04T09:30:00.000Z";

  /** Kabir's HR task, done by `doneBy`, as the read names its columns. */
  function doneTaskRow(doneBy: string | null = PRIYA_ID, extra: Record<string, unknown> = {}) {
    return { id: HR_TASK_ID, employeeId: KABIR_ID, owner: "hr", sortOrder: 1, doneBy, doneAt: doneBy ? DONE_AT : null, ...extra };
  }

  /** The latest log row about Kabir's checklist: by default, Priya's mark of the HR task. */
  function latestRow(extra: Record<string, unknown> = {}) {
    return {
      action: "onboarding.complete_task",
      entityId: HR_TASK_ID,
      actorId: PRIYA_ID,
      after: { done_by: PRIYA_ID, done_at: DONE_AT },
      ...extra,
    };
  }

  function queueUndo({ task = doneTaskRow() as unknown, hire = hireRow() as unknown, latest = [latestRow()] as unknown[] } = {}) {
    fake.queueRows(TASK_READ, [task]);
    fake.queueRows(HIRE_READ, [hire]);
    fake.queueRows(LATEST_READ, latest);
  }

  it("a grant for another action throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
    mocks.getSessionUser.mockResolvedValue(priya);
    const result = await authorize("onboarding.list", { kind: "none" });
    if (!result.ok) throw new Error("Priya should be allowed onboarding.list");
    queueUndo();

    await expect(undoTask(result.grant)).rejects.toThrow(
      'A grant for "onboarding.list" was used where only [onboarding.complete_task] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("reopens the task: lock, task, new hire, latest change, one update, one log row, one handle, in order", async () => {
    const { grant } = await priyasHrGrant();
    queueUndo();

    const result = await undoTask(grant);

    expect(result).toEqual({ ok: true, backToOnboarding: false });
    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");

    const [lock, taskRead, hireRead, latestRead, update, logInsert, ...rest] = fake.queries;
    expect(rest).toEqual([]);
    expect(lock.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(taskRead.values).toEqual([HR_TASK_ID]);
    expect(taskRead.text).toContain("employee_id is not null");
    expect(hireRead.values).toEqual([KABIR_ID]);
    // The latest change to Kabir's checklist: the newest log row about any of his tasks.
    expect(latestRead.text).toContain(LATEST_READ);
    expect(latestRead.text).toContain("entity_type = 'onboarding_task'");
    expect(latestRead.text).toContain("order by id desc");
    expect(latestRead.text).toContain("limit 1");
    expect(latestRead.values).toEqual([KABIR_ID]);
    // Only this task, only while it is still Priya's mark.
    expect(update.text).toBe(
      "update onboarding_tasks set done_by = null, done_at = null where id = $1 and done_by = $2",
    );
    expect(update.values).toEqual([HR_TASK_ID, PRIYA_ID]);
    expect(logInsert.values).toEqual([
      PRIYA_ID,
      "onboarding.undo_task",
      "onboarding_task",
      HR_TASK_ID,
      { json: { done_by: PRIYA_ID, done_at: DONE_AT } },
      { json: { done_by: null, done_at: null } },
    ]);
    expect(fake.queriesWith(HIRE_UPDATE)).toHaveLength(0);
  });

  it("a done_at read as a Date is logged as ISO text", async () => {
    const { grant } = await priyasHrGrant();
    queueUndo({ task: doneTaskRow(PRIYA_ID, { doneAt: new Date(DONE_AT) }) });

    await undoTask(grant);

    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[4]).toEqual({ json: { done_by: PRIYA_ID, done_at: DONE_AT } });
  });

  it("the mark had made Kabir Active: he is Onboarding again, in the same transaction, and the log says so", async () => {
    const { grant } = await priyasHrGrant();
    queueUndo({
      hire: hireRow("active"),
      latest: [latestRow({ after: { done_by: PRIYA_ID, done_at: DONE_AT, employee_status: "active" } })],
    });

    const result = await undoTask(grant);

    expect(result).toEqual({ ok: true, backToOnboarding: true });
    const [statusUpdate] = fake.queriesWith(HIRE_UPDATE);
    expect(statusUpdate.text).toContain("status = 'onboarding'");
    expect(statusUpdate.text).toContain("status = 'active'");
    expect(statusUpdate.values).toEqual([KABIR_ID]);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values.slice(4)).toEqual([
      { json: { done_by: PRIYA_ID, done_at: DONE_AT, employee_status: "active" } },
      { json: { done_by: null, done_at: null, employee_status: "onboarding" } },
    ]);
    expect(writes().map((q) => q.text.split(" ").slice(0, 3).join(" "))).toEqual([
      "update onboarding_tasks set",
      "update employees set",
      "insert into activity_log",
    ]);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it.each([
    ["someone else marked it", { task: doneTaskRow(ARJUN_ID), latest: [latestRow({ actorId: ARJUN_ID })] }, "not_your_mark"],
    ["another task was marked since", { latest: [latestRow({ entityId: IT_TASK_ID })] }, "checklist_changed"],
    ["nothing in the log about the checklist", { latest: [] }, "checklist_changed"],
    ["the task is open", { task: doneTaskRow(null) }, "task_not_done"],
  ])("a refusal (%s) writes nothing and rolls back", async (_what, queued, formError) => {
    const { grant } = await priyasHrGrant();
    queueUndo(queued);

    const result = await undoTask(grant);

    expect(result).toEqual({ ok: false, formError });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("an unknown task: task_not_found, nothing more read, no write", async () => {
    const { grant } = await priyasHrGrant();
    fake.queueRows(TASK_READ, []);

    const result = await undoTask(grant);

    expect(result).toEqual({ ok: false, formError: "task_not_found" });
    expect(fake.queries.map((q) => q.text)).toEqual([
      "select pg_advisory_xact_lock(7002)",
      fake.queriesWith(TASK_READ)[0].text,
    ]);
  });
});

// reopenTask(grant) and undoReopen(grant) (006 Story 12 check 14; owner, 5 Dec 2026): the person who
// marked a task done, or an HR Admin, reopens it until the checklist is finished; Undo puts the mark
// back as it was. Each under the people lock, with its one log row, in one transaction.
describe("reopenTask and undoReopen", () => {
  const LATEST_READ = "from activity_log";
  const DONE_AT = "2026-12-01T09:30:00.000Z";

  /** A real onboarding.reopen_task grant for one of Kabir's tasks, signed in as `user`. */
  async function reopenGrant(user: CurrentUser, taskId: string, owner: OnboardingOwner) {
    mocks.readSessionEmployeeId.mockResolvedValue(user.id);
    mocks.getSessionUser.mockResolvedValue(user);
    mocks.getOnboardingTaskFacts.mockResolvedValue({ taskId, owner, employeeId: KABIR_ID, managerId: ARJUN_ID });
    const target = await onboardingTaskTarget(taskId);
    if (!target) throw new Error("Kabir's task should be found");
    const result = await authorize("onboarding.reopen_task", target);
    if (!result.ok) throw new Error(`${user.fullName} should be allowed to reopen task ${taskId}`);
    return result.grant;
  }

  /** Kabir's manager task, done by `doneBy`, as the read names its columns. */
  function managerTaskRow(doneBy: string | null = ARJUN_ID) {
    return { id: MANAGER_TASK_ID, employeeId: KABIR_ID, owner: "manager", sortOrder: 2, doneBy, doneAt: doneBy ? DONE_AT : null };
  }

  it("a grant for complete_task can't reopen: it throws before any query", async () => {
    const { grant } = await priyasHrGrant();

    await expect(reopenTask(grant)).rejects.toThrow(
      'A grant for "onboarding.complete_task" was used where only [onboarding.reopen_task] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
  });

  it("Arjun reopens his own mark: lock, task, new hire, one update, one log row, in one transaction", async () => {
    const grant = await reopenGrant(arjun, MANAGER_TASK_ID, "manager");
    fake.queueRows(TASK_READ, [managerTaskRow()]);
    fake.queueRows(HIRE_READ, [hireRow()]);

    const result = await reopenTask(grant);

    expect(result).toEqual({ ok: true });
    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("committed");
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    const [lock, taskRead, hireRead, update, logInsert, ...rest] = fake.queries;
    expect(rest).toEqual([]);
    expect(lock.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(taskRead.values).toEqual([MANAGER_TASK_ID]);
    expect(hireRead.values).toEqual([KABIR_ID]);
    expect(update.text).toBe(
      "update onboarding_tasks set done_by = null, done_at = null where id = $1 and done_by = $2",
    );
    expect(update.values).toEqual([MANAGER_TASK_ID, ARJUN_ID]);
    expect(logInsert.values).toEqual([
      ARJUN_ID,
      "onboarding.reopen_task",
      "onboarding_task",
      MANAGER_TASK_ID,
      { json: { done_by: ARJUN_ID, done_at: DONE_AT } },
      { json: { done_by: null, done_at: null } },
    ]);
    expect(fake.queriesWith(HIRE_UPDATE)).toHaveLength(0);
  });

  it("Priya (HR) reopens a task Arjun marked; the log names Priya as the one who did it", async () => {
    const grant = await reopenGrant(priya, MANAGER_TASK_ID, "manager");
    fake.queueRows(TASK_READ, [managerTaskRow(ARJUN_ID)]);
    fake.queueRows(HIRE_READ, [hireRow()]);

    expect(await reopenTask(grant)).toEqual({ ok: true });
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[0]).toBe(PRIYA_ID);
  });

  it.each([
    ["someone else marked it", managerTaskRow(PRIYA_ID), hireRow(), "reopen_not_allowed"],
    ["the checklist is finished", managerTaskRow(), hireRow("active"), "checklist_finished"],
    ["the task is open", managerTaskRow(null), hireRow(), "task_open"],
  ])("a refusal (%s) writes nothing and rolls back", async (_what, task, hire, formError) => {
    const grant = await reopenGrant(arjun, MANAGER_TASK_ID, "manager");
    fake.queueRows(TASK_READ, [task]);
    fake.queueRows(HIRE_READ, [hire]);

    const result = await reopenTask(grant);

    expect(result).toEqual({ ok: false, formError });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("undoReopen puts Arjun's mark back as it was, after reading the latest change, in one transaction", async () => {
    const grant = await reopenGrant(priya, MANAGER_TASK_ID, "manager");
    fake.queueRows(TASK_READ, [managerTaskRow(null)]);
    fake.queueRows(HIRE_READ, [hireRow()]);
    fake.queueRows(LATEST_READ, [
      {
        action: "onboarding.reopen_task",
        entityId: MANAGER_TASK_ID,
        actorId: PRIYA_ID,
        before: { done_by: ARJUN_ID, done_at: DONE_AT },
        after: { done_by: null, done_at: null },
      },
    ]);

    const result = await undoReopen(grant);

    expect(result).toEqual({ ok: true });
    expect(fake.transactions[0].state).toBe("committed");
    const [lock, , , latestRead, update, logInsert, ...rest] = fake.queries;
    expect(rest).toEqual([]);
    expect(lock.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(latestRead.text).toContain("before");
    expect(update.text).toBe(
      "update onboarding_tasks set done_by = $1, done_at = $2 where id = $3 and done_by is null",
    );
    expect(update.values).toEqual([ARJUN_ID, DONE_AT, MANAGER_TASK_ID]);
    expect(logInsert.values).toEqual([
      PRIYA_ID,
      "onboarding.undo_reopen",
      "onboarding_task",
      MANAGER_TASK_ID,
      { json: { done_by: null, done_at: null } },
      { json: { done_by: ARJUN_ID, done_at: DONE_AT } },
    ]);
  });

  it("undoReopen after someone else's change: reopen_changed, nothing written", async () => {
    const grant = await reopenGrant(priya, MANAGER_TASK_ID, "manager");
    fake.queueRows(TASK_READ, [managerTaskRow(null)]);
    fake.queueRows(HIRE_READ, [hireRow()]);
    fake.queueRows(LATEST_READ, [{ action: "onboarding.complete_task", entityId: HR_TASK_ID, actorId: PRIYA_ID, before: null, after: {} }]);

    expect(await undoReopen(grant)).toEqual({ ok: false, formError: "reopen_changed" });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// Mark as done on the new hire's contact-details task is refused: saving the contact form does it
// (006 Story 10 check 15). The task read gives the owner and the place the rule reads.
describe("completeTask: the contact-details task", () => {
  it("is refused as contact_task, with no write", async () => {
    const { grant } = await taskGrant(kabir, NEW_HIRE_TASK_ID, "new_hire");
    queueCompletion({
      task: { id: NEW_HIRE_TASK_ID, employeeId: KABIR_ID, doneBy: null, owner: "new_hire", sortOrder: 6 },
      hireTasks: [{ id: NEW_HIRE_TASK_ID, doneBy: null }],
    });

    const result = await completeTask(grant, NOW);

    expect(result).toEqual({ ok: false, formError: "contact_task" });
    expect(writes()).toEqual([]);
    const [taskRead] = fake.queriesWith(TASK_READ);
    expect(taskRead.text).toContain("owner");
    expect(taskRead.text).toContain("sort_order");
  });
});
