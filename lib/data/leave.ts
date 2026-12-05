import "server-only";
import { cache } from "react";
import { sql } from "./db";
import {
  assertGrant,
  filterDecidable,
  filterLeaveViewable,
  grantedEmployeeId,
  grantedLeaveRequestId,
  type Grant,
} from "@/lib/auth/guard";
import {
  balance,
  buildCards,
  daysGiven,
  daysLeftAfter,
  type Allocation,
  type BalanceRequest,
  type Card,
  type LeaveType,
} from "@/lib/domain/leave-balance";
import { alsoOffFor, narrowApprovalList, type ApprovalView, type TeamLeave } from "@/lib/domain/approval-list";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import { decideEndEarly, type EndEarlyOutcome } from "@/lib/domain/leave-corrections";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";
import {
  decideRestoreHoliday,
  type HolidayInput,
  type HolidayRemoval,
  type HolidayRow,
  type LeaveTypeRow,
} from "@/lib/domain/leave-settings";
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

type LeaveOverview = {
  cards: Card[];
  requests: (RequestFields & { workingDays: number })[];
  /**
   * Who decides this person's waiting requests: their manager's full name, or null when they have
   * no manager (HR decides). The profile already shows the manager to everyone (006 T073).
   */
  approverName: string | null;
};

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
 * Every holiday date. Read side by side with the reads that decide which years are needed, so a
 * page waits for one round trip, not two. The holiday list is short: a company calendar.
 */
async function loadAllHolidayDates(): Promise<string[]> {
  const rows = await sql<{ date: string }[]>`
    select holiday_date::text as date
    from holidays
  `;
  return rows.map((row) => row.date);
}

/** The dates that fall in these years: the same set loadHolidayDates(years) reads. */
function holidayDatesIn(dates: readonly string[], years: ReadonlySet<number>): Set<string> {
  return new Set(dates.filter((date) => years.has(yearOf(date))));
}

/** One person's join date as YYYY-MM-DD, or null: it cuts a late joiner's days (006 T057). */
async function loadJoinDate(employeeId: string): Promise<string | null> {
  const rows = await sql<{ joinDate: string }[]>`
    select join_date::text as "joinDate"
    from employees
    where id = ${employeeId}
  `;
  return rows[0]?.joinDate ?? null;
}

/**
 * The granted person's cards for `year` and every request of theirs, newest start first.
 * No phone, emergency contact or email.
 */
export async function getLeaveOverview(grant: Grant, year: number): Promise<LeaveOverview> {
  const id = grantedEmployeeId(grant, "leave.view");
  // numeric columns come back as text: they are turned into numbers here.
  const [typeRows, allocationRows, requestRows, joinDate, approverRows, holidayDates] = await Promise.all([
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
    loadJoinDate(id),
    sql<{ fullName: string }[]>`
      select m.full_name as "fullName"
      from employees e
      join employees m on m.id = e.manager_id
      where e.id = ${id}
    `,
    loadAllHolidayDates(),
  ]);

  // The holidays of the year shown and of every year the requests touch.
  const years = new Set([year]);
  for (const request of requestRows) {
    years.add(yearOf(request.startDate));
    years.add(yearOf(request.endDate));
  }
  const holidays = holidayDatesIn(holidayDates, years);

  const leaveTypes = typeRows.map((row) => ({
    ...row,
    daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear),
  }));
  const allocations = allocationRows.map((row) => ({ ...row, days: Number(row.days) }));

  return {
    cards: buildCards(leaveTypes, allocations, requestRows, year, holidays, joinDate),
    requests: requestRows.map((request) => ({
      ...request,
      workingDays: countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays),
    })),
    approverName: approverRows[0]?.fullName ?? null,
  };
}

type ApplyChoices = {
  leaveTypes: { id: string; name: string }[];
  /** Holidays of this year and next, by date, with their names (006 T074: the form names them). */
  holidays: { date: string; name: string }[];
  /** The person's cards for this year. */
  cards: Card[];
  /** The person's cards for next year: the form shows the year the dates fall in (006 T074). */
  nextCards: Card[];
  /** The person's waiting and approved requests, so the form can warn of an overlap before Send. */
  taken: { startDate: string; endDate: string }[];
};

