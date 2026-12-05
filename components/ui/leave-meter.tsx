"use client";

import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { formatNumber } from "@/components/ui/format";

/**
 * One leave type's year as a meter: days left (solid accent), days pending a decision (a
 * lighter step of the accent) and days used (the lightest step, the track). Widths follow the
 * days; a part at zero draws nothing. The numbers beside it carry the values, and hovering the
 * bar names all three, so colour is never the only way to read it.
 */
export function LeaveMeter({
  name,
  allocated,
  used,
  pending,
}: {
  name: string;
  allocated: number;
  used: number;
  pending: number;
}) {
  const left = Math.max(0, allocated - used - pending);
  const summary = `${name}: ${formatNumber(left)} left, ${formatNumber(pending)} pending, ${formatNumber(used)} used, of ${formatNumber(allocated)}`;
  return (
    <Tooltip content={summary}>
      <div
        role="img"
        aria-label={summary}
        tabIndex={0}
        className="flex h-2 w-full gap-[2px] rounded-full outline-offset-2"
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
            <span
              key={i}
              className="block h-full rounded-full"
              style={{ flex: `${days} 1 0`, backgroundColor: color }}
            />
          ) : null,
        )}
      </div>
    </Tooltip>
  );
}

/** The meter's three steps of the one accent ramp (dataviz: a meter's track is a lighter step of the same hue). */
export const METER = {
  left: "var(--color-accent)",
  pending: "color-mix(in oklab, var(--color-accent) 45%, white)",
  used: "color-mix(in oklab, var(--color-accent) 22%, white)",
};

/** The key under a list of meters: what each step means. */
export function LeaveMeterKey() {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      {(
        [
          ["Left", METER.left],
          ["Pending", METER.pending],
          ["Used", METER.used],
        ] as const
      ).map(([label, color]) => (
        <HStack key={label} gap={1} vAlign="center">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full"
            style={{ backgroundColor: color }}
          />
          <Text type="supporting" size="sm">
            {label}
          </Text>
        </HStack>
      ))}
    </HStack>
  );
}
