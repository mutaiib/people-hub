import { describe, expect, it } from "vitest";
import {
  asksNewHireOrWorking,
  decideCompleteTask,
  decideContactTask,
  decideReopenTask,
  offersReopen,
  decideUndoReopen,
  decideUndoTask,
  isOverdue,
  progress,
  sortOpenTasks,
  templateTaskKey,
  waitingOn,
  type ChecklistRow,
  type TaskRefusal,
} from "@/lib/domain/onboarding";
import { generateCompany } from "@/lib/seed/generate";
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

  const openTask = (id = T1) => ({ id, employeeId: HIRE_ID, doneBy: null, owner: "hr" as const, sortOrder: 1 });
  const doneTask = (id = T1) => ({ id, employeeId: HIRE_ID, doneBy: "someone-else", owner: "hr" as const, sortOrder: 1 });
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

// 006 Story 10 check 8 (OB-1 red line of 5 Dec 2026): when the join date is more than 30 days ago,
// HR chooses new hire (checklist) or already working here (Active, no checklist).
describe("asksNewHireOrWorking", () => {
  const TODAY = "2026-12-05";

  it.each([
    ["31 days ago", "2026-11-04", true],
    ["years ago", "2019-03-01", true],
    ["exactly 30 days ago", "2026-11-05", false],
    ["yesterday", "2026-12-04", false],
    ["today", "2026-12-05", false],
    ["in the future", "2027-01-10", false],
  ])("a join date %s → %s", (_what, joinDate, expected) => {
    expect(asksNewHireOrWorking(joinDate, TODAY)).toBe(expected);
  });

  it("counts across a year end", () => {
    expect(asksNewHireOrWorking("2026-12-01", "2027-01-01")).toBe(true);
    expect(asksNewHireOrWorking("2026-12-02", "2027-01-01")).toBe(false);
  });
});

// 006 Story 10 check 10 (OB-2): a stalled checklist says who must act. The owners of the overdue
// tasks, each once, in a fixed order: the new hire, the manager, HR, IT.
describe("waitingOn", () => {
  it("names the owners of the overdue tasks only", () => {
    // Tasks 1 (HR) and 2 (IT) are overdue; the rest are due today or later.
    expect(waitingOn(checklist(), TODAY)).toEqual(["hr", "it"]);
  });

  it("names each owner once, new hire first, then manager, HR and IT", () => {
    const tasks = [
      task(1, "2026-11-01", null, "it"),
      task(2, "2026-11-02", null, "hr"),
      task(3, "2026-11-03", null, "manager"),
      task(4, "2026-11-04", null, "new_hire"),
      task(5, "2026-11-05", null, "new_hire"),
    ];
    expect(waitingOn(tasks, TODAY)).toEqual(["new_hire", "manager", "hr", "it"]);
  });

  it("names nobody when nothing is overdue, or an overdue task is done", () => {
    expect(waitingOn(withDone(2), TODAY)).toEqual([]);
    expect(waitingOn([], TODAY)).toEqual([]);
  });
});

// 006 Story 10 checks 15 and 16 (OB-3 red line of 5 Dec 2026). The template has no key column, so
// a task's key is its owner and its place in the template (sort_order), which every checklist copy
// keeps as it was copied (Principle IV). The title is never read.
describe("templateTaskKey", () => {
  it("the new hire's task in place 6 is the contact-details task; in place 5, the leave policy", () => {
    expect(templateTaskKey({ owner: "new_hire", sortOrder: 6 })).toBe("contact_details");
    expect(templateTaskKey({ owner: "new_hire", sortOrder: 5 })).toBe("leave_policy");
  });

  it.each([
    ["another owner in place 6", { owner: "manager" as const, sortOrder: 6 }],
    ["HR in place 5", { owner: "hr" as const, sortOrder: 5 }],
    ["the new hire in place 7", { owner: "new_hire" as const, sortOrder: 7 }],
  ])("%s has no key", (_what, task) => {
    expect(templateTaskKey(task)).toBeNull();
  });

  it("matches the template the sample data loads, so the key and the template can't drift apart", () => {
    const company = generateCompany({ size: 150, today: "2026-12-05" });
    const template = company.onboarding_tasks.filter((row) => row.employee_id === null);
    const keyed = template.map((row) => [templateTaskKey({ owner: row.owner, sortOrder: row.sort_order }), row.title]);
    expect(keyed.filter(([key]) => key === "contact_details")).toEqual([
      ["contact_details", "Add your phone number and emergency contact"],
    ]);
    expect(keyed.filter(([key]) => key === "leave_policy")).toEqual([["leave_policy", "Read the leave policy"]]);
  });
});

