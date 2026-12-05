import { addDays } from "@/lib/domain/dates";

/** Home's My tasks has two views (006 Story 11 check 38). A late task shows in This week. */
export type SpanKey = "week" | "next";

export const SPAN_KEYS: SpanKey[] = ["week", "next"];

/** The last day (Sunday) of the week that holds `date` (weeks run Monday to Sunday). */
export function weekEnd(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(date, day === 0 ? 0 : 7 - day);
}

/** The view one due date falls in: This week (late tasks too), Next week, or null when it is further off. */
export function spanOf(dueDate: string, today: string): SpanKey | null {
  const thisWeekEnd = weekEnd(today);
  if (dueDate <= thisWeekEnd) return "week";
  if (dueDate <= addDays(thisWeekEnd, 7)) return "next";
  return null;
}

/** The tasks by view. Tasks due after next week are in neither. */
export function splitTasks<T extends { dueDate: string }>(tasks: T[], today: string): Record<SpanKey, T[]> {
  const groups: Record<SpanKey, T[]> = { week: [], next: [] };
  for (const task of tasks) {
    const span = spanOf(task.dueDate, today);
    if (span) groups[span].push(task);
  }
  return groups;
}

/** The view a switch opens on: the one in the address, else This week. */
export function pickSpan(wanted: string | undefined, fallback: SpanKey = "week"): SpanKey {
  return SPAN_KEYS.find((key) => key === wanted) ?? fallback;
}
