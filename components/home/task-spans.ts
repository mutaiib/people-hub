import { addDays } from "@/lib/domain/dates";

export type SpanKey = "overdue" | "week" | "next" | "month" | "later";

export const SPAN_KEYS: SpanKey[] = ["overdue", "week", "next", "month", "later"];

/** The last day (Sunday) of the week that holds `date` (weeks run Monday to Sunday). */
export function weekEnd(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(date, day === 0 ? 0 : 7 - day);
}

/** The span one due date falls in. Every date falls in exactly one, so no task is counted and unreachable. */
export function spanOf(dueDate: string, today: string): SpanKey {
  const thisWeekEnd = weekEnd(today);
  const nextWeekEnd = addDays(thisWeekEnd, 7);
  if (dueDate < today) return "overdue";
  if (dueDate <= thisWeekEnd) return "week";
  if (dueDate <= nextWeekEnd) return "next";
  if (dueDate <= addDays(today, 31)) return "month";
  return "later";
}

/** The tasks by span. The counts always add up to the number of tasks. */
export function splitTasks<T extends { dueDate: string }>(tasks: T[], today: string): Record<SpanKey, T[]> {
  const groups: Record<SpanKey, T[]> = { overdue: [], week: [], next: [], month: [], later: [] };
  for (const task of tasks) groups[spanOf(task.dueDate, today)].push(task);
  return groups;
}

/** The span a switch opens on: the one in the address when it has tasks, else the first with tasks. */
export function pickSpan(groups: Record<SpanKey, unknown[]>, wanted: string | undefined): SpanKey {
  const first = SPAN_KEYS.find((key) => groups[key].length > 0) ?? "week";
  const asked = SPAN_KEYS.find((key) => key === wanted);
  return asked && groups[asked].length > 0 ? asked : first;
}