describe("decideCompleteTask: the contact-details task", () => {
  const HIRE_ID = "00000000-0000-4000-8000-0000000000a1";
  const CTX = { doerId: HIRE_ID, now: "2026-12-04T09:30:00.000Z" };

  it("refuses Mark as done on the contact-details task: saving the contact form does it", () => {
    const contactTask = { id: "t6", employeeId: HIRE_ID, doneBy: null, owner: "new_hire" as const, sortOrder: 6 };
    expect(
      decideCompleteTask(contactTask, { id: HIRE_ID, fullName: "Kabir Das", status: "onboarding" }, [{ id: "t6", doneBy: null }], CTX),
    ).toEqual({ ok: false, formError: "contact_task" });
  });

  it("still lets the new hire mark their leave-policy task done", () => {
    const policyTask = { id: "t5", employeeId: HIRE_ID, doneBy: null, owner: "new_hire" as const, sortOrder: 5 };
    const result = decideCompleteTask(
      policyTask,
      { id: HIRE_ID, fullName: "Kabir Das", status: "onboarding" },
      [{ id: "t5", doneBy: null }, { id: "t6", doneBy: null }],
      CTX,
    );
    expect(result.ok).toBe(true);
  });
});

// 006 Story 10 check 15: saving one's own phone and emergency contact completes one's own open
// contact-details task, in the same save. Nothing for anyone else, a blank field or a done task.
describe("decideContactTask", () => {
  const HIRE_ID = "00000000-0000-4000-8000-0000000000a1";
  const OTHER_ID = "00000000-0000-4000-8000-0000000000b2";
  const NOW = "2026-12-04T09:30:00.000Z";
  const CTX = { doerId: HIRE_ID, now: NOW };
  const FILLED = { phone: "+91 90000 11111", emergencyContact: "Anita Das, +91 90000 22222" };
  const hire = (status: EmployeeStatus = "onboarding") => ({ id: HIRE_ID, status });

  /** The 8-task checklist, as the template copies it: owner and place, all open unless done. */
  function tasks(doneIds: string[] = []) {
    const owners = ["hr", "it", "it", "manager", "new_hire", "new_hire", "manager", "hr"] as const;
    return owners.map((owner, i) => ({
      id: `t${i + 1}`,
      owner,
      sortOrder: i + 1,
      doneBy: doneIds.includes(`t${i + 1}`) ? OTHER_ID : null,
    }));
  }

  it("both fields filled, task open: the contact task is done by the hire, now, with its log entry", () => {
    const result = decideContactTask(hire(), FILLED, tasks(), CTX);
    expect(result).toEqual({
      taskId: "t6",
      set: { doneBy: HIRE_ID, doneAt: NOW },
      becomesActive: false,
      log: {
        action: "onboarding.complete_task",
        entityType: "onboarding_task",
        entityId: "t6",
        before: { done_by: null, done_at: null },
        after: { done_by: HIRE_ID, done_at: NOW },
      },
    });
  });

  it("the last open task: the person becomes Active, and the log says so", () => {
    const result = decideContactTask(hire(), FILLED, tasks(["t1", "t2", "t3", "t4", "t5", "t7", "t8"]), CTX);
    expect(result?.becomesActive).toBe(true);
    expect(result?.log.before).toEqual({ done_by: null, done_at: null, employee_status: "onboarding" });
    expect(result?.log.after).toEqual({ done_by: HIRE_ID, done_at: NOW, employee_status: "active" });
  });

  it.each([
    ["no phone", { ...FILLED, phone: null }],
    ["a blank phone", { ...FILLED, phone: "  " }],
    ["no emergency contact", { ...FILLED, emergencyContact: null }],
    ["a blank emergency contact", { ...FILLED, emergencyContact: "" }],
  ])("%s: nothing", (_what, contact) => {
    expect(decideContactTask(hire(), contact, tasks(), CTX)).toBeNull();
  });

  it("someone else saving (never the case today: only one's own contact is editable): nothing", () => {
    expect(decideContactTask(hire(), FILLED, tasks(), { doerId: OTHER_ID, now: NOW })).toBeNull();
  });

  it.each([["active" as const], ["exited" as const]])("a person who is %s: nothing", (status) => {
    expect(decideContactTask(hire(status), FILLED, tasks(), CTX)).toBeNull();
  });

  it("the contact task already done: nothing", () => {
    expect(decideContactTask(hire(), FILLED, tasks(["t6"]), CTX)).toBeNull();
  });

  it("no contact task on the checklist, or no checklist: nothing", () => {
    expect(decideContactTask(hire(), FILLED, tasks().filter((t) => t.id !== "t6"), CTX)).toBeNull();
    expect(decideContactTask(hire(), FILLED, [], CTX)).toBeNull();
  });

  it("two tasks with the contact key (a damaged checklist): nothing, rather than a guess", () => {
    const twice = [...tasks(), { id: "t9", owner: "new_hire" as const, sortOrder: 6, doneBy: null }];
    expect(decideContactTask(hire(), FILLED, twice, CTX)).toBeNull();
  });

  it("reads the owner and place, not the title", () => {
    // A task titled like the contact task but in another place is not it.
    const renamed = tasks().map((t) => ({ ...t, title: t.id === "t1" ? "Add your phone number and emergency contact" : "x" }));
    expect(decideContactTask(hire(), FILLED, renamed, CTX)?.taskId).toBe("t6");
  });
});

