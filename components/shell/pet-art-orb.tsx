"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";

const LID = "#22408F";

// Biscuit, version "orb" (006 check 39, owner's pick 5 Dec: "Orb A, navy ball"): a soft navy ball,
// lighter at the top, with faint grain, one soft shine, low wide dark eyes with two highlights,
// blush and a tiny smile. The button draws the ball's colour and glow in CSS; this adds the grain,
// the shine, the face, the happy squint, the thinking swirl, the hover sparkles, the waving nubs and
// the nap "z". Each part is a group with a class, so app/globals.css moves it with transforms and
// opacity only.

export function PetOrbArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const grain = `pet-orb-grain-${id}`;
  const top = `pet-orb-top-${id}`;
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <filter id={grain} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="3" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.6 -0.2" result="specks" />
          <feComposite in="specks" in2="SourceAlpha" operator="in" />
        </filter>
        <radialGradient id={top} cx="35%" cy="22%" r="70%">
          <stop offset="0%" stopColor="#7C93E0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#7C93E0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="39.5" fill={`url(#${top})`} />
      <circle cx="40" cy="40" r="40" fill="#fff" filter={`url(#${grain})`} opacity="0.06" />
      <ellipse cx="25" cy="18" rx="8" ry="4.6" fill="#fff" opacity="0.22" transform="rotate(-28 25 18)" />

      {/* Thinking: a soft ring swirls round the face. */}
      <g className="pet-swirl">
        <circle cx="40" cy="40" r="33" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="18 10 6 12" strokeLinecap="round" opacity="0.6" />
      </g>

      <g className="pet-head">
        <PetEye cx={29} cy={42} side="l" size={5.6} lid={LID} />
        <PetEye cx={51} cy={42} side="r" size={5.6} lid={LID} />
        {/* A tiny smile. */}
        <path className="pet-smile" d="M36.4 51 Q38.2 53.6 40 51.2 Q41.8 53.6 43.6 51" fill="none" stroke="#0A1030" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        {/* Sad (out of credits): a small frown. */}
        <path className="pet-frown" d="M36.6 53.6 Q40 50.2 43.4 53.6" fill="none" stroke="#0A1030" strokeWidth="1.6" strokeLinecap="round" />
        {/* Happy squint on a hover: two soft arcs. */}
        <g className="pet-squint" fill="none" stroke="#0A1030" strokeWidth="2.4" strokeLinecap="round">
          <path d="M23.5 43 Q29 37 34.5 43" />
          <path d="M45.5 43 Q51 37 56.5 43" />
        </g>
        <g className="pet-blush">
          <ellipse cx="20.5" cy="51" rx="4" ry="2.4" fill="#F6A89B" opacity="0.9" />
          <ellipse cx="59.5" cy="51" rx="4" ry="2.4" fill="#F6A89B" opacity="0.9" />
        </g>
      </g>

      {/* Kept empty so the motion code finds it: this look has no leaf. */}
      <g className="pet-leaf" />
      {/* Stubby nub hands: they pop out only to wave. */}
      <g className="pet-nub pet-nub-l">
        <ellipse cx="-1.6" cy="48" rx="6" ry="4.8" fill="#22408F" />
      </g>
      <g className="pet-nub pet-nub-r">
        <ellipse cx="81.6" cy="48" rx="6" ry="4.8" fill="#22408F" />
      </g>

      {/* Sparkles that orbit on a hover. */}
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
