import "server-only";
import { grantedTaskId, type Grant } from "@/lib/auth/guard";
import {
  decideCompleteTask,
  decideReopenTask,
  decideUndoReopen,
  decideUndoTask,
  type LatestChecklistChange,
  type TaskRefusal,
} from "@/lib/domain/onboarding";
import type { EmployeeStatus, OnboardingOwner } from "@/lib/types";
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

/** What undoTask returns: whether the person is Onboarding again. */
export type UndoResult = { ok: true; backToOnboarding: boolean } | TaskRefusal;

/**
 * 002's people lock (research.md 5). This change can write employees.status, and 002's edit and
 * exit run under the same key, so a completion and an exit of the same person can't cross. Two
 * completions of the last two tasks queue here, and the second reads the first as done. Released
 * when the transaction ends.
 */
async function lockPeople(tx: WriteTx): Promise<void> {
  await tx`select pg_advisory_xact_lock(7002)`;
}

type TaskRow = {
  id: string;
  employeeId: string;
  owner: OnboardingOwner;
  sortOrder: number;
  doneBy: string | null;
  doneAt: string | null;
};

/**
 * One checklist task by its id, or null when there is none or it is a template row. The owner and
 * the place give its template key (lib/domain/onboarding.ts templateTaskKey). done_at is ISO text.
 */
async function loadTask(tx: WriteTx, taskId: string): Promise<TaskRow | null> {
  const rows = await tx<(Omit<TaskRow, "doneAt"> & { doneAt: Date | string | null })[]>`
    select
      id,
      employee_id as "employeeId",
      owner,
      sort_order as "sortOrder",
      done_by as "doneBy",
      done_at as "doneAt"
    from onboarding_tasks
    where id = ${taskId} and employee_id is not null
  `;
  const row = rows[0];
  if (!row) return null;
  return { ...row, doneAt: row.doneAt instanceof Date ? row.doneAt.toISOString() : row.doneAt };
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

/** The newest log row about any task of this person's checklist, or null when there is none. */
async function loadLatestChange(tx: WriteTx, employeeId: string): Promise<LatestChecklistChange | null> {
  const rows = await tx<LatestChecklistChange[]>`
    select
      action,
      entity_id as "entityId",
      actor_id as "actorId",
      before,
      after
    from activity_log
    where entity_type = 'onboarding_task'
      and entity_id in (select id::text from onboarding_tasks where employee_id = ${employeeId})
    order by id desc
    limit 1
  `;
  return rows[0] ?? null;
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

/**
 * The signed-in person takes back their own mark on one task, straight after (006 Story 10 check
 * 16; OB-3 red line of 5 Dec 2026). The task is the grant's target; the grant is the
 * onboarding.complete_task one, so only someone who may mark the task may ask, and decideUndoTask
 * lets only the one who marked it, while the mark is the latest change to the checklist. Under the
 * people lock: one update that clears who and when, only while it is still this person's mark;
 * for a mark that made the person Active, one update back to Onboarding, only while still Active;
 * and one onboarding.undo_task log row, all together or not at all. A refusal writes nothing.
 */
export async function undoTask(grant: Grant): Promise<UndoResult> {
  const taskId = grantedTaskId(grant, "onboarding.complete_task");

  return saveChange<UndoResult>(grant, async (tx) => {
    await lockPeople(tx);
    const task = await loadTask(tx, taskId);
    let hire: HireRow | null = null;
    let latest: LatestChecklistChange | null = null;
    if (task !== null) {
      hire = await loadHire(tx, task.employeeId);
      latest = await loadLatestChange(tx, task.employeeId);
    }

    const decision = decideUndoTask(task, hire, latest, { doerId: grant.user.id });
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (task === null || hire === null) {
      throw new Error("decideUndoTask accepted a task or a new hire that is not there.");
    }

    await tx`
      update onboarding_tasks
      set
        done_by = null,
        done_at = null
      where id = ${task.id} and done_by = ${grant.user.id}
    `;
    if (decision.returnsToOnboarding) {
      await tx`
        update employees
        set
          status = 'onboarding',
          updated_at = now()
        where id = ${hire.id} and status = 'active'
      `;
    }

    return {
      outcome: "saved",
      result: { ok: true, backToOnboarding: decision.returnsToOnboarding },
      log: decision.log,
    };
  });
}

/** What reopenTask and undoReopen return. */
export type ReopenResult = { ok: true } | TaskRefusal;

/**
 * Reopen a done task (006 Story 12 check 17; owner, 5 Dec 2026). The grant is an
 * onboarding.reopen_task one; decideReopenTask lets the person who marked it, or an HR Admin, while
 * the checklist is in progress. Under the people lock: one update of the task's done_by and
 * done_at (only while it is still that mark) and one onboarding.reopen_task log row, together or
 * not at all. A refusal writes nothing.
 */
export async function reopenTask(grant: Grant): Promise<ReopenResult> {
  const taskId = grantedTaskId(grant, "onboarding.reopen_task");

  return saveChange<ReopenResult>(grant, async (tx) => {
    await lockPeople(tx);
    const task = await loadTask(tx, taskId);
    const hire = task === null ? null : await loadHire(tx, task.employeeId);

    const decision = decideReopenTask(task, hire, { doerId: grant.user.id, doerIsHr: grant.user.role === "hr_admin" });
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (task === null || task.doneBy === null) throw new Error("decideReopenTask accepted a task that is not done.");

    await tx`
      update onboarding_tasks
      set
        done_by = null,
        done_at = null
      where id = ${task.id} and done_by = ${task.doneBy}
    `;
    return { outcome: "saved", result: { ok: true }, log: decision.log };
  });
}

/**
 * Undo a reopen, from its notice (006 Story 12 check 17). The grant is an onboarding.reopen_task
 * one; decideUndoReopen lets only the person who reopened it, while that reopen is the latest
 * change to the checklist. Under the people lock: the mark goes back as it was (from the reopen's
 * log row), with one onboarding.undo_reopen log row, together or not at all.
 */
export async function undoReopen(grant: Grant): Promise<ReopenResult> {
  const taskId = grantedTaskId(grant, "onboarding.reopen_task");

  return saveChange<ReopenResult>(grant, async (tx) => {
    await lockPeople(tx);
    const task = await loadTask(tx, taskId);
    let hire: HireRow | null = null;
    let latest: LatestChecklistChange | null = null;
    if (task !== null) {
      hire = await loadHire(tx, task.employeeId);
      latest = await loadLatestChange(tx, task.employeeId);
    }

    const decision = decideUndoReopen(task, hire, latest, { doerId: grant.user.id });
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (task === null) throw new Error("decideUndoReopen accepted a task that is not there.");

    await tx`
      update onboarding_tasks
      set
        done_by = ${decision.set.doneBy},
        done_at = ${decision.set.doneAt}
      where id = ${task.id} and done_by is null
    `;
    return { outcome: "saved", result: { ok: true }, log: decision.log };
  });
}