// 006 Story 10 check 16 (OB-3 red line of 5 Dec 2026): a task marked done by mistake can be undone
// straight after, by the person who marked it, while that mark is still the latest change to the
// checklist. The task reopens; a person it made Active is Onboarding again.
describe("decideUndoTask", () => {
  const HIRE_ID = "00000000-0000-4000-8000-0000000000a1";
  const DOER_ID = "00000000-0000-4000-8000-0000000000b2";
  const OTHER_ID = "00000000-0000-4000-8000-0000000000b3";
  const T1 = "00000000-0000-4000-8000-0000000000c1";
  const T2 = "00000000-0000-4000-8000-0000000000c2";
  const DONE_AT_ISO = "2026-12-04T09:30:00.000Z";
  const CTX = { doerId: DOER_ID };

  const doneTask = (overrides: Partial<{ doneBy: string | null; doneAt: string | null; owner: "hr" | "new_hire"; sortOrder: number }> = {}) => ({
    id: T1,
    employeeId: HIRE_ID,
    owner: "hr" as const,
    sortOrder: 1,
    doneBy: DOER_ID,
    doneAt: DONE_AT_ISO,
    ...overrides,
  });
  const hire = (status: EmployeeStatus = "onboarding") => ({ id: HIRE_ID, fullName: "Kabir Das", status });
  /** The latest log row about this checklist: by default, this doer's mark of T1. */
  const latest = (overrides: Partial<{ action: string; entityId: string; actorId: string; after: Record<string, unknown> | null }> = {}) => ({
    action: "onboarding.complete_task",
    entityId: T1,
    actorId: DOER_ID,
    after: { done_by: DOER_ID, done_at: DONE_AT_ISO } as Record<string, unknown> | null,
    ...overrides,
  });

  it("reopens the task: who and when are cleared, and the log holds both sides", () => {
    expect(decideUndoTask(doneTask(), hire(), latest(), CTX)).toEqual({
      ok: true,
      returnsToOnboarding: false,
      log: {
        action: "onboarding.undo_task",
        entityType: "onboarding_task",
        entityId: T1,
        before: { done_by: DOER_ID, done_at: DONE_AT_ISO },
        after: { done_by: null, done_at: null },
      },
    });
  });

  it("the mark made the person Active: they are Onboarding again, and the log says so", () => {
    const result = decideUndoTask(
      doneTask(),
      hire("active"),
      latest({ after: { done_by: DOER_ID, done_at: DONE_AT_ISO, employee_status: "active" } }),
      CTX,
    );
    expect(result).toEqual({
      ok: true,
      returnsToOnboarding: true,
      log: {
        action: "onboarding.undo_task",
        entityType: "onboarding_task",
        entityId: T1,
        before: { done_by: DOER_ID, done_at: DONE_AT_ISO, employee_status: "active" },
        after: { done_by: null, done_at: null, employee_status: "onboarding" },
      },
    });
  });

  it("refuses a missing task or person as task_not_found", () => {
    expect(decideUndoTask(null, hire(), latest(), CTX)).toEqual({ ok: false, formError: "task_not_found" });
    expect(decideUndoTask(doneTask(), null, latest(), CTX)).toEqual({ ok: false, formError: "task_not_found" });
  });

  it("refuses an open task as task_not_done", () => {
    expect(decideUndoTask(doneTask({ doneBy: null, doneAt: null }), hire(), latest(), CTX)).toEqual({
      ok: false,
      formError: "task_not_done",
    });
  });

  it("refuses the contact-details task: it is done by saving the contact form", () => {
    const contactTask = doneTask({ owner: "new_hire", sortOrder: 6 });
    expect(decideUndoTask(contactTask, hire(), latest(), CTX)).toEqual({ ok: false, formError: "contact_task" });
  });

  it("refuses anyone but the person who marked it as not_your_mark", () => {
    expect(decideUndoTask(doneTask({ doneBy: OTHER_ID }), hire(), latest({ actorId: OTHER_ID }), CTX)).toEqual({
      ok: false,
      formError: "not_your_mark",
    });
  });

  it("refuses for a person who has left, with their name", () => {
    expect(decideUndoTask(doneTask(), hire("exited"), latest(), CTX)).toEqual({
      ok: false,
      formError: "hire_exited",
      details: { fullName: "Kabir Das" },
    });
  });

  it.each([
    ["another task was marked since", latest({ entityId: T2 })],
    ["someone else changed the checklist since", latest({ entityId: T2, actorId: OTHER_ID })],
    ["the task was already undone and marked again by someone else", latest({ actorId: OTHER_ID })],
    ["the latest change is an undo", latest({ action: "onboarding.undo_task", entityId: T2 })],
    ["the log holds nothing about this checklist (sample data)", null],
  ])("refuses when %s: checklist_changed", (_what, last) => {
    expect(decideUndoTask(doneTask(), hire(), last, CTX)).toEqual({ ok: false, formError: "checklist_changed" });
  });

  it("refuses an Active person whose latest mark did not make them Active, rather than guess", () => {
    expect(decideUndoTask(doneTask(), hire("active"), latest(), CTX)).toEqual({
      ok: false,
      formError: "hire_not_onboarding",
      details: { fullName: "Kabir Das" },
    });
  });
});

