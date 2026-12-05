// The one place that writes dates, date ranges, dates with a time, numbers and "n days".
// Every screen shows them through these helpers, so one change shows everywhere.

import { DEFAULT_COMPANY_TIME_ZONE, isCalendarDate, todayInZone } from "@/lib/domain/dates";

/**
 * The app's locale: dates are written day first ("3 December 2026", 03/12/2026), and a typed date is
 * read the same way (006 Story 12 check 21).
 */
export const DATE_LOCALE = "en-GB";

/**
 * A calendar date written YYYY-MM-DD, shown as "3 December 2026". Text that is not a real date, as
 * a refused join date can be, comes back as it is: it never throws and never shows another date.
 */
export function formatDate(isoDate: string, timeZone: string = DEFAULT_COMPANY_TIME_ZONE): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  // Today in the company's zone, not UTC: at 03:00 on 1 Jan in India it is still 31 Dec in UTC.
  const today = todayInZone(timeZone, new Date());
  // "Thu 3 Dec", with the year only when it is not this year: the one short date of the app.
  return formatShortDate(isoDate, today);
}

/** The date with its weekday: the short date already carries it ("Tue 26 Jan 2027"). */
export function formatDateWithWeekday(isoDate: string): string {
  return formatDate(isoDate);
}

/** "Tue 8 – Wed 9 Dec", or "Mon 7 Dec (half day)"; the year shows when it is not this year in `timeZone`. */
export function formatRequestDates(start: string, end: string, halfDay: boolean, timeZone: string = DEFAULT_COMPANY_TIME_ZONE): string {
  const today = todayInZone(timeZone, new Date());
  if (halfDay) return `${formatShortDate(start, today)} (half day)`;
  return formatShortRange(start, end, false, today);
}

/**
 * Dates that stay whole on a line: each date's words are joined by no-break spaces, so a range can
 * break only at its dash ("Thu 14 –" / "Fri 15 Jan 2027"), never inside a date (006 Story 12 check 26).
 */
export function wholeDates(dates: string): string {
  return dates
    .split(" \u2013 ")
    .map((part) => part.replaceAll(" ", "\u00a0"))
    .join(" \u2013 ");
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
  const time = new Intl.DateTimeFormat(DATE_LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(moment);
  // The date and the time are joined here: Intl puts "at" or "," between them by version.
  return `${formatDate(todayInZone(timeZone, moment))}, ${time}`;
}

/** "15:40": a moment as the clock in `timeZone` shows it, on a 24-hour clock, like formatDateTime. */
export function formatTimeOfDay(epochMs: number, timeZone: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(epochMs));
}

// The design's short dates (006 look): "Wed 23 – Thu 24 Dec", with the year only when it is not this year.

// One formatter for each part of a calendar date, made once: building one costs far more than using it.
const utcPart = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(DATE_LOCALE, { ...options, timeZone: "UTC" });
const WEEKDAY_SHORT = utcPart({ weekday: "short" });
const WEEKDAY_LONG = utcPart({ weekday: "long" });
const DAY = utcPart({ day: "numeric" });
const MONTH_SHORT = utcPart({ month: "short" });
const MONTH_LONG = utcPart({ month: "long" });
const YEAR = utcPart({ year: "numeric" });

function shortParts(isoDate: string): { weekday: string; day: string; month: string; year: string } {
  const moment = new Date(`${isoDate}T00:00:00Z`);
  return { weekday: WEEKDAY_SHORT.format(moment), day: DAY.format(moment), month: MONTH_SHORT.format(moment), year: YEAR.format(moment) };
}

/** "Wed 23 Dec", or "Mon 4 Jan 2027" when the year is not `today`'s. Text that is not a date comes back as it is. */
export function formatShortDate(isoDate: string, today: string): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  const { weekday, day, month, year } = shortParts(isoDate);
  return `${weekday} ${day} ${month}${year === today.slice(0, 4) ? "" : ` ${year}`}`;
}

/** "30 Nov" for a YYYY-MM-DD date, with the year when it is not this year: "4 Jan 2027". */
export function formatDayMonth(isoDate: string, today: string): string {
  return formatShortDate(isoDate, today).replace(/^\S+ /, "");
}

/**
 * "Wed 23 – Thu 24 Dec"; the month shows once when both days share it, the year once at the end
 * when it is not this year; "Mon 7 Dec · half day" for a half day; one day alone for one day.
 */
export function formatShortRange(start: string, end: string, halfDay: boolean, today: string): string {
  if (!isCalendarDate(start) || !isCalendarDate(end)) return `${start} – ${end}`;
  if (halfDay) return `${formatShortDate(start, today)} · half day`;
  if (start === end) return formatShortDate(start, today);
  const a = shortParts(start);
  const b = shortParts(end);
  const year = b.year === today.slice(0, 4) ? "" : ` ${b.year}`;
  const first = a.month === b.month && a.year === b.year ? `${a.weekday} ${a.day}` : `${a.weekday} ${a.day} ${a.month}${a.year === b.year ? "" : ` ${a.year}`}`;
  return `${first} – ${b.weekday} ${b.day} ${b.month}${year}`;
}

/** "today", "tomorrow", "in 18 days", "yesterday", "7 days ago" for a day against `today`. */
export function formatRelativeDay(isoDate: string, today: string): string {
  if (!isCalendarDate(isoDate)) return "";
  const gap = Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (gap === 0) return "today";
  if (gap === 1) return "tomorrow";
  if (gap === -1) return "yesterday";
  return gap > 0 ? `in ${gap} days` : `${-gap} days ago`;
}

/** "7 days overdue" for a due day that has passed, else the relative day. */
export function formatDue(isoDate: string, today: string): string {
  if (!isCalendarDate(isoDate)) return "";
  const late = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${isoDate}T00:00:00Z`)) / 86_400_000);
  if (late > 0) return late === 1 ? "1 day overdue" : `${late} days overdue`;
  return formatRelativeDay(isoDate, today);
}

/** "Saturday, 5 December": the line above a page title. */
export function formatDateLine(isoDate: string): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  const moment = new Date(`${isoDate}T00:00:00Z`);
  return `${WEEKDAY_LONG.format(moment)}, ${DAY.format(moment)} ${MONTH_LONG.format(moment)}`;
}

/** "Good morning", "Good afternoon" or "Good evening" for the hour now in the company's time zone. */
export function greeting(now: Date, timeZone: string): string {
  const hour = Number(new Intl.DateTimeFormat(DATE_LOCALE, { hour: "numeric", hourCycle: "h23", timeZone }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "Mon" for a YYYY-MM-DD date: the column heads of a week strip. */
export function formatWeekday(isoDate: string): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  return WEEKDAY_SHORT.format(new Date(`${isoDate}T00:00:00Z`));
}

/**
 * A clock time, such as "18:45", in the viewer's own time: the time on Biscuit's chat messages. A
 * 24-hour clock in the app's locale, like every other time in the app (owner's pass, 5 Dec 2026).
 */
export function formatClockTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString(DATE_LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}
