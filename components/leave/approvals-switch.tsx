"use client";

import { useRouter } from "next/navigation";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";

/** HR's two lists, side by side: "For you" and "All waiting". The choice is the ?show=all address. */
export function ApprovalsSwitch({ value, labels }: { value: "mine" | "all"; labels: { mine: string; all: string; name: string } }) {
  const router = useRouter();
  return (
    <SegmentedControl
      label={labels.name}
      value={value}
      onChange={(next) => router.push(next === "all" ? "/approvals?show=all" : "/approvals")}
    >
      <SegmentedControlItem value="mine" label={labels.mine} />
      <SegmentedControlItem value="all" label={labels.all} />
    </SegmentedControl>
  );
}
