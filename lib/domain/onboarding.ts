// The onboarding rules: overdue, progress, the order of open tasks, marking a task done, the
// contact-details task done by the contact form, and undoing a mark (contracts/changes.md §1,
// "onboarding.ts"; research.md 4 and 5; spec FR-008, FR-012 to FR-016, FR-021; OB-2, OB-3; 006
// Story 10 checks 15 and 16, OB-3 red line of 5 Dec 2026, which replaces FR-013's "no undo").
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
  | "no_access"
  // Undo and the contact-details task (006 Story 10 checks 15 and 16; OB-3 red line of 5 Dec 2026).
  | "contact_task"
  | "task_not_done"
  | "not_your_mark"
  | "checklist_changed"
  // Reopen and its Undo (006 Story 12 check 14; owner, 5 Dec 2026).
  | "task_open"
  | "reopen_not_allowed"
  | "checklist_finished"
  | "reopen_changed";

/**
 * The template tasks the app treats in a special way, by a stable key. The template has no key
 * column, so the key is the task's owner and its place in the template (sort_order). Each checklist
 * copy keeps both exactly as copied (Principle IV), so a reworded title never changes the key.
 * lib/domain/onboarding.test.ts checks these against the sample data's template.
 */
export type TemplateTaskKey = "leave_policy" | "contact_details";

const TEMPLATE_TASK_KEYS: Record<TemplateTaskKey, { owner: OnboardingOwner; sortOrder: number }> = {
  leave_policy: { owner: "new_hire", sortOrder: 5 },
  contact_details: { owner: "new_hire", sortOrder: 6 },
};

/** The key of a checklist or template task, or null for a task with none. Never reads the title. */
export function templateTaskKey(task: { owner: OnboardingOwner; sortOrder: number }): TemplateTaskKey | null {
  for (const [key, place] of Object.entries(TEMPLATE_TASK_KEYS) as [TemplateTaskKey, (typeof TEMPLATE_TASK_KEYS)[TemplateTaskKey]][]) {
    if (task.owner === place.owner && task.sortOrder === place.sortOrder) return key;
  }
  return null;
}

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
  task: { id: string; employeeId: string; doneBy: string | null; owner: OnboardingOwner; sortOrder: number } | null,
  hire: { id: string; fullName: string; status: EmployeeStatus } | null,
  hireTasks: { id: string; doneBy: string | null }[],
  ctx: { doerId: string; now: string },
):
  | TaskRefusal
  | { ok: true; set: { doneBy: string; doneAt: string }; becomesActive: boolean; log: LogEntry } {
  // 1. Nothing to mark.
  if (task === null || hire === null) return { ok: false, formError: "task_not_found" };
  // 2. Already done: no second mark (FR-014). Taking a mark back is decideUndoTask (006 Story 10
  // check 16), not a mark.
  if (task.doneBy !== null) return { ok: false, formError: "task_already_done" };
  // 2b. The contact-details task has no mark: saving the contact form does it (decideContactTask).
  if (templateTaskKey(task) === "contact_details") return { ok: false, formError: "contact_task" };
  // 3. The new hire has left.
  if (hire.status === "exited") {
    return { ok: false, formError: "hire_exited", details: { fullName: hire.fullName } };
  }
  // 4. Only an Onboarding person's task can be marked.
  if (hire.status !== "onboarding") return { ok: false, formError: "hire_not_onboarding" };

  // 5 and 6. The change and its log entry.
  return { ok: true, ...markDone(task.id, hireTasks, ctx) };
}

/**
 * One task marked done by the doer, now: the change and its log entry. The last open task makes
 * the person Active in the same step (FR-015, FR-016).
 */
function markDone(
  taskId: string,
  hireTasks: { id: string; doneBy: string | null }[],
  ctx: { doerId: string; now: string },
): { set: { doneBy: string; doneAt: string }; becomesActive: boolean; log: LogEntry } {
  const set = { doneBy: ctx.doerId, doneAt: ctx.now };
  const becomesActive = hireTasks.every((t) => t.id === taskId || t.doneBy !== null);

  const before: Record<string, unknown> = { done_by: null, done_at: null };
  const after: Record<string, unknown> = { done_by: set.doneBy, done_at: set.doneAt };
  if (becomesActive) {
    before.employee_status = "onboarding";
    after.employee_status = "active";
  }

  return {
    set,
    becomesActive,
    log: {
      action: "onboarding.complete_task",
      entityType: "onboarding_task",
      entityId: taskId,
      before,
      after,
    },
  };
}

