import "server-only";
import { sql } from "./db";
import { assertGrant, filterOffWeek, type Grant } from "@/lib/auth/guard";
import { offThisWeek, weekOf, type Week } from "@/lib/domain/home";
import { monthOf, offByDay, type Month, type OffDay } from "@/lib/domain/off-month";
import type { LeaveRequestStatus } from "@/lib/types";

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
