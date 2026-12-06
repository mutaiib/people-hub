import { formatShortDate } from "@/components/ui/format";
import { CALENDAR_TEXT } from "@/components/ui/text";

/** What happens on one day, for its tip and its accessible name. */
export type DayFacts = {
  holiday?: string | null;
  weekend: boolean;
  entries: readonly { label: string; halfDay: boolean; waiting: boolean }[];
};

/**
 * The lines of a day's tip (Story 11 check 33): the date ("Thu 24 Dec"), then the holiday, then each
 * entry with its status words. With nothing on it: "Weekend" or, on a calendar of people, "No one
 * off"; one person's own calendar says only the date (owner audit, 6 Dec 2026). Pure: it reads only
 * what it is given.
 */
export function dayLines(date: string, today: string, day: DayFacts, { people = true }: { people?: boolean } = {}): string[] {
  const lines = [formatShortDate(date, today)];
  if (day.holiday) lines.push(day.holiday);
  for (const e of day.entries) lines.push(CALENDAR_TEXT.entry(e.label, e.halfDay, e.waiting));
  if (lines.length === 1 && day.weekend) lines.push(CALENDAR_TEXT.weekend);
  else if (lines.length === 1 && people) lines.push(CALENDAR_TEXT.nobody);
  return lines;
}
