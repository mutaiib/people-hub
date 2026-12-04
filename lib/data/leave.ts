import "server-only";
import { sql } from "./db";
import { grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import { buildCards, type Allocation, type Card, type LeaveType } from "@/lib/domain/leave-balance";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { LeaveRequestStatus } from "@/lib/types";

// The leave reads (003 contracts/changes.md section 3). Each takes a grant first and checks it.
// Balances and day counts are worked out here, each time, and never stored.

type RequestFields = {
  id: string;
  leaveTypeId: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string | null;
  status: LeaveRequestStatus;
  decidedByName: string | null;
  decisionComment: string | null;
};

type LeaveOverview = { cards: Card[]; requests: (RequestFields & { workingDays: number })[] };

/**
 * The granted person's cards for `year` and every request of theirs, newest start first.
 * No phone, emergency contact or email.
 */
export async function getLeaveOverview(grant: Grant, year: number): Promise<LeaveOverview> {
  const id = grantedEmployeeId(grant, "leave.view");
  // numeric columns come back as text: they are turned into numbers here.
  const [typeRows, allocationRows, requestRows] = await Promise.all([
    sql<(Omit<LeaveType, "daysPerYear"> & { daysPerYear: string | null })[]>`
      select
        id,
        name,
        days_per_year as "daysPerYear",
        is_active as "isActive",
        sort_order as "sortOrder"
      from leave_types
      order by sort_order, name
    `,
    sql<(Omit<Allocation, "days"> & { days: string })[]>`
      select
        leave_type_id as "leaveTypeId",
        year,
        days
      from leave_allocations
      where employee_id = ${id}
        and year = ${year}
    `,
    sql<RequestFields[]>`
      select
        r.id,
        r.leave_type_id as "leaveTypeId",
        t.name as "typeName",
        r.start_date::text as "startDate",
        r.end_date::text as "endDate",
        r.half_day as "halfDay",
        r.reason,
        r.status,
        d.full_name as "decidedByName",
        r.decision_comment as "decisionComment"
      from leave_requests r
      join leave_types t on t.id = r.leave_type_id
      left join employees d on d.id = r.decided_by
      where r.employee_id = ${id}
      order by r.start_date desc, r.created_at desc
    `,
  ]);

  // The holidays of the year shown and of every year the requests touch.
  const years = new Set([year]);
  for (const request of requestRows) {
    years.add(yearOf(request.startDate));
    years.add(yearOf(request.endDate));
  }
  const holidayRows = await sql<{ date: string }[]>`
    select holiday_date::text as date
    from holidays
    where extract(year from holiday_date)::text in ${sql([...years].map(String))}
  `;
  const holidays = new Set(holidayRows.map((row) => row.date));

  const leaveTypes = typeRows.map((row) => ({
    ...row,
    daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear),
  }));
  const allocations = allocationRows.map((row) => ({ ...row, days: Number(row.days) }));

  return {
    cards: buildCards(leaveTypes, allocations, requestRows, year, holidays),
    requests: requestRows.map((request) => ({
      ...request,
      workingDays: countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays),
    })),
  };
}
