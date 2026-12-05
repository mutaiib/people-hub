"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { VOCAB } from "@/components/ui/text";
import { DateInput } from "@astryxdesign/core/DateInput";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { DATE_LOCALE, formatDate } from "@/components/ui/format";
import { isCalendarDate } from "@/lib/domain/dates";

/** What the calendar marks: weekends dimmed, and holidays and booked days given a dot and a spoken label. */
export type DateMarks = {
  weekends?: boolean;
  /** Holidays by date (YYYY-MM-DD), with the name. */
  holidays?: Record<string, string>;
  /** Days the person already has leave on, by date, with a short label. */
  booked?: Record<string, string>;
  /** Days after `after` can't be picked (the field's `max`); each says why, in `label`. */
  limit?: { after: string; label: string };
};

export type DayMark = { kinds: ("weekend" | "holiday" | "booked" | "limit")[]; spoken: string };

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
    spoken.push(booked);
  }
  if (marks.limit && date > marks.limit.after) {
    kinds.push("limit");
    spoken.push(marks.limit.label);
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
  /** Days after `limit.after` can't be picked (pass the same date as `max`); each says why. */
  limit?: { after: string; label: string };
  /** The id of a line that describes the field, such as the days left over the dates. */
  describedBy?: string;
};

/** A calendar's Date (local midnight) as YYYY-MM-DD. */
function localIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** The day buttons of this field's own calendar: inside the field, or in the popup its input controls. */
function ownDays(field: HTMLElement | null): HTMLElement[] {
  if (!field) return [];
  const popupId = field.querySelector("[aria-controls]")?.getAttribute("aria-controls");
  const popup = popupId ? document.getElementById(popupId) : null;
  const days = [...field.querySelectorAll<HTMLElement>("button[data-date]")];
  if (popup && !field.contains(popup)) days.push(...popup.querySelectorAll<HTMLElement>("button[data-date]"));
  return days;
}

/**
 * Decorates the day buttons (`button[data-date]`) of this field's calendar with the marks, as the
 * calendar opens and as the month changes. Astryx's calendar has no per-day hook, so this sets
 * `data-ph-mark` (the dot and dimming come from `app/globals.css`) and adds the words to the
 * button's accessible name. Only this field's calendar, so two fields can mark different days.
 */
function useCalendarMarks(field: React.RefObject<HTMLElement | null>, given: DateMarks | undefined, limitAfter?: string, limitLabel?: string) {
  useEffect(() => {
    if (!given) return;
    const marks: DateMarks = limitAfter && limitLabel ? { ...given, limit: { after: limitAfter, label: limitLabel } } : given;
    const apply = () => {
      ownDays(field.current).forEach((button) => {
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
        const hint = [marks.holidays?.[date], marks.booked?.[date], kinds.includes("limit") ? marks.limit?.label : undefined]
          .filter(Boolean)
          .join(", ");
        if (hint) button.title = hint;
        else button.removeAttribute("title");
      });
    };
    const watcher = new MutationObserver(apply);
    watcher.observe(document.body, { childList: true, subtree: true });
    apply();
    return () => watcher.disconnect();
  }, [field, given, limitAfter, limitLabel]);
}

/**
 * Gives a date input the app's locale, so typed text reads day first: "07/12/2026" is 7 December,
 * in every date field (006 Story 12 check 21). Without it the input reads month first.
 */
export function DateLocale({ children }: { children: React.ReactNode }) {
  return <InternationalizationProvider locale={DATE_LOCALE}>{children}</InternationalizationProvider>;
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
  limit,
  describedBy,
}: Props) {
  const field = useRef<HTMLDivElement>(null);
  useCalendarMarks(field, marks, limit?.after, limit?.label);
  // Days the person already has leave on can't be picked (006 Story 12 check 28): the calendar
  // turns them off, and their name says "your leave". The server's overlap check is unchanged.
  const booked = marks?.booked;
  const constraints = useMemo(
    () => (booked && Object.keys(booked).length > 0 ? [(date: Date) => booked[localIso(date)] === undefined] : undefined),
    [booked],
  );
  // The form posts the date as YYYY-MM-DD from a hidden input. DateInput's own text input shows
  // the date as words ("29 December 2026"), so it takes no name: the server would get the words.
  return (
    <div ref={field} className="contents">
      <input type="hidden" name={name} value={value} />
      <DateLocale>
        <DateInput
          aria-describedby={describedBy}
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
          dateConstraints={constraints}
          status={status}
          width={width}
        />
      </DateLocale>
    </div>
  );
}
