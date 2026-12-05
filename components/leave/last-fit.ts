// Apply's end-date cap (006 Story 12 check 9; T159). A preview only: the server's check on Send is
// unchanged. Days are counted with the domain's own isWorkingDay, the same test countWorkingDays
// uses, so the cap and the server never disagree on what a working day is.

import { addDays, isCalendarDate } from "@/lib/domain/dates";
import { isWorkingDay, yearOf } from "@/lib/domain/leave-days";

/**
 * The last end date, from `start`, whose working days fit the days left: each year's part against
 * `leftIn(year)` (null for no limit), as leave across New Year is sent as one request per year. With
 * less than one day left, the start itself (a half day may still fit). Null when nothing limits the
 * end, or `start` is not a date. Never later than `latest`.
 */
export function lastDateThatFits(
  start: string,
  leftIn: (year: number) => number | null,
  holidays: ReadonlySet<string>,
  latest: string,
): string | null {
  if (!isCalendarDate(start) || !isCalendarDate(latest) || latest < start) return null;
  if (leftIn(yearOf(start)) === null && leftIn(yearOf(start) + 1) === null) return null;
  const used = new Map<number, number>();
  let last = start;
  // At most two years of days: the form offers this year and next.
  for (let day = start, n = 0; day <= latest && n < 800; day = addDays(day, 1), n += 1) {
    const year = yearOf(day);
    if (isWorkingDay(day, holidays)) {
      const count = (used.get(year) ?? 0) + 1;
      used.set(year, count);
      const left = leftIn(year);
      if (left !== null && count > left) return last;
    }
    last = day;
  }
  return last;
}
