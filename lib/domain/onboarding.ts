// The onboarding rules: overdue, progress, the order of open tasks, and marking a task done
// (contracts/changes.md §1, "onboarding.ts"; research.md 4 and 5; spec FR-008, FR-012 to FR-016,
// FR-021; OB-2, OB-3).
// Pure: no database, clock or network. `today`, `now` and the doer are passed in by the caller.
// Dates are `YYYY-MM-DD` text and are compared as text. No function here changes what it is given.

import type { LogEntry } from "@/lib/domain/change-log";
import { addDays } from "@/lib/domain/dates";
import type { EmployeeStatus, OnboardingOwner } from "@/lib/types";

/** Every message key a task change can return; the words are in contracts/routes.md "Messages". */
/** How far back a join date may be before Add employee asks new hire or already working here. */
export const NEW_HIRE_WINDOW_DAYS = 30;

/**
 * Whether Add employee asks HR to choose new hire (checklist) or already working here (Active, no
 * checklist): the join date is more than 30 days before `today` (006 Story 10 check 8; OB-1 red
 * line of 5 Dec 2026). Both dates are real calendar dates, YYYY-MM-DD.
 */
export function asksNewHireOrWorking(joinDate: string, today: string): boolean {
  return joinDate < addDays(today, -NEW_HIRE_WINDOW_DAYS);
}

export type OnboardingMessageKey =
  | "task_not_found"
  | "task_already_done"
  | "hire_exited"
  | "hire_not_onboarding"
  | "no_access";

/** One task of a new hire's checklist. Done when `doneBy` is set, open otherwise. */
export type ChecklistRow = {
  id: string;
  title: string;
  owner: OnboardingOwner;
  sortOrder: number;
  dueDate: string;
  doneBy: string | null;
  doneAt: string | null;
};

export type Progress = {
  total: number;
  done: number;
  /** Null when there are no tasks. 100 only when every task is done. */
  percent: number | null;
  overdue: number;
  /** The open task with the earliest due date, then the lowest sortOrder. Null when none is open. */
  nextTask: ChecklistRow | null;
};

/** Compares two texts by code point: dates as `YYYY-MM-DD` text, and names. */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Earliest due date first, then the lowest sortOrder. */
function byDueThenOrder(
  a: { dueDate: string; sortOrder: number },
  b: { dueDate: string; sortOrder: number },
): number {
  return compareText(a.dueDate, b.dueDate) || a.sortOrder - b.sortOrder;
}

/** Open and due before today. A task due today is not overdue; a done task never is. */
export function isOverdue(task: { dueDate: string; doneBy: string | null }, today: string): boolean {
  return task.doneBy === null && task.dueDate < today;
}

/** % complete, overdue count and next task of one checklist (FR-008). */
export function progress(tasks: ChecklistRow[], today: string): Progress {
  const total = tasks.length;
  let done = 0;
  let overdue = 0;
  let nextTask: ChecklistRow | null = null;

  for (const task of tasks) {
    if (task.doneBy !== null) {
      done += 1;
      continue;
    }
    if (isOverdue(task, today)) overdue += 1;
    if (nextTask === null || byDueThenOrder(task, nextTask) < 0) nextTask = task;
  }

  let percent: number | null;
  if (total === 0) percent = null;
  else if (done === total) percent = 100;
  else percent = Math.min(99, Math.round((done / total) * 100));

  return { total, done, percent, overdue, nextTask };
}

/** Who acts first on a stalled checklist, in this order. */
const WAITING_ORDER: readonly OnboardingOwner[] = ["new_hire", "manager", "hr", "it"];

/**
 * The owners of the overdue tasks, each once, new hire first, then manager, HR and IT (006 Story
 * 10 check 10; OB-2): who must act on a stalled checklist. Empty when nothing is overdue.
 */
export function waitingOn(tasks: ChecklistRow[], today: string): OnboardingOwner[] {
  const late = new Set(tasks.filter((task) => isOverdue(task, today)).map((task) => task.owner));
  return WAITING_ORDER.filter((owner) => late.has(owner));
}

/** A new list of open tasks ordered by due date, then sortOrder, then the new hire's name. */
export function sortOpenTasks<T extends { dueDate: string; sortOrder: number; hireName: string }>(
  rows: T[],
): T[] {
  return [...rows].sort((a, b) => byDueThenOrder(a, b) || compareText(a.hireName, b.hireName));
}

/** A refused task change. `details.fullName` is set for `hire_exited` (routes.md "Messages"). */
export type TaskRefusal = {
  ok: false;
  formError: OnboardingMessageKey;
  details?: { fullName?: string };
};

/**
 * Mark one task done, in the six steps of contracts/changes.md §1, in order. `hireTasks` is every
 * task of the new hire, as loaded under the people lock; it may include this task. It does not
 * check who the doer is: the guard did (contracts/permissions.md).
 */
export function decideCompleteTask(
  task: { id: string; employeeId: string; doneBy: string | null } | null,
  hire: { id: string; fullName: string; status: EmployeeStatus } | null,
  hireTasks: { id: string; doneBy: string | null }[],
  ctx: { doerId: string; now: string },
):
  | TaskRefusal
  | { ok: true; set: { doneBy: string; doneAt: string }; becomesActive: boolean; log: LogEntry } {
  // 1. Nothing to mark.
  if (task === null || hire === null) return { ok: false, formError: "task_not_found" };
  // 2. Already done: no undo, no second mark (FR-013, FR-014).
  if (task.doneBy !== null) return { ok: false, formError: "task_already_done" };
  // 3. The new hire has left.
  if (hire.status === "exited") {
    return { ok: false, formError: "hire_exited", details: { fullName: hire.fullName } };
  }
  // 4. Only an Onboarding person's task can be marked.
  if (hire.status !== "onboarding") return { ok: false, formError: "hire_not_onboarding" };

  // 5. The change. The last open task makes the person Active in the same step (FR-015, FR-016).
  const set = { doneBy: ctx.doerId, doneAt: ctx.now };
  const becomesActive = hireTasks.every((t) => t.id === task.id || t.doneBy !== null);

  // 6. The log entry.
  const before: Record<string, unknown> = { done_by: null, done_at: null };
  const after: Record<string, unknown> = { done_by: set.doneBy, done_at: set.doneAt };
  if (becomesActive) {
    before.employee_status = "onboarding";
    after.employee_status = "active";
  }

  return {
    ok: true,
    set,
    becomesActive,
    log: {
      action: "onboarding.complete_task",
      entityType: "onboarding_task",
      entityId: task.id,
      before,
      after,
    },
  };
}
