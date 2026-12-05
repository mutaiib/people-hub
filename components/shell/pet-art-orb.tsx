"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";

const LID = "#22408F";

// Biscuit, version "orb" (006 check 39): an atmospheric grainy navy orb with two big glossy,
// slightly teary eyes and no dog. The button draws the orb's haze and glow in CSS; this adds the
// grain, the eyes, the happy squint, the thinking swirl and the nap "z". Each part is a group with
// a class, so app/globals.css ("PeopleHub pet") moves it with transforms and opacity only.
// The other version is pet-art-dog.tsx; whichever loses is deleted with its file.

export function PetOrbArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const grain = `pet-orb-grain-${id}`;
  const glow = `pet-orb-glow-${id}`;
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* Soft light specks: the same grain as the menu's haze. */}
        <filter id={grain} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="11" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.85  0 0 0 0 0.9  0 0 0 0 1  0 0 0 0.8 -0.25" result="specks" />
          <feComposite in="specks" in2="SourceAlpha" operator="in" />
        </filter>
        <radialGradient id={glow} cx="50%" cy="68%" r="55%">
          <stop offset="0%" stopColor="#8FB0FF" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#8FB0FF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="40" fill="#fff" filter={`url(#${grain})`} opacity="0.12" />
      {/* Depth: a soft inner glow low in the sphere, a rim light and two glints high on it. */}
      <circle cx="40" cy="40" r="38" fill={`url(#${glow})`} />
      <circle cx="40" cy="40" r="38.6" fill="none" stroke="#9DB6FF" strokeWidth="1.2" opacity="0.35" />
      <ellipse cx="22" cy="17" rx="7" ry="3.6" fill="#fff" opacity="0.32" transform="rotate(-32 22 17)" />
      <circle cx="31.5" cy="11.5" r="1.6" fill="#fff" opacity="0.55" />

      {/* Thinking: a soft ring swirls round the eyes. */}
      <g className="pet-swirl">
        <circle cx="40" cy="40" r="33" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="18 10 6 12" strokeLinecap="round" opacity="0.7" />
      </g>

      <g className="pet-head">
        <g transform="translate(40 41) scale(1.25) translate(-40 -40)">
        <PetEye cx={28} cy={40} side="l" size={8.6} lid={LID} hasWhite brow="#FBFCFF" />
        <PetEye cx={52} cy={40} side="r" size={8.6} lid={LID} hasWhite brow="#FBFCFF" />
        {/* A tiny mouth that shows when it smiles. */}
        <path className="pet-smile" d="M36.4 52.4 Q40 55.6 43.6 52.4" fill="none" stroke="#FBFCFF" strokeWidth="1.6" strokeLinecap="round" />
        {/* Happy squint on hover: two little arcs. */}
        <g className="pet-squint" fill="none" stroke="#FBFCFF" strokeWidth="2.6" strokeLinecap="round">
          <path d="M21 42 Q28 33 35 42" />
          <path d="M45 42 Q52 33 59 42" />
        </g>
        </g>
        <g className="pet-blush">
          <circle cx="19" cy="53" r="3.4" fill="#F08C9A" opacity="0.7" />
          <circle cx="61" cy="53" r="3.4" fill="#F08C9A" opacity="0.7" />
        </g>
      </g>

      {/* Grain sparkles that orbit the eyes on a hover. */}
      <g className="pet-sparkles" fill="#fff">
        <path d="M40 4.5 l1 2.5 2.5 1 -2.5 1 -1 2.5 -1 -2.5 -2.5 -1 2.5 -1 Z" />
        <path d="M70 52 l0.8 2 2 0.8 -2 0.8 -0.8 2 -0.8 -2 -2 -0.8 2 -0.8 Z" opacity="0.85" />
        <circle cx="12" cy="24" r="1.3" opacity="0.9" />
        <circle cx="22" cy="70" r="1" opacity="0.8" />
      </g>

      <g className="pet-z" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M58 16 H63 L58 21 H63" />
        <path d="M65 8 H68.4 L65 11.4 H68.4" opacity="0.75" />
      </g>
    </svg>
  );
}
