// Working days, half days and the year of a date (contracts/changes.md §1 "leave-days.ts";
// data-model.md "Worked-out values"; FR-010, FR-011; LV-3).
// Pure: no clock, no time zone. Dates are YYYY-MM-DD text; the weekday is worked out in UTC.

import { addDays } from "@/lib/domain/dates";

const SUNDAY = 0;
const SATURDAY = 6;

/** True when `date` is not a Saturday, not a Sunday and not in `holidays`. */
export function isWorkingDay(date: string, holidays: ReadonlySet<string>): boolean {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday !== SATURDAY && weekday !== SUNDAY && !holidays.has(date);
}

/**
 * The working days from `start` to `end`, both included. 0 when `end` is before `start`.
 * A half day counts 0.5 if `start` is a working day, else 0.
 */
export function countWorkingDays(
  start: string,
  end: string,
  halfDay: boolean,
  holidays: ReadonlySet<string>,
): number {
  if (end < start) {
    return 0;
  }
  if (halfDay) {
    return isWorkingDay(start, holidays) ? 0.5 : 0;
  }
  let count = 0;
  for (let date = start; date <= end; date = addDays(date, 1)) {
    if (isWorkingDay(date, holidays)) {
      count += 1;
    }
  }
  return count;
}

/** The year of `date` (YYYY-MM-DD). A request belongs to the year of its start date. */
export function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}
