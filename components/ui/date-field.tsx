"use client";

import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { formatDate } from "@/components/ui/format";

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
  // DateInput passes `name` on to its input, but its props type leaves form attributes out.
  const formName = { name };
  return (
    <DateInput
      label={label}
      description={description}
      {...formName}
      presentation="adaptive-bottom-sheet"
      weekStartsOn="mon"
      format={formatDate}
      value={(value || undefined) as ISODateString | undefined}
      onChange={(next) => onChange(next ?? "")}
      min={min as ISODateString | undefined}
      max={max as ISODateString | undefined}
      status={status}
      width={width}
    />
  );
}