// Reopen a done task (006 Story 12 check 14; owner, 5 Dec 2026): the person who marked it, or an
// HR Admin, at any time until the checklist is finished. Logged; the status never changes.
describe("decideReopenTask", () => {
  const HIRE_ID = "00000000-0000-4000-8000-0000000000a1";
  const MARKER_ID = "00000000-0000-4000-8000-0000000000b2";
  const OTHER_ID = "00000000-0000-4000-8000-0000000000b3";
  const T1 = "00000000-0000-4000-8000-0000000000c1";
  const DONE_AT_ISO = "2026-12-01T09:30:00.000Z";

  const doneTask = (overrides: Partial<{ doneBy: string | null; doneAt: string | null; owner: "hr" | "new_hire" | "manager"; sortOrder: number }> = {}) => ({
    id: T1,
    employeeId: HIRE_ID,
    owner: "manager" as const,
    sortOrder: 2,
    doneBy: MARKER_ID,
    doneAt: DONE_AT_ISO,
    ...overrides,
  });
  const hire = (status: EmployeeStatus = "onboarding") => ({ id: HIRE_ID, fullName: "Dev Malhotra", status });
  const LOG = {
    action: "onboarding.reopen_task",
    entityType: "onboarding_task",
    entityId: T1,
    before: { done_by: MARKER_ID, done_at: DONE_AT_ISO },
    after: { done_by: null, done_at: null },
  };

  it("the person who marked it reopens it: who and when are cleared, and the log holds both sides", () => {
    expect(decideReopenTask(doneTask(), hire(), { doerId: MARKER_ID, doerIsHr: false })).toEqual({ ok: true, log: LOG });
  });

  it("an HR Admin reopens a task someone else marked, at any time", () => {
    expect(decideReopenTask(doneTask(), hire(), { doerId: OTHER_ID, doerIsHr: true })).toEqual({ ok: true, log: LOG });
  });

  it("anyone else may not", () => {
    expect(decideReopenTask(doneTask(), hire(), { doerId: OTHER_ID, doerIsHr: false })).toEqual({ ok: false, formError: "reopen_not_allowed" });
  });

  it("no task or no new hire → task_not_found", () => {
    expect(decideReopenTask(null, hire(), { doerId: MARKER_ID, doerIsHr: true })).toEqual({ ok: false, formError: "task_not_found" });
    expect(decideReopenTask(doneTask(), null, { doerId: MARKER_ID, doerIsHr: true })).toEqual({ ok: false, formError: "task_not_found" });
  });

  it("an open task → task_open", () => {
    expect(decideReopenTask(doneTask({ doneBy: null, doneAt: null }), hire(), { doerId: MARKER_ID, doerIsHr: true })).toEqual({ ok: false, formError: "task_open" });
  });

  it("the contact-details task is done by its form → contact_task, even for HR", () => {
    expect(decideReopenTask(doneTask({ owner: "new_hire", sortOrder: 6 }), hire(), { doerId: OTHER_ID, doerIsHr: true })).toEqual({ ok: false, formError: "contact_task" });
  });

  it("an Exited new hire → hire_exited, with their name", () => {
    expect(decideReopenTask(doneTask(), hire("exited"), { doerId: MARKER_ID, doerIsHr: true })).toEqual({
      ok: false,
      formError: "hire_exited",
      details: { fullName: "Dev Malhotra" },
    });
  });

  it("a finished checklist (the person is Active) → checklist_finished, even for HR", () => {
    expect(decideReopenTask(doneTask(), hire("active"), { doerId: MARKER_ID, doerIsHr: true })).toEqual({ ok: false, formError: "checklist_finished" });
  });

  it("who may comes before the status: someone else on an Active checklist → reopen_not_allowed", () => {
    expect(decideReopenTask(doneTask(), hire("active"), { doerId: OTHER_ID, doerIsHr: false })).toEqual({ ok: false, formError: "reopen_not_allowed" });
  });
});

