"use client";

import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { formatNumber } from "@/components/ui/format";

/** "16 left of 18": the number that sits beside a meter. */
export function leftOfText(left: number, allocated: number): string {
  return `${formatNumber(left)} left of ${formatNumber(allocated)}`;
}

/**
 * One leave type's year as a meter on a light track: days left (solid accent), days waiting for a
 * decision (accent stripes, so it never relies on colour alone) and days used (slate, 3:1 or more
 * against both the track and the page). Widths follow the days; a part at zero draws nothing. With
 * `showNumber` the words "16 left of 18" sit beside it; hovering names all three parts.
 * `size="small"` is one row of a list (an approval row).
 */
export function LeaveMeter({
  name,
  allocated,
  used,
  pending,
  showNumber = false,
  size = "default",
}: {
  name: string;
  allocated: number;
  used: number;
  pending: number;
  showNumber?: boolean;
  size?: "default" | "small";
}) {
  const left = Math.max(0, allocated - used - pending);
  const summary = `${name}: ${formatNumber(left)} left, ${formatNumber(pending)} waiting, ${formatNumber(used)} used, of ${formatNumber(allocated)}`;
  const meter = (
    <Tooltip content={summary}>
      <div
        role="img"
        aria-label={summary}
        tabIndex={0}
        className={`flex w-full gap-[2px] overflow-hidden rounded-full outline-offset-2 ${size === "small" ? "h-1.5 min-w-16" : "h-2"}`}
        style={{ backgroundColor: METER.track }}
      >
        {/* Each part grows by its days, so the 2px gaps never push the bar past its width. */}
        {(
          [
            [left, METER.left],
            [pending, METER.pending],
            [used, METER.used],
          ] as const
        ).map(([days, color], i) =>
          days > 0 ? (
            <span key={i} className="block h-full rounded-full" style={{ flex: `${days} 1 0`, background: color }} />
          ) : null,
        )}
      </div>
    </Tooltip>
  );
  if (!showNumber) return meter;
  return (
    <HStack gap={3} vAlign="center">
      <span className="min-w-0 flex-1">{meter}</span>
      {/* A fixed slot, so every bar in a list is the same length. */}
      <span className="w-32 shrink-0 text-right">
        <Text hasTabularNumbers>{leftOfText(left, allocated)}</Text>
      </span>
    </HStack>
  );
}

/**
 * The meter's colours (checked with the dataviz contrast formula against the page, white, and the
 * track): the used step is 4.5:1 on the page and 3.7:1 on the track; the track is 1.2:1 on the
 * page, which is fine because it is only the empty space and the used step carries the figure.
 * Waiting days are stripes of the accent, a pattern as well as a colour.
 */
export const METER = {
  track: "#e4e8f1",
  left: "var(--color-accent)",
  pending: "repeating-linear-gradient(135deg, var(--color-accent) 0 2px, #e4e8f1 2px 4px)",
  used: "#6b7690",
};

/** The key under a list of meters: what each step means. 13 px, exported so My leave can show it. */
export function LeaveMeterKey() {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      {(
        [
          ["Left", METER.left],
          ["Waiting", METER.pending],
          ["Used", METER.used],
        ] as const
      ).map(([label, color]) => (
        <HStack key={label} gap={1} vAlign="center">
          <span aria-hidden="true" className="inline-block size-3 rounded-full" style={{ background: color }} />
          <Text type="supporting">
            {label}
          </Text>
        </HStack>
      ))}
    </HStack>
  );
}
