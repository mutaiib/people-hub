import type { CalendarNav } from "@/components/ui/leave-calendar";
import { monthOf, type Month } from "@/lib/domain/off-month";

/** Address parts that belong to one moment, such as a notice: a month change leaves them out. */
const ONE_TIME = new Set(["notice", "request", "approved", "refused", "why", "date", "n"]);

/**
 * The month a calendar shows: `?month=YYYY-MM` when it is one the app shows leave for (this year and
 * next), else this month.
 */
export function calendarMonth(value: string | string[] | undefined, today: string): Month {
  return (typeof value === "string" ? monthOf(value, today) : null) ?? monthOf(today.slice(0, 7), today)!;
}

/** Moves a month key (YYYY-MM) by `n` months. */
export function shiftMonthKey(key: string, n: number): string {
  const index = Number(key.slice(0, 4)) * 12 + (Number(key.slice(5, 7)) - 1) + n;
  const year = Math.floor(index / 12);
  return `${year}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** What the calendar needs to build an address for any month: the page, its kept filters and today. */
export type CalendarBase = { path: string; query: [string, string][]; today: string };

/** The address of the same page showing month `key`; this month has no `month`. Undefined when the app can't show that month. */
export function monthHref(base: CalendarBase, key: string): string | undefined {
  if (!monthOf(key, base.today)) return undefined;
  const query = new URLSearchParams(base.query);
  if (key !== base.today.slice(0, 7)) query.set("month", key);
  const text = query.toString();
  return text ? `${base.path}?${text}` : base.path;
}

/**
 * Previous, This month and Next for a calendar on `path`: the same address with another `month`,
 * keeping the view and filters and dropping one-time parts. A month the app can't show has none.
 */
export function calendarNav(path: string, params: Record<string, string | string[] | undefined>, month: Month, today: string): CalendarNav {
  const currentKey = today.slice(0, 7);
  const query: [string, string][] = [];
  for (const [name, value] of Object.entries(params)) {
    if (typeof value === "string" && name !== "month" && !ONE_TIME.has(name)) query.push([name, value]);
  }
  const base: CalendarBase = { path, query, today };
  return {
    previous: monthHref(base, shiftMonthKey(month.key, -1)),
    current: month.key === currentKey ? undefined : monthHref(base, currentKey),
    next: monthHref(base, shiftMonthKey(month.key, 1)),
    base,
  };
}
