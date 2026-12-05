// Who is off each day of a month: the month view on Home for managers and HR (006 Story 11
// check 22, task T131). Pure: no database, clock, time zone or network. Dates are YYYY-MM-DD text,
// which sorts in date order, so they are compared as text. The rows come already kept to the
// people the viewer may see (filterOffWeek in lib/auth/guard.ts).

import { addDays } from "@/lib/domain/dates";
import { isWorkingDay } from "@/lib/domain/leave-days";
import type { LeaveRequestStatus } from "@/lib/types";

/** A month: its key as YYYY-MM, its first and its last day. */
export type Month = { key: string; start: string; end: string };

/** One leave request as the month read gives it. */
export type OffMonthRow = {
  employeeId: string;
  fullName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  status: LeaveRequestStatus;
};

/** One person off on one day. `waiting`: the request still waits for a decision. */
export type OffPerson = { employeeId: string; fullName: string; halfDay: boolean; waiting: boolean };

/**
 * One day of the month. `weekend` and `holiday` (the holiday's name, or null) mark the days off for
 * everyone; on those days `people` is empty, because no leave is taken on them.
 */
export type OffDay = { date: string; weekend: boolean; holiday: string | null; people: OffPerson[] };

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

/**
 * The month written `key` (YYYY-MM), or null when it is not a month or falls outside the year of
 * `today` and the year after: the years the app shows leave for.
 */
export function monthOf(key: string, today: string): Month | null {
  const match = MONTH_KEY.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const thisYear = Number(today.slice(0, 4));
  if (year !== thisYear && year !== thisYear + 1) return null;
  const start = `${key}-01`;
  const nextMonth = Number(match[2]) === 12 ? `${year + 1}-01-01` : `${year}-${String(Number(match[2]) + 1).padStart(2, "0")}-01`;
  return { key, start, end: addDays(nextMonth, -1) };
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isWeekend(date: string): boolean {
  // A weekday that is not a working day with no holidays is a Saturday or a Sunday.
  return !isWorkingDay(date, new Set());
}

/**
 * For each day of `month`, the people off that day, A to Z by full name. Only approved and waiting
 * requests count, and only on their working days inside the month: a request that crosses the
 * month's edge counts on its days inside it, and no one is off on a weekend or a holiday. A half
 * day stays a half day. A person is named once a day; an approved request wins over a waiting one.
 * The rows given are not changed.
 */
export function offByDay(
  rows: readonly OffMonthRow[],
  month: Month,
  holidays: readonly { date: string; name: string }[],
): OffDay[] {
  const holidayNames = new Map(holidays.map((h) => [h.date, h.name]));
  const holidayDates = new Set(holidayNames.keys());
  const counted = rows.filter((row) => row.status === "approved" || row.status === "pending");

  const days: OffDay[] = [];
  for (let date = month.start; date <= month.end; date = addDays(date, 1)) {
    const byPerson = new Map<string, OffPerson>();
    if (isWorkingDay(date, holidayDates)) {
      for (const row of counted) {
        if (row.startDate > date || row.endDate < date) continue;
        const person: OffPerson = {
          employeeId: row.employeeId,
          fullName: row.fullName,
          halfDay: row.halfDay,
          waiting: row.status === "pending",
        };
        const before = byPerson.get(row.employeeId);
        if (!before || (before.waiting && !person.waiting)) byPerson.set(row.employeeId, person);
      }
    }
    days.push({
      date,
      weekend: isWeekend(date),
      holiday: holidayNames.get(date) ?? null,
      people: [...byPerson.values()].sort(
        (a, b) => compareText(a.fullName, b.fullName) || compareText(a.employeeId, b.employeeId),
      ),
    });
  }
  return days;
}
