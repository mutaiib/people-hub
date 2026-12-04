import "server-only";
import { sql } from "./db";
import {
  assertGrant,
  filterDecidable,
  grantedEmployeeId,
  grantedLeaveRequestId,
  type Grant,
} from "@/lib/auth/guard";
import {
  allocatedDays,
  balance,
  buildCards,
  type Allocation,
  type BalanceRequest,
  type Card,
  type LeaveType,
} from "@/lib/domain/leave-balance";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { HolidayRow, LeaveTypeRow } from "@/lib/domain/leave-settings";
import { UUID_PATTERN } from "@/lib/domain/sign-in";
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

/** The holiday dates of these years. `years` is never empty. */
async function loadHolidayDates(years: ReadonlySet<number>): Promise<Set<string>> {
  const rows = await sql<{ date: string }[]>`
    select holiday_date::text as date
    from holidays
    where extract(year from holiday_date)::text in ${sql([...years].map(String))}
  `;
  return new Set(rows.map((row) => row.date));
}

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
  const holidays = await loadHolidayDates(years);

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

type ApplyChoices = {
  leaveTypes: { id: string; name: string }[];
  /** Holiday dates of this year and next. */
  holidays: string[];
  /** The person's cards for this year. */
  cards: Card[];
};

/** What the apply form needs: the active leave types, the holidays and this year's cards. */
export async function getApplyChoices(grant: Grant, thisYear: number): Promise<ApplyChoices> {
  const id = grantedEmployeeId(grant, "leave.apply");
  const [typeRows, allocationRows, requestRows, holidayRows] = await Promise.all([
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
        and year = ${thisYear}
    `,
    sql<BalanceRequest[]>`
      select
        leave_type_id as "leaveTypeId",
        start_date::text as "startDate",
        end_date::text as "endDate",
        half_day as "halfDay",
        status
      from leave_requests
      where employee_id = ${id}
    `,
    sql<{ date: string }[]>`
      select holiday_date::text as date
      from holidays
      where extract(year from holiday_date)::text in ${sql([String(thisYear), String(thisYear + 1)])}
    `,
  ]);

  const leaveTypes = typeRows.map((row) => ({
    ...row,
    daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear),
  }));
  const allocations = allocationRows.map((row) => ({ ...row, days: Number(row.days) }));
  const holidays = holidayRows.map((row) => row.date);

  return {
    leaveTypes: leaveTypes.filter((type) => type.isActive).map(({ id, name }) => ({ id, name })),
    holidays,
    cards: buildCards(leaveTypes, allocations, requestRows, thisYear, new Set(holidays)),
  };
}

type PendingRow = {
  requestId: string;
  employeeId: string;
  fullName: string;
  managerId: string | null;
  managerName: string | null;
  leaveTypeId: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string | null;
};

/** `available` null means no limit. */
type PendingRequest = PendingRow & { workingDays: number; available: number | null };

/**
 * The pending requests the signed-in person may decide, oldest first, each with the requester's
 * available days for that leave type and year. Exited requesters are left out.
 */
export async function listPendingForApprover(grant: Grant): Promise<PendingRequest[]> {
  assertGrant(grant, "leave.list_pending");

  const pending = await sql<PendingRow[]>`
    select
      r.id as "requestId",
      r.employee_id as "employeeId",
      e.full_name as "fullName",
      e.manager_id as "managerId",
      m.full_name as "managerName",
      r.leave_type_id as "leaveTypeId",
      t.name as "typeName",
      r.start_date::text as "startDate",
      r.end_date::text as "endDate",
      r.half_day as "halfDay",
      r.reason
    from leave_requests r
    join employees e on e.id = r.employee_id
    join leave_types t on t.id = r.leave_type_id
    left join employees m on m.id = e.manager_id
    where r.status = 'pending'
      and e.status <> 'exited'
    order by r.created_at
  `;
  const rows = filterDecidable(grant.user, [...pending]);
  if (rows.length === 0) return [];

  const ids = [...new Set(rows.map((row) => row.employeeId))];
  // The holidays of every year in which a listed request starts (amendment C1).
  const years = new Set(rows.map((row) => yearOf(row.startDate)));
  const [typeRows, allocationRows, requestRows, holidays] = await Promise.all([
    sql<{ id: string; daysPerYear: string | null }[]>`
      select
        id,
        days_per_year as "daysPerYear"
      from leave_types
    `,
    sql<(Omit<Allocation, "days"> & { employeeId: string; days: string })[]>`
      select
        employee_id as "employeeId",
        leave_type_id as "leaveTypeId",
        year,
        days
      from leave_allocations
      where employee_id in ${sql(ids)}
    `,
    sql<(BalanceRequest & { employeeId: string })[]>`
      select
        employee_id as "employeeId",
        leave_type_id as "leaveTypeId",
        start_date::text as "startDate",
        end_date::text as "endDate",
        half_day as "halfDay",
        status
      from leave_requests
      where employee_id in ${sql(ids)}
        and status in ('pending', 'approved')
    `,
    loadHolidayDates(years),
  ]);

  return rows.map((row) => {
    const year = yearOf(row.startDate);
    const own = allocationRows.find(
      (a) => a.employeeId === row.employeeId && a.leaveTypeId === row.leaveTypeId && a.year === year,
    );
    const typeDays = typeRows.find((type) => type.id === row.leaveTypeId)?.daysPerYear ?? null;
    const allocated = allocatedDays(own ? Number(own.days) : null, typeDays === null ? null : Number(typeDays));
    const theirs = requestRows.filter((request) => request.employeeId === row.employeeId);
    return {
      ...row,
      workingDays: countWorkingDays(row.startDate, row.endDate, row.halfDay, holidays),
      available: balance(allocated, theirs, row.leaveTypeId, year, holidays).available,
    };
  });
}

type RequestSummary = {
  fullName: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string | null;
  status: LeaveRequestStatus;
  workingDays: number;
};

/** The one request in the grant, for the reject and cancel pages. Null if there is none. */
export async function getRequestSummary(grant: Grant): Promise<RequestSummary | null> {
  const requestId = grantedLeaveRequestId(grant, "leave.reject", "leave.cancel");
  const rows = await sql<Omit<RequestSummary, "workingDays">[]>`
    select
      e.full_name as "fullName",
      t.name as "typeName",
      r.start_date::text as "startDate",
      r.end_date::text as "endDate",
      r.half_day as "halfDay",
      r.reason,
      r.status
    from leave_requests r
    join employees e on e.id = r.employee_id
    join leave_types t on t.id = r.leave_type_id
    where r.id = ${requestId}
  `;
  const request = rows[0];
  if (!request) return null;
  const holidays = await loadHolidayDates(new Set([yearOf(request.startDate), yearOf(request.endDate)]));
  return {
    ...request,
    workingDays: countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays),
  };
}

type LeaveTypeColumns = Omit<LeaveTypeRow, "daysPerYear"> & { daysPerYear: string | null };

const toLeaveType = (row: LeaveTypeColumns): LeaveTypeRow => ({
  ...row,
  daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear),
});

/** Every leave type, inactive ones too, by sort order. */
export async function listLeaveTypes(grant: Grant): Promise<LeaveTypeRow[]> {
  assertGrant(grant, "leave.configure");
  const rows = await sql<LeaveTypeColumns[]>`
    select
      id,
      code,
      name,
      days_per_year as "daysPerYear",
      is_paid as "isPaid",
      is_active as "isActive",
      sort_order as "sortOrder"
    from leave_types
    order by sort_order, name
  `;
  return rows.map(toLeaveType);
}

/** One leave type, or null. A leave type is a setting, not one person's data, so it takes an id. */
export async function getLeaveType(grant: Grant, leaveTypeId: string): Promise<LeaveTypeRow | null> {
  assertGrant(grant, "leave.configure");
  if (!UUID_PATTERN.test(leaveTypeId)) return null;
  const rows = await sql<LeaveTypeColumns[]>`
    select
      id,
      code,
      name,
      days_per_year as "daysPerYear",
      is_paid as "isPaid",
      is_active as "isActive",
      sort_order as "sortOrder"
    from leave_types
    where id = ${leaveTypeId}
  `;
  return rows[0] ? toLeaveType(rows[0]) : null;
}

/** The holidays of one year, by date. */
export async function listHolidays(grant: Grant, year: number): Promise<HolidayRow[]> {
  assertGrant(grant, "leave.configure");
  const rows = await sql<HolidayRow[]>`
    select
      id,
      holiday_date::text as "holidayDate",
      name
    from holidays
    where extract(year from holiday_date)::text = ${String(year)}
    order by holiday_date
  `;
  return [...rows];
}

/** One holiday, or null. A holiday is a setting, not one person's data, so it takes an id. */
export async function getHoliday(grant: Grant, holidayId: string): Promise<HolidayRow | null> {
  assertGrant(grant, "leave.configure");
  if (!UUID_PATTERN.test(holidayId)) return null;
  const rows = await sql<HolidayRow[]>`
    select
      id,
      holiday_date::text as "holidayDate",
      name
    from holidays
    where id = ${holidayId}
  `;
  return rows[0] ?? null;
}
