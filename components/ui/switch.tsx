"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { playCountIn } from "@/components/ui/animated-count";
import { withoutOneTime } from "@/components/ui/one-time";
import { useViewChange } from "@/components/ui/view-change";

export type SwitchChoice = {
  value: string;
  label: string;
  /** Shown in the label ("For you · 0"), in tabular figures, so a change in count moves nothing. */
  count?: number;
  /** Greyed and not pickable, such as a span with nothing in it. */
  isDisabled?: boolean;
};

type Props = {
  /** What the switch chooses, for a screen reader ("Approvals shown"). */
  label: string;
  /** The page-address parameter that holds the choice, such as `tab` or `year`. */
  param: string;
  /** The choice that needs no parameter in the address. */
  defaultValue: string;
  /** The choice now in use, read by the server from the address. */
  value: string;
  choices: SwitchChoice[];
  size?: "sm" | "md";
  /** Other address parameters to drop when the choice changes, such as `page`. */
  resets?: string[];
  /** A choice kept outside the address (such as Biscuit's look on this device): called instead of changing the address. */
  onPick?: (value: string) => void;
  /** The PendingRegion this switch drives, which dims while the new view loads (check 35). */
  region?: string;
};

/**
 * The one switch of the app. Each choice writes its value to the page address, so Back and a shared
 * link return to it, and the page keeps its scroll place. A change of view drops the one-time
 * parameters (ONE_TIME_PARAMS), so an old message never shows again. The count sits in the label. Items are
 * 32 px tall or more (see `.ph-switch` in `app/globals.css`).
 */
export function Switch({ label, param, defaultValue, value, choices, size = "md", resets = [], onPick, region }: Props) {
  const { go: change } = useViewChange(region);
  const pathname = usePathname();
  const params = useSearchParams();
  // Shows the pick at once while the page loads; the address wins again when it arrives.
  const [picked, setPicked] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setPicked(value);
  }

  // A count that changes (after an approval, say) eases its label in, like every count (check 36).
  const box = useRef<HTMLDivElement>(null);
  const counts = useRef(new Map(choices.map((choice) => [choice.value, choice.count])));
  useEffect(() => {
    for (const choice of choices) {
      const before = counts.current.get(choice.value);
      if (before !== undefined && choice.count !== undefined && before !== choice.count) {
        playCountIn(box.current?.querySelector(`[data-value="${CSS.escape(choice.value)}"] [data-astryx-segment-title]`) ?? null);
      }
      counts.current.set(choice.value, choice.count);
    }
  }, [choices]);

  const go = (next: string) => {
    setPicked(next);
    if (onPick) {
      onPick(next);
      return;
    }
    const query = withoutOneTime(params);
    for (const name of resets) query.delete(name);
    if (next === defaultValue) query.delete(param);
    else query.set(param, next);
    const text = query.toString();
    change(text ? `${pathname}?${text}` : pathname, { scroll: false });
  };

  return (
    <div ref={box} className="ph-switch">
      <SegmentedControl label={label} size={size} value={picked} onChange={go}>
        {choices.map((choice) => (
          <SegmentedControlItem
            key={choice.value}
            value={choice.value}
            label={choice.count === undefined ? choice.label : `${choice.label} · ${choice.count}`}
            isDisabled={choice.isDisabled}
          />
        ))}
      </SegmentedControl>
    </div>
  );
}
