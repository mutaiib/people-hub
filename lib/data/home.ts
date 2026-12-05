import "server-only";
import { sql } from "./db";
import { assertGrant, filterCompletable, filterOffWeek, type Grant } from "@/lib/auth/guard";
import { headcount, offThisWeek, weekOf, type Headcount, type Week } from "@/lib/domain/home";
import { monthOf, offByDay, type Month, type OffDay } from "@/lib/domain/off-month";
import {
  CHANGE_ACTIONS,
  changesSince,
  whatChanged,
  type ChangeEvent,
  type ChangeLine,
} from "@/lib/domain/whats-changed";
import type { EmployeeStatus, LeaveRequestStatus, OnboardingOwner } from "@/lib/types";

// The reads only Home needs (004 contracts/changes.md section 3). Each takes a grant first and
// checks it. No leave type, reason, phone, emergency contact or email.

type OffRow = {
  employeeId: string;
  managerId: string | null;
  fullName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  status: LeaveRequestStatus;
};

/** The week that holds `today` and the approved leave in it that the signed-in person may see. */
export async function listOffThisWeek(grant: Grant, today: string): Promise<{ week: Week; rows: OffRow[] }> {
  assertGrant(grant, "leave.list_off_week");
  const week = weekOf(today);
  const found = await sql<OffRow[]>`
    select
      r.employee_id as "employeeId",
      e.manager_id as "managerId",
      e.full_name as "fullName",
      r.start_date::text as "startDate",
      r.end_date::text as "endDate",
      r.half_day as "halfDay",
      r.status
    from leave_requests r
    join employees e on e.id = r.employee_id
    where r.status = 'approved'
      and e.status <> 'exited'
      and r.start_date <= ${week.end}
      and r.end_date >= ${week.start}
  `;
  return { week, rows: offThisWeek(filterOffWeek(grant.user, [...found]), week) };
}

/**
 * Who is off each day of `monthKey` (YYYY-MM): the month view on Home for managers and HR (006
 * Story 11 check 22, task T131). It reads as listOffThisWeek does, for a month: the same grant
 * (leave.list_off_week), each row kept by leave.view_off_week (filterOffWeek), the same fields.
 * Approved and waiting leave only; a waiting day is marked so. A month outside the year of `today`
 * and the next is refused. The month's holidays name their days.
 */
export async function listOffThisMonth(
  grant: Grant,
  monthKey: string,
  today: string,
): Promise<{ month: Month; days: OffDay[] }> {
  assertGrant(grant, "leave.list_off_week");
  const month = monthOf(monthKey, today);
  if (!month) throw new Error(`Not a month this year or next: ${monthKey}`);
  const [found, holidays] = await Promise.all([
    sql<OffRow[]>`
      select
        r.employee_id as "employeeId",
        e.manager_id as "managerId",
        e.full_name as "fullName",
        r.start_date::text as "startDate",
        r.end_date::text as "endDate",
        r.half_day as "halfDay",
        r.status
      from leave_requests r
      join employees e on e.id = r.employee_id
      where r.status in ('approved', 'pending')
        and e.status <> 'exited'
        and r.start_date <= ${month.end}
        and r.end_date >= ${month.start}
    `,
    sql<{ date: string; name: string }[]>`
      select holiday_date::text as date, name
      from holidays
      where holiday_date between ${month.start} and ${month.end}
    `,
  ]);
  return { month, days: offByDay(filterOffWeek(grant.user, [...found]), month, [...holidays]) };
}

/**
 * People who are not Exited, by department. The same people as the directory's opening view
 * counts (002 amendment B12), read with its own grant.
 */
export async function getHeadcount(grant: Grant): Promise<Headcount> {
  assertGrant(grant, "home.view_company");
  const [departments, counts] = await Promise.all([
    sql<{ id: string; name: string }[]>`
      select id, name
      from departments
    `,
    // The database gives a count as text.
    sql<{ departmentId: string; status: EmployeeStatus; count: string }[]>`
      select
        department_id as "departmentId",
        status,
        count(*) as count
      from employees
      group by department_id, status
    `,
  ]);
  return headcount(
    [...departments],
    counts.map((row) => ({ ...row, count: Number(row.count) })),
  );
}

