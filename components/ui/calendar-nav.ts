import type { CalendarNav } from "@/components/ui/leave-calendar";
import { addDays } from "@/lib/domain/dates";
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

/**
 * Previous, This month and Next for a calendar on `path`: the same address with another `month`,
 * keeping the view and filters and dropping one-time parts. A month the app can't show has none.
 */
export function calendarNav(path: string, params: Record<string, string | string[] | undefined>, month: Month, today: string): CalendarNav {
  const currentKey = today.slice(0, 7);
  const href = (key: string) => {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) {
      if (typeof value === "string" && name !== "month" && !ONE_TIME.has(name)) query.set(name, value);
    }
    if (key !== currentKey) query.set("month", key);
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };
  const previousKey = addDays(month.start, -1).slice(0, 7);
  const nextKey = addDays(month.end, 1).slice(0, 7);
  return {
    previous: monthOf(previousKey, today) ? href(previousKey) : undefined,
    current: month.key === currentKey ? undefined : href(currentKey),
    next: monthOf(nextKey, today) ? href(nextKey) : undefined,
  };
}
