import "server-only";
import { cache } from "react";
import { sql } from "./db";
import { assertGrant, filterCompletable, filterNewHires, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import {
  isOverdue,
  progress,
  sortOpenTasks,
  waitingOn,
  type ChecklistRow,
  type Progress,
} from "@/lib/domain/onboarding";
import type { EmployeeStatus, OnboardingOwner } from "@/lib/types";

// The onboarding reads (004 contracts/changes.md section 3; data-model.md, "What each screen
// reads"). Each takes a grant first and checks it. Progress is worked out here, each time, and
// never stored. Every query reads one person's tasks or the tasks of listed people, so no template
// row (a row with no employee_id) is read. No phone, emergency contact or email.

type TaskRow = {
  id: string;
  employeeId: string;
  title: string;
  owner: OnboardingOwner;
  sortOrder: number;
  dueDate: string;
  doneBy: string | null;
  /** The driver gives a moment as a Date. */
  doneAt: Date | null;
};

/** The row the rules take: the moment as ISO text. */
function toChecklistRow(row: TaskRow): ChecklistRow {
  return {
    id: row.id,
    title: row.title,
    owner: row.owner,
    sortOrder: row.sortOrder,
    dueDate: row.dueDate,
    doneBy: row.doneBy,
    doneAt: row.doneAt === null ? null : row.doneAt.toISOString(),
  };
}

type PersonRow = {
  id: string;
  fullName: string;
  managerId: string | null;
  managerName: string | null;
  joinDate: string;
};

type NewHire = {
  employeeId: string;
  fullName: string;
  managerId: string | null;
  managerName: string | null;
  joinDate: string;
  progress: Progress;
  /** The owners of the overdue tasks: who must act (006 Story 10 check 10; OB-2). */
  waitingOn: OnboardingOwner[];
};

/**
 * The Onboarding people this person may see, earliest join date first, then by name, each with the
 * progress of their checklist on `today` (YYYY-MM-DD).
 */
export async function listNewHires(grant: Grant, today: string): Promise<NewHire[]> {
  assertGrant(grant, "onboarding.list");
  const people = await sql<PersonRow[]>`
    select
      e.id,
      e.full_name as "fullName",
      e.manager_id as "managerId",
      m.full_name as "managerName",
      e.join_date::text as "joinDate"
    from employees e
    left join employees m on m.id = e.manager_id
    where e.status = 'onboarding'
    order by e.join_date, e.full_name
  `;
  const kept = filterNewHires(
    grant.user,
    people.map(({ id, ...person }) => ({ employeeId: id, ...person })),
  );
  if (kept.length === 0) return [];

  const tasks = await sql<TaskRow[]>`
    select
      id,
      employee_id as "employeeId",
      title,
      owner,
      sort_order as "sortOrder",
      due_date::text as "dueDate",
      done_by as "doneBy",
      done_at as "doneAt"
    from onboarding_tasks
    where employee_id in ${sql(kept.map((person) => person.employeeId))}
  `;

  return kept.map((person) => {
    const own = tasks.filter((task) => task.employeeId === person.employeeId).map(toChecklistRow);
    return { ...person, progress: progress(own, today), waitingOn: waitingOn(own, today) };
  });
}

type CheckedPerson = {
  id: string;
  fullName: string;
  joinDate: string;
  status: EmployeeStatus;
  managerId: string | null;
  /** Who ticks the manager's tasks, by name (006 Story 12 check 18). Null with no manager. */
  managerName: string | null;
};

type ChecklistTask = ChecklistRow & {
  doneByName: string | null;
  overdue: boolean;
  // What filterCompletable() reads for the "Mark as done" button.
  taskId: string;
  employeeId: string;
  managerId: string | null;
};

type Checklist = { person: CheckedPerson; tasks: ChecklistTask[]; progress: Progress };

/** The granted person's checklist in its set order, on `today`. Null if there is no such person. */
export async function getChecklist(grant: Grant, today: string): Promise<Checklist | null> {
  return loadChecklist(grantedEmployeeId(grant, "onboarding.view"), today);
}

/**
 * The checklist read itself, once per page render: the tab title and the page body both need it,
 * so React cache() shares one read between them. Only getChecklist calls it, after checking the
 * grant.
 */
const loadChecklist = cache(async (id: string, today: string): Promise<Checklist | null> => {
  const [people, rows] = await Promise.all([
    sql<CheckedPerson[]>`
      select
        e.id,
        e.full_name as "fullName",
        e.join_date::text as "joinDate",
        e.status,
        e.manager_id as "managerId",
        m.full_name as "managerName"
      from employees e
      left join employees m on m.id = e.manager_id
      where e.id = ${id}
    `,
    sql<(TaskRow & { doneByName: string | null })[]>`
      select
        t.id,
        t.employee_id as "employeeId",
        t.title,
        t.owner,
        t.sort_order as "sortOrder",
        t.due_date::text as "dueDate",
        t.done_by as "doneBy",
        t.done_at as "doneAt",
        d.full_name as "doneByName"
      from onboarding_tasks t
      left join employees d on d.id = t.done_by
      where t.employee_id = ${id}
      order by t.sort_order
    `,
  ]);
  const person = people[0];
  if (!person) return null;

  const tasks = rows.map((row) => ({
    ...toChecklistRow(row),
    doneByName: row.doneByName,
    overdue: isOverdue(row, today),
    taskId: row.id,
    employeeId: row.employeeId,
    managerId: person.managerId,
  }));

  return { person, tasks, progress: progress(tasks, today) };
});

/** A new hire's own progress for Home: tasks done, tasks in all, and their own next task's title. */
export type MyChecklistProgress = {
  done: number;
  total: number;
  nextTitle: string | null;
  /** The next task is past its due date (006 Story 12 check 18). */
  nextOverdue: boolean;
};

/**
 * The asker's own checklist progress, for a new hire's Home (006 Story 11 check 10; OB-3, DA-1):
 * "5 of 8 done", counting every task, and the title of the next open task they do themselves
 * (owner new_hire; earliest due, then set order), or null when none of theirs is open. The grant
 * must be onboarding.view on the asker's own record: anyone else's checklist throws before any
 * query, even one the guard allows. Null when the asker has no checklist.
 */
export async function getMyChecklistProgress(grant: Grant, today: string): Promise<MyChecklistProgress | null> {
  const id = grantedEmployeeId(grant, "onboarding.view");
  if (id !== grant.user.id) throw new Error("getMyChecklistProgress reads only the asker's own checklist.");
  const checklist = await loadChecklist(id, today);
  if (!checklist || checklist.tasks.length === 0) return null;
  const own = progress(
    checklist.tasks.filter((task) => task.owner === "new_hire"),
    today,
  );
  const next = own.nextTask;
  return {
    done: checklist.progress.done,
    total: checklist.progress.total,
    nextTitle: next?.title ?? null,
    nextOverdue: next ? isOverdue(next, today) : false,
  };
}

type OpenTaskRow = {
  taskId: string;
  title: string;
  owner: OnboardingOwner;
  sortOrder: number;
  employeeId: string;
  hireName: string;
  managerId: string | null;
  dueDate: string;
};

type MyTask = OpenTaskRow & { overdue: boolean; own: boolean };

/** The open tasks the signed-in person may mark done, earliest due date first, on `today`. */
export async function listMyTasks(grant: Grant, today: string): Promise<MyTask[]> {
  assertGrant(grant, "onboarding.list_my_tasks");
  const open = await sql<OpenTaskRow[]>`
    select
      t.id as "taskId",
      t.title,
      t.owner,
      t.sort_order as "sortOrder",
      t.employee_id as "employeeId",
      e.full_name as "hireName",
      e.manager_id as "managerId",
      t.due_date::text as "dueDate"
    from onboarding_tasks t
    join employees e on e.id = t.employee_id
    where t.done_by is null
      and e.status = 'onboarding'
  `;
  return sortOpenTasks(filterCompletable(grant.user, [...open])).map((task) => ({
    ...task,
    overdue: isOverdue({ dueDate: task.dueDate, doneBy: null }, today),
    own: task.employeeId === grant.user.id,
  }));
}