/** Text with something in it other than spaces. */
function isFilled(value: string | null): boolean {
  return value !== null && value.trim() !== "";
}

/**
 * Saving one's own phone and emergency contact completes one's own open contact-details task (006
 * Story 10 check 15; OB-3 red line of 5 Dec 2026). Called inside the contact save, with the contact
 * as it is after the save and every task of the person's checklist. Null, so nothing changes on the
 * checklist, unless: the doer is the person, the person is Onboarding, both fields hold something,
 * and exactly one task has the contact_details key and it is open. The change and its log entry are
 * those of a mark (onboarding.complete_task), so the last open task makes the person Active.
 */
export function decideContactTask(
  person: { id: string; status: EmployeeStatus },
  contact: { phone: string | null; emergencyContact: string | null },
  tasks: { id: string; owner: OnboardingOwner; sortOrder: number; doneBy: string | null }[],
  ctx: { doerId: string; now: string },
): { taskId: string; set: { doneBy: string; doneAt: string }; becomesActive: boolean; log: LogEntry } | null {
  if (ctx.doerId !== person.id) return null;
  if (person.status !== "onboarding") return null;
  if (!isFilled(contact.phone) || !isFilled(contact.emergencyContact)) return null;
  const matches = tasks.filter((task) => templateTaskKey(task) === "contact_details");
  // None, or a damaged checklist with two: change nothing rather than guess.
  if (matches.length !== 1) return null;
  const [task] = matches;
  if (task.doneBy !== null) return null;
  return { taskId: task.id, ...markDone(task.id, tasks, ctx) };
}

