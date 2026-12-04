import { describe, expect, it } from "vitest";
import {
  decideCompleteTask,
  isOverdue,
  progress,
  sortOpenTasks,
  type ChecklistRow,
  type TaskRefusal,
} from "@/lib/domain/onboarding";
import type { EmployeeStatus } from "@/lib/types";

// The onboarding rules (contracts/changes.md §1, "onboarding.ts"; spec FR-008; OB-2).
// - A task is done when doneBy is set, open otherwise.
// - isOverdue: open and dueDate < today (text compare). Due today is not overdue.
// - progress: total, done, percent (null for no tasks; 100 only when all done; otherwise
//   min(99, round(done / total * 100))), overdue count, and nextTask (earliest open due date, then
//   lowest sortOrder). It does not change the list.
// - sortOpenTasks: a new list by dueDate, then sortOrder, then hireName.

const TODAY = "2026-12-04";
const DOER = "00000000-0000-4000-8000-00000000d0e1";
const DONE_AT = "2026-12-02T09:30:00.000Z";

function task(
  sortOrder: number,
  dueDate: string,
  doneBy: string | null = null,
  owner: ChecklistRow["owner"] = "hr",
): ChecklistRow {
  return {
    id: `00000000-0000-4000-8000-${String(sortOrder).padStart(12, "0")}`,
    title: `Task ${sortOrder}`,
    owner,
    sortOrder,
    dueDate,
    doneBy,
    doneAt: doneBy === null ? null : DONE_AT,
  };
}

/** A hand-made checklist of 8 open tasks, in checklist order. Two are due before today. */
function checklist(): ChecklistRow[] {
  return [
    task(1, "2026-11-30", null, "hr"), // overdue
    task(2, "2026-12-01", null, "it"), // overdue
    task(3, "2026-12-04", null, "it"), // due today
    task(4, "2026-12-05", null, "manager"),
    task(5, "2026-12-07", null, "new_hire"),
    task(6, "2026-12-08", null, "manager"),
    task(7, "2026-12-10", null, "hr"),
    task(8, "2026-12-31", null, "manager"),
  ];
}

/** The 8-task checklist with the first `n` tasks done. */
function withDone(n: number): ChecklistRow[] {
  return checklist().map((t, i) =>
    i < n ? { ...t, doneBy: DOER, doneAt: DONE_AT } : t,
  );
}

describe("isOverdue", () => {
  it("is true for an open task due the day before today", () => {
    expect(isOverdue({ dueDate: "2026-12-03", doneBy: null }, TODAY)).toBe(true);
  });

  it("is false for an open task due today", () => {
    expect(isOverdue({ dueDate: "2026-12-04", doneBy: null }, TODAY)).toBe(false);
  });

  it("is false for an open task due the day after today", () => {
    expect(isOverdue({ dueDate: "2026-12-05", doneBy: null }, TODAY)).toBe(false);
  });

  it("is false for a done task with a past due date", () => {
    expect(isOverdue({ dueDate: "2026-11-01", doneBy: DOER }, TODAY)).toBe(false);
  });
});

describe("progress: percent", () => {
  it.each([
    [0, 0],
    [1, 13],
    [4, 50],
    [5, 63],
    [7, 88],
    [8, 100],
  ])("%i of 8 done gives %i", (done, percent) => {
    const result = progress(withDone(done), TODAY);
    expect(result.total).toBe(8);
    expect(result.done).toBe(done);
    expect(result.percent).toBe(percent);
  });

  it("199 of 200 done gives 99, not 100", () => {
    const tasks = Array.from({ length: 200 }, (_, i) =>
      task(i + 1, "2026-12-31", i < 199 ? DOER : null),
    );
    const result = progress(tasks, TODAY);
    expect(result.total).toBe(200);
    expect(result.done).toBe(199);
    expect(result.percent).toBe(99);
  });

  it("no tasks gives no percent, total 0 and no next task", () => {
    expect(progress([], TODAY)).toEqual({
      total: 0,
      done: 0,
      percent: null,
      overdue: 0,
      nextTask: null,
    });
  });
});

describe("progress: overdue", () => {
  it("counts two open tasks due before today and not the one due today", () => {
    // Tasks 1 and 2 are due before today; task 3 is due today.
    expect(progress(checklist(), TODAY).overdue).toBe(2);
  });

  it("does not count a done task with a past due date", () => {
    // Task 1 (due 30 November) is done; task 2 (due 1 December) is still open.
    expect(progress(withDone(1), TODAY).overdue).toBe(1);
  });
});

