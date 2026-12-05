"use client";

import { useId } from "react";
import { Text } from "@astryxdesign/core/Text";
import { formatNumber } from "@/components/ui/format";
import { METER } from "@/components/ui/leave-meter";

const SIZE = 72;
const STROKE = 9;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** The space between two parts of the ring, as the meter keeps between its parts. */
const GAP = 2;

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
export function LeaveDonut({ name, allocated, used, pending }: { name: string; allocated: number; used: number; pending: number }) {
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
    <div className="flex w-[72px] shrink-0 flex-col items-center gap-1" role="img" aria-label={donutText(name, left, allocated, pending)}>
      <div className="relative" style={{ width: SIZE, height: SIZE }} aria-hidden="true">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90">
          <defs>
            <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="4" fill={METER.track} />
              <rect width="2" height="4" fill="var(--color-accent)" />
            </pattern>
          </defs>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={METER.track} strokeWidth={STROKE} />
          {parts.map((part) => (
            <circle
              key={part.kind}
              className="ph-ring-fill"
              cx={SIZE / 2}
              cy={SIZE / 2}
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
          <Text weight="semibold" hasTabularNumbers>
            {formatNumber(left)}
          </Text>
          <Text type="supporting">left</Text>
        </div>
      </div>
      <Text type="supporting" weight="medium">
        {name}
      </Text>
    </div>
  );
}