/** The most log rows "What's changed" reads: the newest of the last 7 days. */
const CHANGE_ROWS = 500;

type ChangeRow = {
  logId: string;
  action: string;
  actorId: string;
  createdAt: Date;
  managerBefore: string | null;
  managerAfter: string | null;
  statusAfter: string | null;
  requestStatusAfter: string | null;
  entityId: string;
  personId: string;
  personName: string;
  personManagerId: string | null;
  personStatus: EmployeeStatus;
  startDate: string | null;
  endDate: string | null;
  halfDay: boolean | null;
  requestStatus: LeaveRequestStatus | null;
};

type OpenTaskRow = { taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null };

/**
 * "What's changed" for the signed-in person: the activity log of the last 7 days (company time
 * zone), as whatChanged decides it for them (006 Story 9 check 3; DA-1, line of 5 Dec 2026). The
 * query names each fact it reads: from `before` and `after` only manager_id, employee_status; from
 * a request only its dates and status. Never a reason, a comment or contact details.
 */
export async function listChanges(
  grant: Grant,
  today: string,
  timeZone: string,
): Promise<{ lines: ChangeLine[]; total: number }> {
  assertGrant(grant, "home.view_changes");
  const from = changesSince(today);
  const found = await sql<ChangeRow[]>`
    select
      a.id::text as "logId",
      a.action,
      a.actor_id as "actorId",
      a.created_at as "createdAt",
      a.before ->> 'manager_id' as "managerBefore",
      a.after ->> 'manager_id' as "managerAfter",
      a.after ->> 'employee_status' as "statusAfter",
      a.after ->> 'status' as "requestStatusAfter",
      a.entity_id as "entityId",
      p.id as "personId",
      p.full_name as "personName",
      p.manager_id as "personManagerId",
      p.status as "personStatus",
      r.start_date::text as "startDate",
      r.end_date::text as "endDate",
      r.half_day as "halfDay",
      r.status as "requestStatus"
    from activity_log a
    left join leave_requests r on a.entity_type = 'leave_request' and r.id::text = a.entity_id
    left join onboarding_tasks t on a.entity_type = 'onboarding_task' and t.id::text = a.entity_id
    join employees p on p.id::text = coalesce(
      r.employee_id::text,
      t.employee_id::text,
      case when a.entity_type = 'employee' then a.entity_id end
    )
    where a.created_at >= (${from})::date::timestamp at time zone ${timeZone}
      and a.action in ${sql(CHANGE_ACTIONS)}
    order by a.created_at desc, a.id desc
    limit ${CHANGE_ROWS}
  `;

  // For each person added: their open tasks this person may mark done (onboarding.complete_task).
  const added = [...new Set(found.filter((row) => row.action === "employee.create").map((row) => row.personId))];
  const openTasks =
    added.length === 0
      ? []
      : await sql<OpenTaskRow[]>`
          select
            t.id as "taskId",
            t.owner,
            t.employee_id as "employeeId",
            e.manager_id as "managerId"
          from onboarding_tasks t
          join employees e on e.id = t.employee_id
          where t.employee_id in ${sql(added)}
            and t.done_by is null
            and e.status = 'onboarding'
        `;
  const tasksFor = new Map<string, number>();
  for (const task of filterCompletable(grant.user, [...openTasks])) {
    tasksFor.set(task.employeeId, (tasksFor.get(task.employeeId) ?? 0) + 1);
  }

  const events: ChangeEvent[] = found.map((row) => ({
    logId: row.logId,
    action: row.action,
    actorId: row.actorId,
    at: row.createdAt.toISOString(),
    managerBefore: row.managerBefore,
    managerAfter: row.managerAfter,
    statusAfter: row.statusAfter,
    requestStatusAfter: row.requestStatusAfter,
    entityId: row.entityId,
    person: { id: row.personId, fullName: row.personName, managerId: row.personManagerId, status: row.personStatus },
    request:
      row.startDate === null || row.endDate === null || row.requestStatus === null
        ? null
        : { startDate: row.startDate, endDate: row.endDate, halfDay: row.halfDay === true, status: row.requestStatus },
    tasksForViewer: row.action === "employee.create" ? (tasksFor.get(row.personId) ?? 0) : 0,
  }));

  return whatChanged(grant.user, events);
}
