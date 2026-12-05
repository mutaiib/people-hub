"use client";

import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { formatDate } from "@/components/ui/format";
import { isCalendarDate } from "@/lib/domain/dates";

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
};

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
}: Props) {
  // The form posts the date as YYYY-MM-DD from a hidden input. DateInput's own text input shows
  // the date as words ("29 December 2026"), so it takes no name: the server would get the words.
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <DateInput
        label={label}
        description={description}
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
