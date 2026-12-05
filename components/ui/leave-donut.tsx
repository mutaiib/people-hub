"use client";

import { useId } from "react";
import { Text } from "@astryxdesign/core/Text";
import { formatNumber } from "@/components/ui/format";
import { METER } from "@/components/ui/leave-meter";

// Sizes (check 39): 72 px compact, 84 px in a narrow column, 96 px in a wide card.
// The ring is drawn once at 72 and scaled, so its stroke grows with it.
const SIZES = { md: 72, lg: 84, xl: 96 } as const;
const RING = SIZES.md;
const STROKE = 9;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** The space between two parts of the ring, as the meter keeps between its parts. */
const GAP = 2;

/** The legend's words and the hover tip on a ring (owner, 5 Dec: what the grey and stripes mean). */
export const DONUT_TEXT = {
  left: "Left",
  waiting: "Waiting for approval",
  waitingCount: (days: number) => `${formatNumber(days)} waiting`,
  used: "Used",
  tip: (name: string, left: number, pending: number, used: number, allocated: number) =>
    `${name}: ${formatNumber(left)} left, ${formatNumber(pending)} waiting, ${formatNumber(used)} used, of ${formatNumber(allocated)} days`,
} as const;

/** "Annual: 16 of 18 days left, 2 waiting": the spoken text of one ring. */
export function donutText(name: string, left: number, allocated: number, pending: number): string {
  const base = `${name}: ${formatNumber(left)} of ${formatNumber(allocated)} days left`;
  return pending > 0 ? `${base}, ${formatNumber(pending)} waiting` : base;
}

/**
 * Days left of one leave type as a small ring (72 px): the number of days left in the middle with
 * "left", the type's name under it. The ring shows days left (solid accent), waiting (accent
 * stripes, so it never relies on colour alone) and used (slate), in the colours of `LeaveMeter`.
 * The words carry every number, so the ring is a picture with a text alternative.
 */
export function LeaveDonut({ name, allocated, used, pending, size = "md" }: { name: string; allocated: number; used: number; pending: number; size?: keyof typeof SIZES }) {
  const SIZE = SIZES[size];
  const patternId = useId();
  const left = Math.max(0, allocated - used - pending);
  let offset = 0;
  const parts = (
    [
      [left, "solid"],
      [pending, "stripes"],
      [used, "used"],
    ] as const
  )
    .filter(([days]) => days > 0)
    .map(([days, kind]) => {
      const length = (days / allocated) * CIRCUMFERENCE;
      const part = { kind, length, offset };
      offset += length;
      return part;
    });
  const id = patternId.replace(/:/g, "");
  return (
    <div className="flex shrink-0 flex-col items-center gap-2" style={{ width: SIZE }} role="img" aria-label={donutText(name, left, allocated, pending)} title={DONUT_TEXT.tip(name, left, pending, used, allocated)}>
      <div className="relative" style={{ width: SIZE, height: SIZE }} aria-hidden="true">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${RING} ${RING}`} className="-rotate-90">
          <defs>
            <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="4" fill={METER.track} />
              <rect width="2" height="4" fill="var(--color-accent)" />
            </pattern>
          </defs>
          <circle cx={RING / 2} cy={RING / 2} r={RADIUS} fill="none" stroke={METER.track} strokeWidth={STROKE} />
          {parts.map((part) => (
            <circle
              key={part.kind}
              className="ph-ring-fill"
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              fill="none"
              stroke={part.kind === "stripes" ? `url(#${id})` : part.kind === "used" ? METER.used : METER.left}
              strokeWidth={STROKE}
              strokeDasharray={`${Math.max(part.length - (parts.length > 1 ? GAP : 0), 0.5)} ${CIRCUMFERENCE}`}
              strokeDashoffset={-part.offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <Text weight="semibold" hasTabularNumbers size={size === "md" ? undefined : "lg"}>
            {formatNumber(left)}
          </Text>
          <Text type="supporting">left</Text>
        </div>
      </div>
      <Text type="supporting" weight="medium">
        {name}
      </Text>
      {/* On a phone, where the key under the rings is dropped, the striped part says itself (Story 12 check 11). */}
      {pending > 0 ? (
        <Text type="supporting" hasTabularNumbers className="-mt-1.5 md:hidden">
          {DONUT_TEXT.waitingCount(pending)}
        </Text>
      ) : null}
    </div>
  );
}

/**
 * The key under a row of rings: a swatch and a word for each kind that shows, so the grey part and
 * the stripes explain themselves. The rings' own labels already say every number, so it is hidden
 * from screen readers.
 */
export function DonutLegend({ hasWaiting, hasUsed }: { hasWaiting: boolean; hasUsed: boolean }) {
  const patternId = useId().replace(/:/g, "");
  if (!hasWaiting && !hasUsed) return null;
  const swatch = (fill: string) => (
    <svg width="10" height="10" viewBox="0 0 10 10" className="shrink-0">
      <rect width="10" height="10" rx="3" fill={fill} />
    </svg>
  );
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-hidden="true">
      <li className="flex items-center gap-1.5">{swatch(METER.left)}<Text type="supporting">{DONUT_TEXT.left}</Text></li>
      {hasWaiting ? (
        <li className="flex items-center gap-1.5">
          <svg width="10" height="10" viewBox="0 0 10 10" className="shrink-0">
            <defs>
              <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="4" height="4" fill={METER.track} />
                <rect width="2" height="4" fill="var(--color-accent)" />
              </pattern>
            </defs>
            <rect width="10" height="10" rx="3" fill={`url(#${patternId})`} />
          </svg>
          <Text type="supporting">{DONUT_TEXT.waiting}</Text>
        </li>
      ) : null}
      {hasUsed ? <li className="flex items-center gap-1.5">{swatch(METER.used)}<Text type="supporting">{DONUT_TEXT.used}</Text></li> : null}
    </ul>
  );
}