describe("progress: next task", () => {
  it("is the open task with the earliest due date", () => {
    const tasks = [
      task(1, "2026-12-10"),
      task(2, "2026-12-06"),
      task(3, "2026-12-08"),
    ];
    expect(progress(tasks, TODAY).nextTask).toEqual(tasks[1]);
  });

  it("skips done tasks with an earlier due date", () => {
    const tasks = [
      task(1, "2026-12-05", DOER),
      task(2, "2026-12-09"),
      task(3, "2026-12-07"),
    ];
    expect(progress(tasks, TODAY).nextTask).toEqual(tasks[2]);
  });

  it("takes the lower sortOrder when two open tasks share the earliest due date", () => {
    const tasks = [
      task(5, "2026-12-07"),
      task(2, "2026-12-07"),
      task(9, "2026-12-08"),
    ];
    expect(progress(tasks, TODAY).nextTask).toEqual(tasks[1]);
  });

  it("is an overdue open task when it is the earliest", () => {
    const result = progress(checklist(), TODAY);
    expect(result.nextTask).toEqual(checklist()[0]);
    expect(isOverdue(result.nextTask!, TODAY)).toBe(true);
  });

  it("is null when every task is done", () => {
    expect(progress(withDone(8), TODAY).nextTask).toBeNull();
  });

  it("does not change the list it was given", () => {
    // Out of order, so a sort in place would show.
    const tasks = [
      task(3, "2026-12-09"),
      task(1, "2026-12-07", DOER),
      task(2, "2026-12-05"),
    ];
    const copy = structuredClone(tasks);
    progress(tasks, TODAY);
    expect(tasks).toEqual(copy);
  });

  it("works on a frozen list", () => {
    const tasks = Object.freeze(checklist().reverse()) as ChecklistRow[];
    expect(progress(tasks, TODAY).nextTask?.sortOrder).toBe(1);
  });
});

describe("sortOpenTasks", () => {
  type Row = { name: string; dueDate: string; sortOrder: number; hireName: string };
  const row = (name: string, dueDate: string, sortOrder: number, hireName: string): Row => ({
    name,
    dueDate,
    sortOrder,
    hireName,
  });

  it("orders by due date first", () => {
    const rows = [
      row("c", "2026-12-10", 1, "Anu"),
      row("a", "2026-12-01", 3, "Zoya"),
      row("b", "2026-12-05", 2, "Kabir"),
    ];
    expect(sortOpenTasks(rows).map((r) => r.name)).toEqual(["a", "b", "c"]);
  });

  it("then by sortOrder when the due dates are the same", () => {
    const rows = [
      row("b", "2026-12-05", 4, "Anu"),
      row("a", "2026-12-05", 2, "Zoya"),
      row("c", "2026-12-05", 7, "Anu"),
    ];
    expect(sortOpenTasks(rows).map((r) => r.name)).toEqual(["a", "b", "c"]);
  });

  it("then by hireName when the due date and sortOrder are the same", () => {
    const rows = [
      row("c", "2026-12-05", 2, "Zoya Khan"),
      row("a", "2026-12-05", 2, "Anu Rao"),
      row("b", "2026-12-05", 2, "Kabir Das"),
    ];
    expect(sortOpenTasks(rows).map((r) => r.name)).toEqual(["a", "b", "c"]);
  });

  it("returns a new list and does not change the one it was given", () => {
    const rows = [
      row("c", "2026-12-10", 1, "Anu"),
      row("a", "2026-12-01", 3, "Zoya"),
      row("b", "2026-12-05", 2, "Kabir"),
    ];
    const copy = structuredClone(rows);
    const sorted = sortOpenTasks(rows);
    expect(sorted).not.toBe(rows);
    expect(rows).toEqual(copy);
  });

  it("works on a frozen list and keeps the extra fields", () => {
    const rows = Object.freeze([
      row("b", "2026-12-05", 2, "Kabir"),
      row("a", "2026-12-01", 3, "Zoya"),
    ]) as Row[];
    expect(sortOpenTasks(rows)).toEqual([rows[1], rows[0]]);
  });
});

