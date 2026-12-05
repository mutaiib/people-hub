"use client";

import { useEffect } from "react";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { VOCAB } from "@/components/ui/text";
import { DateInput } from "@astryxdesign/core/DateInput";
import { formatDate } from "@/components/ui/format";
import { isCalendarDate } from "@/lib/domain/dates";

/** What the calendar marks: weekends dimmed, and holidays and booked days given a dot and a spoken label. */
export type DateMarks = {
  weekends?: boolean;
  /** Holidays by date (YYYY-MM-DD), with the name. */
  holidays?: Record<string, string>;
  /** Days the person already has leave on, by date, with a short label. */
  booked?: Record<string, string>;
};

export type DayMark = { kinds: ("weekend" | "holiday" | "booked")[]; spoken: string };

/** The marks for one day, and the words a screen reader gets for them. Never colour alone. */
export function dayMarks(date: string, marks: DateMarks): DayMark {
  const kinds: DayMark["kinds"] = [];
  const spoken: string[] = [];
  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
  const holiday = marks.holidays?.[date];
  const booked = marks.booked?.[date];
  if (marks.weekends && (dayOfWeek === 0 || dayOfWeek === 6)) {
    kinds.push("weekend");
    spoken.push("weekend");
  }
  if (holiday !== undefined) {
    kinds.push("holiday");
    spoken.push(`holiday, ${holiday}`);
  }
  if (booked !== undefined) {
    kinds.push("booked");
    spoken.push(`already booked, ${booked}`);
  }
  return { kinds, spoken: spoken.join(", ") };
}

type Props = {
  label: string;
  /** The form name the date posts under, as YYYY-MM-DD. */
  name: string;
  value: string;
  onChange: (next: string) => void;
  description?: string;
  /** The earliest and latest day that can be picked, as YYYY-MM-DD. Only what the server refuses. */
  min?: string;
  max?: string;
  status?: { type: "error"; message: string };
  width?: number | string;
  /** Weekends dimmed; holidays and booked days marked with a dot and a spoken label. */
  marks?: DateMarks;
};

/**
 * Decorates the calendar's day buttons (`button[data-date]`) with the marks, as the calendar opens
 * and as the month changes. Astryx's calendar has no per-day hook, so this sets `data-ph-mark` (the
 * dot and dimming come from `app/globals.css`) and adds the words to the button's accessible name.
 */
function useCalendarMarks(marks: DateMarks | undefined) {
  useEffect(() => {
    if (!marks) return;
    const apply = () => {
      document.querySelectorAll<HTMLElement>("button[data-date]").forEach((button) => {
        const date = button.dataset.date ?? "";
        const original = button.dataset.phLabel ?? button.getAttribute("aria-label") ?? "";
        button.dataset.phLabel = original;
        const { kinds, spoken } = dayMarks(date, marks);
        const next = kinds.join(" ");
        if (next) button.dataset.phMark = next;
        else delete button.dataset.phMark;
        const label = spoken ? `${original}, ${spoken}` : original;
        if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
        // A sighted person hovering over a marked day sees its name too (holiday, or "your leave").
        const hint = [marks.holidays?.[date], marks.booked?.[date]].filter(Boolean).join(", ");
        if (hint) button.title = hint;
        else button.removeAttribute("title");
      });
    };
    const watcher = new MutationObserver(apply);
    watcher.observe(document.body, { childList: true, subtree: true });
    apply();
    return () => watcher.disconnect();
  }, [marks]);
}

/**
 * The one date field of the app: always the app's own calendar (a popover on a desktop, a bottom
 * sheet on a phone), never the browser's. The week starts on Monday. The value is "" when empty.
 */
export function DateField({
  label,
  name,
  value,
  onChange,
  description,
  min,
  max,
  status,
  width,
  marks,
}: Props) {
  useCalendarMarks(marks);
  // The form posts the date as YYYY-MM-DD from a hidden input. DateInput's own text input shows
  // the date as words ("29 December 2026"), so it takes no name: the server would get the words.
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <DateInput
        label={label}
        description={description}
        placeholder={VOCAB.choose("a date")}
        presentation="adaptive-bottom-sheet"
        weekStartsOn="mon"
        format={formatDate}
        value={(isCalendarDate(value) ? value : undefined) as ISODateString | undefined}
        onChange={(next) => onChange(next ?? "")}
        min={min as ISODateString | undefined}
        max={max as ISODateString | undefined}
        status={status}
        width={width}
      />
    </>
  );
}