describe("decideUndoReopen", () => {
  const HIRE_ID = "00000000-0000-4000-8000-0000000000a1";
  const MARKER_ID = "00000000-0000-4000-8000-0000000000b2";
  const REOPENER_ID = "00000000-0000-4000-8000-0000000000b3";
  const T1 = "00000000-0000-4000-8000-0000000000c1";
  const T2 = "00000000-0000-4000-8000-0000000000c2";
  const DONE_AT_ISO = "2026-12-01T09:30:00.000Z";
  const CTX = { doerId: REOPENER_ID };

  const openTask = (overrides: Partial<{ doneBy: string | null; doneAt: string | null }> = {}) => ({
    id: T1,
    employeeId: HIRE_ID,
    owner: "manager" as const,
    sortOrder: 2,
    doneBy: null,
    doneAt: null,
    ...overrides,
  });
  const hire = (status: EmployeeStatus = "onboarding") => ({ id: HIRE_ID, fullName: "Dev Malhotra", status });
  /** The latest log row about this checklist: by default, this doer's reopen of T1. */
  const latest = (overrides: Partial<{ action: string; entityId: string; actorId: string; before: Record<string, unknown> | null }> = {}) => ({
    action: "onboarding.reopen_task",
    entityId: T1,
    actorId: REOPENER_ID,
    before: { done_by: MARKER_ID, done_at: DONE_AT_ISO } as Record<string, unknown> | null,
    after: { done_by: null, done_at: null } as Record<string, unknown> | null,
    ...overrides,
  });

  it("puts the mark back as it was: the same person and moment, and logs both sides", () => {
    expect(decideUndoReopen(openTask(), hire(), latest(), CTX)).toEqual({
      ok: true,
      set: { doneBy: MARKER_ID, doneAt: DONE_AT_ISO },
      log: {
        action: "onboarding.undo_reopen",
        entityType: "onboarding_task",
        entityId: T1,
        before: { done_by: null, done_at: null },
        after: { done_by: MARKER_ID, done_at: DONE_AT_ISO },
      },
    });
  });

  it("no task or no new hire → task_not_found", () => {
    expect(decideUndoReopen(null, hire(), latest(), CTX)).toEqual({ ok: false, formError: "task_not_found" });
    expect(decideUndoReopen(openTask(), null, latest(), CTX)).toEqual({ ok: false, formError: "task_not_found" });
  });

  it("the task is done again → task_already_done", () => {
    expect(decideUndoReopen(openTask({ doneBy: MARKER_ID, doneAt: DONE_AT_ISO }), hire(), latest(), CTX)).toEqual({ ok: false, formError: "task_already_done" });
  });

  it("an Exited new hire → hire_exited", () => {
    expect(decideUndoReopen(openTask(), hire("exited"), latest(), CTX)).toEqual({ ok: false, formError: "hire_exited", details: { fullName: "Dev Malhotra" } });
  });

  it.each([
    ["no log row", null],
    ["a later mark of another task", { action: "onboarding.complete_task", entityId: T2, actorId: REOPENER_ID }],
    ["a reopen of another task", { action: "onboarding.reopen_task", entityId: T2, actorId: REOPENER_ID }],
    ["someone else's reopen", { action: "onboarding.reopen_task", entityId: T1, actorId: MARKER_ID }],
  ] as const)("%s as the latest change → reopen_changed", (_name, row) => {
    const change = row === null ? null : latest(row);
    expect(decideUndoReopen(openTask(), hire(), change, CTX)).toEqual({ ok: false, formError: "reopen_changed" });
  });

  it("a reopen row with no mark in its before → reopen_changed", () => {
    expect(decideUndoReopen(openTask(), hire(), latest({ before: { done_by: null, done_at: null } }), CTX)).toEqual({ ok: false, formError: "reopen_changed" });
    expect(decideUndoReopen(openTask(), hire(), latest({ before: null }), CTX)).toEqual({ ok: false, formError: "reopen_changed" });
  });

  it("the person is not Onboarding → hire_not_onboarding", () => {
    expect(decideUndoReopen(openTask(), hire("active"), latest(), CTX)).toEqual({ ok: false, formError: "hire_not_onboarding", details: { fullName: "Dev Malhotra" } });
  });
});

