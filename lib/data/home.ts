import "server-only";
import { sql } from "./db";
import { assertGrant, filterOffWeek, type Grant } from "@/lib/auth/guard";
import { headcount, offThisWeek, weekOf, type Headcount, type Week } from "@/lib/domain/home";
import type { EmployeeStatus, LeaveRequestStatus } from "@/lib/types";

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