/** The newest activity_log row about any task of the new hire's checklist. */
export type LatestChecklistChange = {
  action: string;
  entityId: string;
  actorId: string;
  /** The row's before: read for an Undo of a reopen, which puts that mark back. */
  before?: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

/**
 * Undo a task marked done by mistake (006 Story 10 check 16; OB-3 red line of 5 Dec 2026), in
 * order. Only the person who marked it, and only while that mark is still the latest change to the
 * checklist, so nobody undoes over later work. The task reopens (who and when cleared); a person
 * the mark made Active is Onboarding again. `latest` is the newest log row about any task of this
 * checklist, read under the people lock. The guard checked that the doer may mark this task.
 */
export function decideUndoTask(
  task: {
    id: string;
    employeeId: string;
    owner: OnboardingOwner;
    sortOrder: number;
    doneBy: string | null;
    doneAt: string | null;
  } | null,
  hire: { id: string; fullName: string; status: EmployeeStatus } | null,
  latest: LatestChecklistChange | null,
  ctx: { doerId: string },
): TaskRefusal | { ok: true; returnsToOnboarding: boolean; log: LogEntry } {
  // 1. Nothing to undo.
  if (task === null || hire === null) return { ok: false, formError: "task_not_found" };
  // 2. Not done.
  if (task.doneBy === null) return { ok: false, formError: "task_not_done" };
  // 3. The contact-details task is done by saving the contact form, and has no mark to take back.
  if (templateTaskKey(task) === "contact_details") return { ok: false, formError: "contact_task" };
  // 4. Only the person who marked it.
  if (task.doneBy !== ctx.doerId) return { ok: false, formError: "not_your_mark" };
  // 5. The new hire has left.
  if (hire.status === "exited") {
    return { ok: false, formError: "hire_exited", details: { fullName: hire.fullName } };
  }
  // 6. The mark must still be the latest change to the checklist.
  if (
    latest === null ||
    latest.action !== "onboarding.complete_task" ||
    latest.entityId !== task.id ||
    latest.actorId !== ctx.doerId
  ) {
    return { ok: false, formError: "checklist_changed" };
  }
  // 7. An Active person returns to Onboarding only when this mark made them Active.
  let returnsToOnboarding = false;
  if (hire.status === "active") {
    if (latest.after?.employee_status !== "active") {
      return { ok: false, formError: "hire_not_onboarding", details: { fullName: hire.fullName } };
    }
    returnsToOnboarding = true;
  }

  // 8. The log entry.
  const before: Record<string, unknown> = { done_by: task.doneBy, done_at: task.doneAt };
  const after: Record<string, unknown> = { done_by: null, done_at: null };
  if (returnsToOnboarding) {
    before.employee_status = "active";
    after.employee_status = "onboarding";
  }
  return {
    ok: true,
    returnsToOnboarding,
    log: { action: "onboarding.undo_task", entityType: "onboarding_task", entityId: task.id, before, after },
  };
}

type TaskFacts = {
  id: string;
  employeeId: string;
  owner: OnboardingOwner;
  sortOrder: number;
  doneBy: string | null;
  doneAt: string | null;
};
type HireFacts = { id: string; fullName: string; status: EmployeeStatus };

/**
 * Reopen a done task (006 Story 12 check 14; owner, 5 Dec 2026), in order. The person who marked
 * it, or an HR Admin, at any time until the checklist is finished (the person is still
 * Onboarding). The task's who and when are cleared; the status never changes. The guard checked
 * onboarding.reopen_task.
 */
export function decideReopenTask(
  task: TaskFacts | null,
  hire: HireFacts | null,
  ctx: { doerId: string; doerIsHr: boolean },
): TaskRefusal | { ok: true; log: LogEntry } {
  // 1. Nothing to reopen.
  if (task === null || hire === null) return { ok: false, formError: "task_not_found" };
  // 2. Already open.
  if (task.doneBy === null) return { ok: false, formError: "task_open" };
  // 3. The contact-details task is done by saving the contact form.
  if (templateTaskKey(task) === "contact_details") return { ok: false, formError: "contact_task" };
  // 4. Only the person who marked it, or an HR Admin.
  if (task.doneBy !== ctx.doerId && !ctx.doerIsHr) return { ok: false, formError: "reopen_not_allowed" };
  // 5. The new hire has left.
  if (hire.status === "exited") {
    return { ok: false, formError: "hire_exited", details: { fullName: hire.fullName } };
  }
  // 6. A finished checklist stays finished.
  if (hire.status !== "onboarding") return { ok: false, formError: "checklist_finished" };
  // 7. The log entry.
  return {
    ok: true,
    log: {
      action: "onboarding.reopen_task",
      entityType: "onboarding_task",
      entityId: task.id,
      before: { done_by: task.doneBy, done_at: task.doneAt },
      after: { done_by: null, done_at: null },
    },
  };
}

/**
 * Undo a reopen (006 Story 12 check 14), in order: only the person who reopened it, while that
 * reopen is still the latest change to the checklist. The mark goes back as it was, the same
 * person and moment, from the reopen's log row. `latest` is read under the people lock. A
 * checklist being reopened has another open task, so this never finishes it.
 */
export function decideUndoReopen(
  task: TaskFacts | null,
  hire: HireFacts | null,
  latest: LatestChecklistChange | null,
  ctx: { doerId: string },
): TaskRefusal | { ok: true; set: { doneBy: string; doneAt: string }; log: LogEntry } {
  // 1. Nothing to undo.
  if (task === null || hire === null) return { ok: false, formError: "task_not_found" };
  // 2. Done again already.
  if (task.doneBy !== null) return { ok: false, formError: "task_already_done" };
  // 3. The new hire has left.
  if (hire.status === "exited") {
    return { ok: false, formError: "hire_exited", details: { fullName: hire.fullName } };
  }
  // 4. The reopen must still be the latest change, made by this person, and hold the mark.
  const doneBy = latest?.before?.done_by;
  const doneAt = latest?.before?.done_at;
  if (
    latest === null ||
    latest.action !== "onboarding.reopen_task" ||
    latest.entityId !== task.id ||
    latest.actorId !== ctx.doerId ||
    typeof doneBy !== "string" ||
    typeof doneAt !== "string"
  ) {
    return { ok: false, formError: "reopen_changed" };
  }
  // 5. Only on a checklist in progress.
  if (hire.status !== "onboarding") {
    return { ok: false, formError: "hire_not_onboarding", details: { fullName: hire.fullName } };
  }
  // 6. The log entry.
  return {
    ok: true,
    set: { doneBy, doneAt },
    log: {
      action: "onboarding.undo_reopen",
      entityType: "onboarding_task",
      entityId: task.id,
      before: { done_by: null, done_at: null },
      after: { done_by: doneBy, done_at: doneAt },
    },
  };
}

/**
 * Whether a done task shows "Reopen" to this viewer (006 Story 12 check 14): exactly the cases
 * decideReopenTask accepts, so the screen hides only what the server refuses. The guard's
 * filterReopenable decides who may ask at all.
 */
export function offersReopen(
  task: { owner: OnboardingOwner; sortOrder: number; doneBy: string | null },
  hireStatus: EmployeeStatus,
  viewer: { id: string; isHr: boolean },
): boolean {
  if (task.doneBy === null || hireStatus !== "onboarding") return false;
  if (templateTaskKey(task) === "contact_details") return false;
  return task.doneBy === viewer.id || viewer.isHr;
}