/**
 * What the apply form needs: the active leave types, the holidays, this year's and next year's
 * cards and the dates already taken. Also for HR's "Record leave" form on a person's leave page
 * (leave.record), which shows the same form for that person.
 */
export async function getApplyChoices(grant: Grant, thisYear: number): Promise<ApplyChoices> {
  const id = grantedEmployeeId(grant, "leave.apply", "leave.record");
  const [typeRows, allocationRows, requestRows, holidayRows, joinDate] = await Promise.all([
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
        and year in ${sql([thisYear, thisYear + 1])}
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
    sql<{ date: string; name: string }[]>`
      select holiday_date::text as date, name
      from holidays
      where extract(year from holiday_date)::text in ${sql([String(thisYear), String(thisYear + 1)])}
      order by holiday_date
    `,
    loadJoinDate(id),
  ]);

  const leaveTypes = typeRows.map((row) => ({
    ...row,
    daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear),
  }));
  const allocations = allocationRows.map((row) => ({ ...row, days: Number(row.days) }));
  const holidays = new Set(holidayRows.map((row) => row.date));

  return {
    leaveTypes: leaveTypes.filter((type) => type.isActive).map(({ id, name }) => ({ id, name })),
    holidays: [...holidayRows],
    cards: buildCards(leaveTypes, allocations, requestRows, thisYear, holidays, joinDate),
    nextCards: buildCards(leaveTypes, allocations, requestRows, thisYear + 1, holidays, joinDate),
    taken: requestRows
      .filter((request) => request.status === "pending" || request.status === "approved")
      .map(({ startDate, endDate }) => ({ startDate, endDate })),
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

/**
 * `available` null means no limit. `alsoOff`: others on the requester's team off on those dates,
 * only leave the approver may see (006 Story 10 check 4). `leftAfter`: the requester's days of that
 * type and year once this request is approved (daysLeftAfter; below 0 means the approval would be
 * refused for days), and `yearDays`: the days given that year, for the row's meter (006 Story 11
 * check 2). Both null when the type has no limit.
 */
export type PendingRequest = PendingRow & {
  workingDays: number;
  available: number | null;
  leftAfter: number | null;
  yearDays: number | null;
  alsoOff: TeamLeave[];
};

/**
 * The pending requests the signed-in person may decide, oldest first, each with the requester's
 * available days for that leave type and year. Exited requesters are left out. "mine" (the
 * default) keeps only the requests that are theirs as the approver: from people with no manager
 * and from their own reports; "all" keeps every one they may decide (006 Story 8, LV-5).
 */
export async function listPendingForApprover(grant: Grant, view: ApprovalView = "mine"): Promise<PendingRequest[]> {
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
  const rows = narrowApprovalList(grant.user.id, filterDecidable(grant.user, [...pending]), view);
  if (rows.length === 0) return [];

  const ids = [...new Set(rows.map((row) => row.employeeId))];
  // The holidays of every year in which a listed request starts, and of the year after, as the
  // approval's own check reads them (loadSnapshot: this year and the next), so a request across the
  // new year counts its days the same way here and on approval (amendment C1; 006 review fix).
  const years = new Set(rows.flatMap((row) => [yearOf(row.startDate), yearOf(row.startDate) + 1]));
  // "Also off then": the teams of the listed requesters, across the listed dates (006 T073).
  const managerIds = [...new Set(rows.flatMap((row) => (row.managerId === null ? [] : [row.managerId])))];
  const firstStart = rows.reduce((min, row) => (row.startDate < min ? row.startDate : min), rows[0].startDate);
  const lastEnd = rows.reduce((max, row) => (row.endDate > max ? row.endDate : max), rows[0].endDate);
  const [typeRows, allocationRows, requestRows, holidays, joinRows, teamRows] = await Promise.all([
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
    // Join dates cut a late joiner's days (006 T057, contracts/balances.md).
    sql<{ id: string; joinDate: string }[]>`
      select
        id,
        join_date::text as "joinDate"
      from employees
      where id in ${sql(ids)}
    `,
    managerIds.length === 0
      ? Promise.resolve([] as TeamLeave[])
      : sql<TeamLeave[]>`
          select
            r.employee_id as "employeeId",
            e.full_name as "fullName",
            e.manager_id as "managerId",
            r.start_date::text as "startDate",
            r.end_date::text as "endDate",
            r.half_day as "halfDay",
            r.status
          from leave_requests r
          join employees e on e.id = r.employee_id
          where e.manager_id in ${sql(managerIds)}
            and e.status <> 'exited'
            and r.status in ('pending', 'approved')
            and r.start_date <= ${lastEnd}::date
            and r.end_date >= ${firstStart}::date
          order by r.start_date
        `,
  ]);
  // Only leave the approver may already see (leave.view, as on a person's leave page).
  const teamLeave = filterLeaveViewable(grant.user, [...teamRows]);

  return rows.map((row) => {
    const year = yearOf(row.startDate);
    const own = allocationRows.find(
      (a) => a.employeeId === row.employeeId && a.leaveTypeId === row.leaveTypeId && a.year === year,
    );
    const typeDays = typeRows.find((type) => type.id === row.leaveTypeId)?.daysPerYear ?? null;
    const joinDate = joinRows.find((person) => person.id === row.employeeId)?.joinDate ?? null;
    const allocated = daysGiven(
      own ? { ...own, days: Number(own.days) } : undefined,
      typeDays === null ? null : Number(typeDays),
      joinDate,
      year,
    ).days;
    const theirs = requestRows.filter((request) => request.employeeId === row.employeeId);
    return {
      ...row,
      workingDays: countWorkingDays(row.startDate, row.endDate, row.halfDay, holidays),
      available: balance(allocated, theirs, row.leaveTypeId, year, holidays).available,
      leftAfter: daysLeftAfter(allocated, theirs, row, holidays),
      yearDays: allocated,
      alsoOff: alsoOffFor(row, teamLeave),
    };
  });
}

type RequestSummary = {
  /** Who asked, so a page about the request can link back to them. */
  employeeId: string;
  /** Who approved or rejected it, or null: the undo offer checks it is the viewer (006 T071). */
  decidedBy: string | null;
  fullName: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string | null;
  status: LeaveRequestStatus;
  /** HR recorded it (it has a `leave.record` log row): its approval is never undone (LV-6). */
  recorded: boolean;
  workingDays: number;
};

/**
 * The one request in the grant, for the reject and cancel pages and the "Approved" notice with its
 * Undo (006 T071). Null if there is none.
 */
export async function getRequestSummary(grant: Grant): Promise<RequestSummary | null> {
  const requestId = grantedLeaveRequestId(
    grant,
    "leave.reject",
    "leave.cancel",
    "leave.undo_approve",
    "leave.end_early",
    "leave.approve",
  );
  return loadRequestSummary(requestId);
}

/**
 * The summary read itself, once per page render: the tab title and the page body both need it, so
 * React cache() shares one read. The request and the holidays are read side by side. Only
 * getRequestSummary calls it, after checking the grant.
 */
const loadRequestSummary = cache(async (id: string): Promise<RequestSummary | null> => {
  const [rows, holidayDates] = await Promise.all([
    sql<Omit<RequestSummary, "workingDays">[]>`
      select
        r.employee_id as "employeeId",
        r.decided_by as "decidedBy",
        e.full_name as "fullName",
        t.name as "typeName",
        r.start_date::text as "startDate",
        r.end_date::text as "endDate",
        r.half_day as "halfDay",
        r.reason,
        r.status,
        exists (
          select 1
          from activity_log a
          where a.action = 'leave.record' and a.entity_type = 'leave_request' and a.entity_id = r.id::text
        ) as recorded
      from leave_requests r
      join employees e on e.id = r.employee_id
      join leave_types t on t.id = r.leave_type_id
      where r.id = ${id}
    `,
    loadAllHolidayDates(),
  ]);
  const request = rows[0];
  if (!request) return null;
  const holidays = holidayDatesIn(holidayDates, new Set([yearOf(request.startDate), yearOf(request.endDate)]));
  return {
    ...request,
    workingDays: countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays),
  };
});