// Where the Reopen button shows (006 Story 12 check 14): the screen hides only what decideReopenTask refuses.
describe("offersReopen", () => {
  const ME = "00000000-0000-4000-8000-0000000000b2";
  const OTHER = "00000000-0000-4000-8000-0000000000b3";
  const task = (doneBy: string | null, sortOrder = 2) => ({ owner: "manager" as const, sortOrder, doneBy });

  it("my own mark, on a checklist in progress → yes", () => {
    expect(offersReopen(task(ME), "onboarding", { id: ME, isHr: false })).toBe(true);
  });
  it("someone else's mark → only for HR", () => {
    expect(offersReopen(task(OTHER), "onboarding", { id: ME, isHr: false })).toBe(false);
    expect(offersReopen(task(OTHER), "onboarding", { id: ME, isHr: true })).toBe(true);
  });
  it("an open task, a finished or left checklist, or the contact-details task → no", () => {
    expect(offersReopen(task(null), "onboarding", { id: ME, isHr: true })).toBe(false);
    expect(offersReopen(task(ME), "active", { id: ME, isHr: true })).toBe(false);
    expect(offersReopen(task(ME), "exited", { id: ME, isHr: true })).toBe(false);
    expect(offersReopen({ owner: "new_hire", sortOrder: 6, doneBy: ME }, "onboarding", { id: ME, isHr: true })).toBe(false);
  });
});
