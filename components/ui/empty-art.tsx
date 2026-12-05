"use client";

import { useId } from "react";

export type EmptyArtName = "calendar" | "inbox" | "checklist" | "people" | "activity" | "sun";

const NAVY = "#18307A";
const BLUE = "oklch(0.9 0.06 250)";
const PEACH = "oklch(0.9 0.06 60)";
const MINT = "oklch(0.9 0.06 165)";
const ROSE = "oklch(0.9 0.06 350)";

function Shapes({ name }: { name: EmptyArtName }) {
  switch (name) {
    case "calendar":
      return (
        <>
          <rect x="26" y="18" width="68" height="58" rx="8" fill={NAVY} opacity="0.16" />
          <rect x="26" y="18" width="68" height="16" rx="8" fill={NAVY} opacity="0.7" />
          <rect x="38" y="12" width="5" height="12" rx="2.5" fill={NAVY} />
          <rect x="77" y="12" width="5" height="12" rx="2.5" fill={NAVY} />
          <circle cx="42" cy="48" r="5" fill={BLUE} />
          <circle cx="60" cy="48" r="5" fill={BLUE} />
          <circle cx="78" cy="48" r="5" fill={PEACH} />
          <circle cx="42" cy="63" r="5" fill={BLUE} />
          <circle cx="60" cy="63" r="5" fill={BLUE} />
        </>
      );
    case "inbox":
      return (
        <>
          <path d="M24 46 L38 22 H82 L96 46 V70 a6 6 0 0 1 -6 6 H30 a6 6 0 0 1 -6 -6 Z" fill={NAVY} opacity="0.16" />
          <path d="M24 46 H46 a14 14 0 0 0 28 0 H96 V70 a6 6 0 0 1 -6 6 H30 a6 6 0 0 1 -6 -6 Z" fill={NAVY} opacity="0.7" />
          <rect x="46" y="14" width="28" height="18" rx="4" fill={MINT} />
          <circle cx="60" cy="23" r="4" fill={NAVY} opacity="0.5" />
        </>
      );
    case "checklist":
      return (
        <>
          <rect x="30" y="12" width="60" height="68" rx="8" fill={NAVY} opacity="0.16" />
          <rect x="48" y="8" width="24" height="12" rx="5" fill={NAVY} opacity="0.7" />
          <circle cx="44" cy="35" r="6" fill={MINT} />
          <rect x="56" y="32" width="24" height="6" rx="3" fill={NAVY} opacity="0.5" />
          <circle cx="44" cy="52" r="6" fill={MINT} />
          <rect x="56" y="49" width="18" height="6" rx="3" fill={NAVY} opacity="0.5" />
          <circle cx="44" cy="69" r="6" fill={BLUE} />
          <rect x="56" y="66" width="22" height="6" rx="3" fill={NAVY} opacity="0.3" />
        </>
      );
    case "people":
      return (
        <>
          <circle cx="44" cy="36" r="12" fill={NAVY} opacity="0.7" />
          <path d="M22 76 a22 20 0 0 1 44 0 Z" fill={NAVY} opacity="0.7" />
          <circle cx="78" cy="42" r="10" fill={ROSE} />
          <path d="M60 76 a18 16 0 0 1 36 0 Z" fill={ROSE} />
          <circle cx="92" cy="24" r="4" fill={BLUE} />
        </>
      );
    case "activity":
      return (
        <>
          <rect x="24" y="16" width="72" height="58" rx="8" fill={NAVY} opacity="0.16" />
          <path d="M34 50 H48 L55 30 L66 62 L73 50 H86" fill="none" stroke={NAVY} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          <circle cx="86" cy="50" r="5" fill={PEACH} />
          <circle cx="34" cy="50" r="4" fill={BLUE} />
        </>
      );
    case "sun":
      return (
        <>
          <circle cx="60" cy="42" r="24" fill={PEACH} />
          <circle cx="60" cy="42" r="15" fill={NAVY} opacity="0.7" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="58" y="6" width="4" height="9" rx="2" fill={NAVY} opacity="0.35" transform={`rotate(${a} 60 42)`} />
          ))}
          <rect x="22" y="72" width="76" height="6" rx="3" fill={BLUE} />
        </>
      );
  }
}

/** A small grainy picture for an empty list, drawn here: navy shapes with pastel accents. */
export function EmptyArt({ name }: { name: EmptyArtName }) {
  const id = useId().replace(/:/g, "");
  const filter = `grain-${id}`;
  return (
    <svg width="120" height="90" viewBox="0 0 120 90" aria-hidden="true" focusable="false" className="empty-art-float shrink-0">
      <defs>
        <filter id={filter} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.19  0 0 0 0 0.48  0 0 0 0.55 -0.1" result="grain" />
          <feComposite in="grain" in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
      <g>
        <Shapes name={name} />
      </g>
      <g filter={`url(#${filter})`}>
        <Shapes name={name} />
      </g>
    </svg>
  );
}
