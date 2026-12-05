"use client";

import { useRef } from "react";

/**
 * The days of a calendar as one tab stop (006 Story 11 check 38). Tab enters the grid once, on the
 * day that has `tabIndex` 0; the arrow keys move a day (left, right) or a week (up, down), Home and
 * End go to the first and last day of the month. A day takes focus where it is, so its tip shows on
 * focus. Days are the elements with `data-day`.
 */
export function RovingGrid({ className, children }: { className?: string; children: React.ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);
  const days = () => [...(grid.current?.querySelectorAll<HTMLElement>("[data-day]") ?? [])];
  const focusDay = (target: HTMLElement) => {
    for (const day of days()) day.tabIndex = day === target ? 0 : -1;
    target.focus();
  };
  const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

  return (
    <div
      ref={grid}
      className={className}
      onFocus={(event) => {
        // A click or a Tab onto a day makes it the stop.
        const day = (event.target as HTMLElement).closest<HTMLElement>("[data-day]");
        if (day) for (const other of days()) other.tabIndex = other === day ? 0 : -1;
      }}
      onKeyDown={(event) => {
        const all = days();
        const at = all.indexOf(event.target as HTMLElement);
        if (at < 0) return;
        const next = event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : at + (step[event.key] ?? NaN);
        if (Number.isNaN(next)) return;
        event.preventDefault();
        const target = all[Math.min(all.length - 1, Math.max(0, next))];
        if (target) focusDay(target);
      }}
    >
      {children}
    </div>
  );
}
