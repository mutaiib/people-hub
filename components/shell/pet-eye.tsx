"use client";

import { useId } from "react";

// Biscuit's eyes (006 check 39, owner's pick 5 Dec), shared by every look: a solid dark oval with
// one big and one small highlight and no white rim (a white rim makes eyes stare). Soft lids slide
// in for a blink, a squint or a sleepy look, a lash line shows a nap, and a faint shine sits along
// the lower edge. app/globals.css moves the parts by their classes; the highlights are the "pupil"
// group, so following the pointer slides the shine, and the eye itself never changes size. Inside
// it, the "dart" group makes the small glances at rest (Story 12 check 37). A look can ask for a
// third, tiny highlight ("sparkle").

type Props = {
  cx: number;
  cy: number;
  side: "l" | "r";
  /** The eye's half width; its height is a little more. */
  size: number;
  /** The colour around the eye, for the lids. */
  lid: string;
  /** The lower lid's fill, when it differs (a shaded look shifts its shading for each lid). */
  lidDown?: string;
  /** A third, tiny highlight beside the big one. */
  sparkle?: boolean;
  /** Kept for callers; the eyes are always dark ovals now. */
  hasWhite?: boolean;
  brow?: string;
  ink?: string;
};

const DARK = "#141A38";

export function PetEye({ cx, cy, side, size, lid, lidDown, brow, sparkle }: Props) {
  const clip = `pet-eye-${side}-${useId().replace(/:/g, "")}`;
  const rx = size;
  const ry = size * 1.18;
  return (
    <g className={`pet-eye pet-eye-${side}`}>
      <defs>
        {/* A hair wider than the eye, so a closed lid covers the eye's soft edge: no dark ring. */}
        <clipPath id={clip}>
          <ellipse cx={cx} cy={cy} rx={rx + 0.4} ry={ry + 0.4} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={DARK} />
        <g className="pet-pupil">
          <g className="pet-dart">
            <circle cx={cx + size * 0.34} cy={cy - size * 0.4} r={size * 0.4} fill="#fff" />
            <circle cx={cx - size * 0.36} cy={cy + size * 0.42} r={size * 0.18} fill="#fff" opacity="0.9" />
            {sparkle ? <circle cx={cx - size * 0.22} cy={cy - size * 0.62} r={size * 0.11} fill="#fff" opacity="0.85" /> : null}
          </g>
        </g>
        <ellipse className="pet-lid-up" cx={cx} cy={cy - ry * 2.2} rx={rx * 1.5} ry={ry * 1.2} fill={lid} />
        <ellipse className="pet-lid-down" cx={cx} cy={cy + ry * 2.2} rx={rx * 1.5} ry={ry * 1.2} fill={lidDown ?? lid} />
      </g>
      {/* Closed for a nap: a soft lash line. */}
      <path
        className="pet-closed"
        d={`M${cx - rx * 0.9} ${cy} Q${cx} ${cy + ry * 0.7} ${cx + rx * 0.9} ${cy}`}
        fill="none"
        stroke={DARK}
        strokeWidth={size * 0.3}
        strokeLinecap="round"
      />
      <path
        className="pet-shine"
        d={`M${cx - rx * 0.5} ${cy + ry * 0.72} Q${cx} ${cy + ry * 0.95} ${cx + rx * 0.5} ${cy + ry * 0.72}`}
        fill="none"
        stroke="#fff"
        strokeWidth={size * 0.12}
        strokeLinecap="round"
        opacity="0.35"
      />
      {brow ? (
        <path
          className={`pet-brow pet-brow-${side}`}
          d={`M${cx - rx * 0.7} ${cy - ry - size * 0.55} q${rx * 0.7} ${-size * 0.35} ${rx * 1.4} 0`}
          fill="none"
          stroke={brow}
          strokeWidth={size * 0.22}
          strokeLinecap="round"
          opacity="0"
        />
      ) : null}
    </g>
  );
}