/**
 * The confirm step of "End leave early" (006 Story 10 check 13; task T077): the request, and what
 * ending it today would do, from the same rule the change runs (decideEndEarly). Writes nothing.
 * Null if there is no request.
 */
export async function getEndEarlyPreview(
  grant: Grant,
  today: string,
): Promise<{
  request: RequestSummary;
  result: { ok: true; outcome: EndEarlyOutcome; daysBack: number } | { ok: false; formError: LeaveMessageKey };
} | null> {
  const requestId = grantedLeaveRequestId(grant, "leave.end_early");
  const request = await getRequestSummary(grant);
  if (!request) return null;
  const holidays = await loadHolidayDates(new Set([yearOf(request.startDate)]));
  const decision = decideEndEarly(
    {
      id: requestId,
      employeeId: request.employeeId,
      leaveTypeId: "",
      startDate: request.startDate,
      endDate: request.endDate,
      halfDay: request.halfDay,
      reason: request.reason,
      status: request.status,
      decidedBy: request.decidedBy,
      decidedAt: null,
      decisionComment: null,
    },
    { today, holidays },
  );
  return {
    request,
    result: decision.ok
      ? { ok: true, outcome: decision.outcome, daysBack: decision.daysBack }
      : { ok: false, formError: decision.formError ?? "not_found" },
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
  return loadLeaveType(leaveTypeId);
}

/** One leave type by id, read once per page render (tab title and body). Only getLeaveType calls it. */
const loadLeaveType = cache(async (id: string): Promise<LeaveTypeRow | null> => {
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
    where id = ${id}
  `;
  return rows[0] ? toLeaveType(rows[0]) : null;
});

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
  return loadHoliday(holidayId);
}

/** One holiday by id, read once per page render (tab title and body). Only getHoliday calls it. */
const loadHoliday = cache(async (id: string): Promise<HolidayRow | null> => {
  const rows = await sql<HolidayRow[]>`
    select
      id,
      holiday_date::text as "holidayDate",
      name
    from holidays
    where id = ${id}
  `;
  return rows[0] ?? null;
});

/**
 * The holiday the signed-in HR user removed on `holidayDate`, if Undo may still add it back (006
 * spec R-2): their newest `holiday.delete` log row for that date, through decideRestoreHoliday.
 * The notice offers Undo only when this is not null; restoreHoliday reads the row again, under the
 * lock, before it adds anything. The same read as restoreHoliday's in leave-settings-changes.ts.
 */
export async function getHolidayRemoval(grant: Grant, holidayDate: string, now: string): Promise<HolidayInput | null> {
  assertGrant(grant, "leave.configure");
  const rows = await sql<HolidayRemoval[]>`
    select
      actor_id as "actorId",
      to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "at",
      before
    from activity_log
    where action = 'holiday.delete' and entity_type = 'holiday'
      and actor_id = ${grant.user.id} and before ->> 'holiday_date' = ${holidayDate}
    order by created_at desc, id desc
    limit 1
  `;
  return decideRestoreHoliday(rows[0] ?? null, { actorId: grant.user.id, holidayDate, now });
}

/** One report's next leave on My team. `waiting`: it is still waiting for a decision (006 T096). */
export type NextLeave = { employeeId: string; startDate: string; endDate: string; halfDay: boolean; waiting: boolean };

/**
 * My team's "Next leave" (006 Story 10 check 1; Story 11 check 4, task T096): for each of the granted
 * person's direct reports, their earliest approved or waiting leave that has not ended by `today`,
 * marked `waiting` while it waits. On the same start date an approved one comes first. It takes the
 * grant My team already uses (employee.view_team_today on the asker's own record), and holds only
 * the asker's own reports, whose leave they may already see (leave.view). Exited people are no
 * one's reports (B3).
 */
export async function listTeamNextLeave(grant: Grant, today: string): Promise<NextLeave[]> {
  const id = grantedEmployeeId(grant, "employee.view_team_today");
  const rows = await sql<(Omit<NextLeave, "waiting"> & { status: "approved" | "pending" })[]>`
    select distinct on (r.employee_id)
      r.employee_id as "employeeId",
      r.start_date::text as "startDate",
      r.end_date::text as "endDate",
      r.half_day as "halfDay",
      r.status
    from leave_requests r
    join employees e on e.id = r.employee_id
    where e.manager_id = ${id}
      and e.status <> 'exited'
      and r.status in ('approved', 'pending')
      and r.end_date >= ${today}::date
    order by r.employee_id, r.start_date, r.status = 'pending'
  `;
  return rows.map(({ status, ...leave }) => ({ ...leave, waiting: status === "pending" }));
}
