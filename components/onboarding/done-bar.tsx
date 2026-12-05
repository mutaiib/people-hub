"use client";

import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { CHECKLIST_TEXT, doneOfText } from "@/components/onboarding/text";

/** The checklist's progress bar. A screen reader hears its name and "5 of 8 done", not a percent. */
export function DoneBar({ done, total }: { done: number; total: number }) {
  return (
    <ProgressBar
      label={CHECKLIST_TEXT.progressLabel}
      isLabelHidden
      value={done}
      max={Math.max(total, 1)}
      formatValueLabel={(value, max) => doneOfText(value, total > 0 ? max : 0)}
      variant="accent"
    />
  );
}
