// The assistant's date rules (contracts/assistant.md §10; spec FR-063, FR-064). The server, not
// the AI, chooses the year of a date and its weekday.
// Pure: no database, no clock, no network. `today` always comes in as YYYY-MM-DD text, and the
// calendar is stepped through in UTC, so no time zone shifts a date.

import { isCalendarDate } from "@/lib/domain/dates";

export type DateChoice =
  | { ok: true; date: string; year: number; yearChosenBy: "question" | "server" }
  | { ok: false }; // no such date

export type Weekday =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

// Index = getUTCDay(): 0 is Sunday.
const WEEKDAYS: readonly Weekday[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// With no year, this year and the next 8 are tried: enough for 29 February, also across 2100.
const YEARS_AHEAD = 8;

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

function dateText(year: number, month: number, day: number): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

function yearOfToday(today: string): number {
  return Number(today.slice(0, 4));
}

/**
 * The date asked for. With a year: that date if it is real, even when it has passed. With no
 * year: the first of this year and the next 8 in which the date is real and is today or later
 * (today counts as still to come). No such date → not ok.
 */
export function chooseDate(input: {
  today: string;
  year: number | null;
  month: number;
  day: number;
}): DateChoice {
  const { today, year, month, day } = input;

  if (year !== null) {
    const date = dateText(year, month, day);
    return isCalendarDate(date) ? { ok: true, date, year, yearChosenBy: "question" } : { ok: false };
  }

  const first = yearOfToday(today);
  for (let candidate = first; candidate <= first + YEARS_AHEAD; candidate++) {
    const date = dateText(candidate, month, day);
    // YYYY-MM-DD text sorts in date order.
    if (isCalendarDate(date) && date >= today) {
      return { ok: true, date, year: candidate, yearChosenBy: "server" };
    }
  }
  return { ok: false };
}

/** The year of a month asked for: the month we are in is this year's, an ended month next year's. */
export function chooseMonthYear(input: {
  today: string;
  year: number | null;
  month: number;
}): { year: number; yearChosenBy: "question" | "server" } {
  const { today, year, month } = input;
  if (year !== null) return { year, yearChosenBy: "question" };

  const thisYear = yearOfToday(today);
  const thisMonth = Number(today.slice(5, 7));
  return { year: month >= thisMonth ? thisYear : thisYear + 1, yearChosenBy: "server" };
}

/** The weekday of a YYYY-MM-DD date, worked out in UTC. */
export function weekdayOf(date: string): Weekday {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

/** True on a Saturday or a Sunday. */
export function isWeekend(date: string): boolean {
  const weekday = weekdayOf(date);
  return weekday === "Saturday" || weekday === "Sunday";
}
