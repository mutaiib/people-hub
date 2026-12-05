// The rules behind Home: the dates of "this week" and who is off this week
// (contracts/changes.md section 1, "home.ts"; spec FR-025, FR-026; DA-1).
// Pure: no database, clock, time zone or network. Dates are YYYY-MM-DD text, which sorts in date
// order, so they are compared as text.

import { addDays } from "@/lib/domain/dates";
import type { LeaveRequestStatus } from "@/lib/types";

export type Week = { start: string; end: string };

/**
 * Monday to Sunday of the week that holds `today`. The weekday is worked out in UTC from the
 * date text, so no time zone shifts it. Throws if `today` is not a real date (through `addDays`).
 */
export function weekOf(today: string): Week {
  const [year, month, day] = today.split("-").map(Number);
  // getUTCDay: Sunday is 0. Days back to Monday: Monday 0, Tuesday 1, ..., Sunday 6.
  const daysSinceMonday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  const start = addDays(today, -daysSinceMonday);
  return { start, end: addDays(start, 6) };
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * The approved requests that share at least one date with `week`, as a new list ordered by
 * start date, then full name. One row per request. The input is not changed.
 */
export function offThisWeek<
  T extends { startDate: string; endDate: string; status: LeaveRequestStatus; fullName: string },
>(rows: T[], week: Week): T[] {
  return rows
    .filter(
      (row) => row.status === "approved" && row.startDate <= week.end && row.endDate >= week.start,
    )
    .sort(
      (a, b) => compareText(a.startDate, b.startDate) || compareText(a.fullName, b.fullName),
    );
}
