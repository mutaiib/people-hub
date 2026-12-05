"use client";

import { useId } from "react";

// Biscuit's eyes (006 check 39), shared by both looks: a big iris and a pupil that dilates, a big
// and a small highlight, a wet shine along the lower lid, upper and lower lids for a blink, a
// squint and a sleepy look, and a brow. The lids are the face's own colour, cut to the eye's shape,
// so closing them never changes the eye's size. app/globals.css moves the parts by their classes.

type Props = {
  cx: number;
  cy: number;
  side: "l" | "r";
  /** The eye's half width; its height is a little more. */
  size: number;
  /** The colour around the eye, for the lids. */
  lid: string;
  /** A white around the iris (the orb's eyes) or none (the pup's dark eyes). */
  hasWhite?: boolean;
  brow?: string;
  ink?: string;
};

const IRIS = "#3A2620";
const IRIS_ORB = "#2A1C3A";
const IRIS_GLOW = "#6A548E";
const DARK = "#1A120E";
const SHEEN = "#9CC0FF";

export function PetEye({ cx, cy, side, size, lid, hasWhite = false, brow, ink }: Props) {
  const clip = `pet-eye-${side}-${useId().replace(/:/g, "")}`;
  const rx = size;
  const ry = size * 1.12;
  const iris = hasWhite ? size * 0.92 : size * 0.84;
  return (
    <g className={`pet-eye pet-eye-${side}`}>
      <defs>
        <clipPath id={clip}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={hasWhite ? "#FBFCFF" : DARK} />
        <g className="pet-pupil">
          <ellipse cx={cx} cy={cy + size * 0.12} rx={iris} ry={iris * 1.12} fill={hasWhite ? IRIS_ORB : IRIS} />
          <ellipse cx={cx} cy={cy + size * 0.5} rx={iris * 0.72} ry={iris * 0.5} fill={hasWhite ? IRIS_GLOW : "#6B4430"} opacity="0.55" />
          <ellipse className="pet-pupil-core" cx={cx} cy={cy + size * 0.16} rx={iris * 0.5} ry={iris * 0.58} fill={DARK} />
          <ellipse cx={cx - size * 0.05} cy={cy + size * 0.62} rx={iris * 0.8} ry={size * 0.28} fill={SHEEN} opacity="0.42" />
          <circle cx={cx + size * 0.32} cy={cy - size * 0.36} r={size * 0.42} fill="#fff" />
          <circle cx={cx - size * 0.36} cy={cy + size * 0.4} r={size * 0.2} fill="#fff" opacity="0.95" />
          <circle cx={cx + size * 0.5} cy={cy + size * 0.3} r={size * 0.08} fill="#fff" opacity="0.8" />
        </g>
        {/* The lids: the upper one comes down for a blink or a sleepy look, the lower one rises for a squint. */}
        {/* Round lids that wait just outside the eye and slide in, so a closing lid has a soft curved edge. */}
        <ellipse className="pet-lid-up" cx={cx} cy={cy - ry * 2.2} rx={rx * 1.5} ry={ry * 1.2} fill={lid} />
        <ellipse className="pet-lid-down" cx={cx} cy={cy + ry * 2.2} rx={rx * 1.5} ry={ry * 1.2} fill={lid} />
      </g>
      {/* Closed for a nap: a soft lash line. */}
      <path
        className="pet-closed"
        d={`M${cx - rx * 0.85} ${cy + ry * 0.1} Q${cx} ${cy + ry * 0.75} ${cx + rx * 0.85} ${cy + ry * 0.1}`}
        fill="none"
        stroke={brow ?? "#1B2A5E"}
        strokeWidth={size * 0.22}
        strokeLinecap="round"
      />
      {ink ? <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={ink} strokeWidth="0.6" opacity="0.5" /> : null}
      {/* A wet shine along the lower lid: glossy, never crying. */}
      <path
        className="pet-shine"
        d={`M${cx - rx * 0.8} ${cy + ry * 0.66} Q${cx} ${cy + ry * 1.22} ${cx + rx * 0.8} ${cy + ry * 0.66}`}
        fill="none"
        stroke={hasWhite ? SHEEN : "#fff"}
        strokeWidth={size * 0.16}
        strokeLinecap="round"
        opacity="0.7"
      />
      {brow ? (
        <path
          className={`pet-brow pet-brow-${side}`}
          d={side === "l" ? `M${cx - rx * 0.8} ${cy - ry - size * 0.5} q${rx * 0.8} ${-size * 0.6} ${rx * 1.6} ${-size * 0.1}` : `M${cx - rx * 0.8} ${cy - ry - size * 0.6} q${rx * 0.8} ${-size * 0.5} ${rx * 1.6} ${size * 0.1}`}
          fill="none"
          stroke={brow}
          strokeWidth={size * 0.26}
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
}
