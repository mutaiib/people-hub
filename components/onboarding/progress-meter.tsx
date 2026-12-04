import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { percentText } from "@/components/onboarding/text";

/**
 * A thin bar filled to `percent`%, as decoration: it is hidden from screen readers, and the text
 * beside it carries the value (research.md 8). Nothing when there is no percentage.
 */
export function ProgressMeter({ percent }: { percent: number | null }) {
  if (percent === null) return null;
  return (
    <div aria-hidden="true" className="w-32 shrink-0">
      <ProgressBar label={percentText(percent)} isLabelHidden value={percent} variant="accent" />
    </div>
  );
}
