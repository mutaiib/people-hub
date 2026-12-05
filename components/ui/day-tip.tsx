"use client";

import { Tooltip } from "@astryxdesign/core/Tooltip";

/**
 * One day of a calendar or a strip, with a tip of what happens on it (Story 11 check 33): the date,
 * then each line. It opens on hover, on keyboard focus and on a tap. A day with something on it is a
 * tab stop whose name is the tip's words; an empty day shows its tip on hover only. The tip floats
 * in its own layer, so nothing in the page moves.
 */
export function DayTip({
  lines,
  isFocusable,
  className,
  children,
}: {
  /** The full date first, then what happens: "Thu 24 Dec", "Asha Mishra · approved". */
  lines: string[];
  isFocusable: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Tooltip
      content={
        <span className="flex flex-col">
          {lines.map((line, i) => (
            <span key={i} className={i === 0 ? "font-semibold" : undefined}>
              {line}
            </span>
          ))}
        </span>
      }
      touchTrigger="tap"
    >
      <div
        role="img"
        aria-label={isFocusable ? lines.join(". ") : undefined}
        aria-hidden={isFocusable ? undefined : true}
        tabIndex={isFocusable ? 0 : undefined}
        className={`${className ?? ""} outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]`}
      >
        {children}
      </div>
    </Tooltip>
  );
}
