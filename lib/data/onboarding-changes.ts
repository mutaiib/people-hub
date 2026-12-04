import "server-only";
import { grantedTaskId, type Grant } from "@/lib/auth/guard";
import { decideCompleteTask, type TaskRefusal } from "@/lib/domain/onboarding";
import type { EmployeeStatus } from "@/lib/types";
import { saveChange, type WriteTx } from "./write";

// Marking one checklist task done (004 contracts/changes.md §2, "lib/data/onboarding-changes.ts";
// research.md 5; data-model.md "onboarding_tasks: the one change" and "employees: the one
// change"). It runs inside one saveChange call: it takes the people lock, loads the task, the new
// hire and the new hire's tasks through `tx`, hands them to decideCompleteTask in
// lib/domain/onboarding.ts, and writes what that returns. Every query uses `tx`, never the shared
// client, and each one is awaited before the next starts: queries sent together inside a
// transaction can hang on the database pooler ("One query at a time").
// It never inserts into onboarding_tasks and never reads a template row (a row with no
// employee_id): 002's addEmployee is the only code that copies the template.

/** What completeTask returns (contracts/changes.md §2). */
export type CompleteResult = { ok: true; becameActive: boolean } | TaskRefusal;

/**
 * 002's people lock (research.md 5). This change can write employees.status, and 002's edit and
 * exit run under the same key, so a completion and an exit of the same person can't cross. Two
 * completions of the last two tasks queue here, and the second reads the first as done. Released
 * when the transaction ends.
 */
async function lockPeople(tx: WriteTx): Promise<void> {
  await tx`select pg_advisory_xact_lock(7002)`;
}

type TaskRow = { id: string; employeeId: string; doneBy: string | null };

/** One checklist task by its id, or null when there is none or it is a template row. */
async function loadTask(tx: WriteTx, taskId: string): Promise<TaskRow | null> {
  const rows = await tx<TaskRow[]>`
    select
      id,
      employee_id as "employeeId",
      done_by as "doneBy"
    from onboarding_tasks
    where id = ${taskId} and employee_id is not null
  `;
  return rows[0] ?? null;
}

type HireRow = { id: string; fullName: string; status: EmployeeStatus };

/** The new hire whose task it is, or null when there is no such person. */
async function loadHire(tx: WriteTx, employeeId: string): Promise<HireRow | null> {
  const rows = await tx<HireRow[]>`
    select
      id,
      full_name as "fullName",
      status
    from employees
    where id = ${employeeId}
  `;
  return rows[0] ?? null;
}

/** Every task of the new hire's checklist: whether each one is done. */
async function loadHireTasks(tx: WriteTx, employeeId: string): Promise<{ id: string; doneBy: string | null }[]> {
  const rows = await tx<{ id: string; doneBy: string | null }[]>`
    select
      id,
      done_by as "doneBy"
    from onboarding_tasks
    where employee_id = ${employeeId}
  `;
  return [...rows];
}

/**
 * The signed-in person marks one checklist task done (contracts/changes.md §2; spec FR-012 to
 * FR-016, FR-035, FR-036). The task is the grant's target: there is no id parameter. The doer is
 * the grant's user. `now` is the moment, from the caller (new Date().toISOString()). One update of
 * the task's done_by and done_at; when it was the new hire's last open task, also one update of
 * their status to active; and one onboarding.complete_task log row, all together or not at all.
 * A refusal writes nothing.
 */
export async function completeTask(grant: Grant, now: string): Promise<CompleteResult> {
  // 1. The task, from the grant. This throws for a wrong grant, before any query.
  const taskId = grantedTaskId(grant, "onboarding.complete_task");

  return saveChange<CompleteResult>(grant, async (tx) => {
    // 2. Lock, then 3. load the task, the new hire and the new hire's tasks, one at a time. No
    // task: read nothing more, and the rule refuses with task_not_found.
    await lockPeople(tx);
    const task = await loadTask(tx, taskId);
    let hire: HireRow | null = null;
    let hireTasks: { id: string; doneBy: string | null }[] = [];
    if (task !== null) {
      hire = await loadHire(tx, task.employeeId);
      hireTasks = await loadHireTasks(tx, task.employeeId);
    }

    // 4. The rule decides. 5. A refusal writes nothing.
    const decision = decideCompleteTask(task, hire, hireTasks, { doerId: grant.user.id, now });
    if (!decision.ok) return { outcome: "refused", result: decision };
    // decideCompleteTask refuses a missing task or new hire, so this never throws; it tells the
    // type checker.
    if (task === null || hire === null) {
      throw new Error("decideCompleteTask accepted a task or a new hire that is not there.");
    }

    // 6. The task, only if it is still open. Then, for the last open task, the new hire, only if
    // still Onboarding. The rows changed are not counted: the lock keeps both from changing
    // between the read and here; the conditions are a backstop (contracts/changes.md §2).
    await tx`
      update onboarding_tasks
      set
        done_by = ${decision.set.doneBy},
        done_at = ${decision.set.doneAt}
      where id = ${task.id} and done_by is null
    `;
    if (decision.becomesActive) {
      await tx`
        update employees
        set
          status = 'active',
          updated_at = now()
        where id = ${hire.id} and status = 'onboarding'
      `;
    }

    // 7. Saved: saveChange writes the log row with the same handle.
    return {
      outcome: "saved",
      result: { ok: true, becameActive: decision.becomesActive },
      log: decision.log,
    };
  });
}