// decideCompleteTask(task, hire, hireTasks, ctx), in order (contracts/changes.md §1; spec FR-012
// to FR-016; OB-3):
// 1. task or hire null → task_not_found. 2. task done → task_already_done. 3. hire Exited →
// hire_exited with details.fullName. 4. hire not Onboarding → hire_not_onboarding. 5. ok: set =
// { doneBy: ctx.doerId, doneAt: ctx.now }; becomesActive when every other item of hireTasks is
// done. 6. the log entry, with employee_status onboarding → active only when becomesActive.
describe("decideCompleteTask", () => {
  const HIRE_ID = "00000000-0000-4000-8000-0000000000a1";
  const DOER_ID = "00000000-0000-4000-8000-0000000000b2";
  const NOW = "2026-12-04T09:30:00.000Z";
  const CTX = { doerId: DOER_ID, now: NOW };
  const T1 = "00000000-0000-4000-8000-0000000000c1";
  const T2 = "00000000-0000-4000-8000-0000000000c2";
  const T3 = "00000000-0000-4000-8000-0000000000c3";

  const openTask = (id = T1) => ({ id, employeeId: HIRE_ID, doneBy: null });
  const doneTask = (id = T1) => ({ id, employeeId: HIRE_ID, doneBy: "someone-else" });
  const hire = (status: EmployeeStatus = "onboarding") => ({
    id: HIRE_ID,
    fullName: "Kabir Das",
    status,
  });
  const open = (id: string) => ({ id, doneBy: null });
  const done = (id: string) => ({ id, doneBy: "someone-else" });

  function refusal(
    formError: TaskRefusal["formError"],
    details?: TaskRefusal["details"],
  ): TaskRefusal {
    return details === undefined ? { ok: false, formError } : { ok: false, formError, details };
  }

  it("refuses a missing task as task_not_found", () => {
    expect(decideCompleteTask(null, hire(), [], CTX)).toEqual(refusal("task_not_found"));
  });

  it("refuses a missing new hire as task_not_found", () => {
    expect(decideCompleteTask(openTask(), null, [open(T1)], CTX)).toEqual(
      refusal("task_not_found"),
    );
  });

  it("refuses a done task as task_already_done", () => {
    expect(decideCompleteTask(doneTask(), hire(), [done(T1), open(T2)], CTX)).toEqual(
      refusal("task_already_done"),
    );
  });

  it("refuses a done task of an Exited new hire as task_already_done (step 2 comes first)", () => {
    expect(decideCompleteTask(doneTask(), hire("exited"), [done(T1), open(T2)], CTX)).toEqual(
      refusal("task_already_done"),
    );
  });

  it("refuses an open task of an Exited new hire as hire_exited, with the full name", () => {
    expect(decideCompleteTask(openTask(), hire("exited"), [open(T1), open(T2)], CTX)).toEqual(
      refusal("hire_exited", { fullName: "Kabir Das" }),
    );
  });

  it("refuses an open task of an Active person as hire_not_onboarding", () => {
    expect(decideCompleteTask(openTask(), hire("active"), [open(T1)], CTX)).toEqual(
      refusal("hire_not_onboarding"),
    );
  });

  it("allows an open task with two other tasks still open: not Active, no employee_status", () => {
    const result = decideCompleteTask(openTask(T1), hire(), [open(T1), open(T2), open(T3)], CTX);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.becomesActive).toBe(false);
    expect(result.log.action).toBe("onboarding.complete_task");
    expect(result.log.entityType).toBe("onboarding_task");
    expect(result.log.entityId).toBe(T1);
    expect(result.log.before).toEqual({ done_by: null, done_at: null });
    expect(result.log.after).toEqual({ done_by: DOER_ID, done_at: NOW });
    expect(result.log.before).not.toHaveProperty("employee_status");
    expect(result.log.after).not.toHaveProperty("employee_status");
  });

  it("the one before the last (one other task still open): not Active", () => {
    const result = decideCompleteTask(openTask(T2), hire(), [done(T1), open(T2), open(T3)], CTX);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.becomesActive).toBe(false);
    expect(result.log.before).toEqual({ done_by: null, done_at: null });
    expect(result.log.after).toEqual({ done_by: DOER_ID, done_at: NOW });
  });

  it("the last open task: Active, and the log holds employee_status onboarding → active", () => {
    const result = decideCompleteTask(openTask(T3), hire(), [done(T1), done(T2), open(T3)], CTX);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.becomesActive).toBe(true);
    expect(result.set).toEqual({ doneBy: DOER_ID, doneAt: NOW });
    expect(result.log.action).toBe("onboarding.complete_task");
    expect(result.log.entityType).toBe("onboarding_task");
    expect(result.log.entityId).toBe(T3);
    expect(result.log.before).toEqual({
      done_by: null,
      done_at: null,
      employee_status: "onboarding",
    });
    expect(result.log.after).toEqual({
      done_by: DOER_ID,
      done_at: NOW,
      employee_status: "active",
    });
  });

  it("a checklist of one task: Active", () => {
    const result = decideCompleteTask(openTask(T1), hire(), [open(T1)], CTX);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.becomesActive).toBe(true);
    expect(result.log.after).toEqual({
      done_by: DOER_ID,
      done_at: NOW,
      employee_status: "active",
    });
  });

  it("set holds the doer and the moment from ctx, whoever the doer is", () => {
    const ctx = { doerId: HIRE_ID, now: "2026-12-05T03:15:00.000Z" };
    const result = decideCompleteTask(openTask(T1), hire(), [open(T1), open(T2)], ctx);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.set).toEqual({ doneBy: HIRE_ID, doneAt: "2026-12-05T03:15:00.000Z" });
    expect(result.log.after).toEqual({ done_by: HIRE_ID, done_at: "2026-12-05T03:15:00.000Z" });
  });

  it("two completions in a row: the second-to-last is not Active; the last, seeing it done, is", () => {
    // The first save: tasks 2 and 3 are open, task 2 is marked, with the list as it is.
    const first = decideCompleteTask(openTask(T2), hire(), [done(T1), open(T2), open(T3)], CTX);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.becomesActive).toBe(false);
    expect(first.log.after).not.toHaveProperty("employee_status");

    // The second save reads the list after the first one: task 2 is now done.
    const second = decideCompleteTask(
      openTask(T3),
      hire(),
      [done(T1), { id: T2, doneBy: first.set.doneBy }, open(T3)],
      CTX,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.becomesActive).toBe(true);
    expect(second.log.before).toEqual({
      done_by: null,
      done_at: null,
      employee_status: "onboarding",
    });
    expect(second.log.after).toEqual({
      done_by: DOER_ID,
      done_at: NOW,
      employee_status: "active",
    });
  });
});
