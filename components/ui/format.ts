// The one place that writes dates, date ranges, dates with a time, numbers and "n days".
// Every screen shows them through these helpers, so one change shows everywhere.

import { isCalendarDate, todayInZone } from "@/lib/domain/dates";

/**
 * A calendar date written YYYY-MM-DD, shown as "3 December 2026". Text that is not a real date, as
 * a refused join date can be, comes back as it is: it never throws and never shows another date.
 */
export function formatDate(isoDate: string): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** The date with its weekday: "Tuesday, 26 January 2027". `isoDate` is a real YYYY-MM-DD date. */
export function formatDateWithWeekday(isoDate: string): string {
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
  return `${weekday}, ${formatDate(isoDate)}`;
}

export function formatRequestDates(start: string, end: string, halfDay: boolean): string {
  if (halfDay) return `${formatDate(start)} (half day)`;
  if (start === end) return formatDate(start);
  return `${formatDate(start)} to ${formatDate(end)}`;
}

/** A number of days without the word: "18", "0.5". */
export function formatNumber(n: number): string {
  return String(n);
}

export function formatDays(n: number): string {
  return n === 1 ? "1 day" : `${formatNumber(n)} days`;
}

/** "4 December 2026, 14:05": the moment in `timeZone`, on a 24-hour clock. */
export function formatDateTime(iso: string, timeZone: string): string {
  const moment = new Date(iso);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(moment);
  // The date and the time are joined here: Intl puts "at" or "," between them by version.
  return `${formatDate(todayInZone(timeZone, moment))}, ${time}`;
}
