"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";

const LID = "#22408F";

// Biscuit, version "orb" (006 check 39): a little navy cloud with a leaf (leave, leaf). A soft mochi
// ball with smoky navy wisps inside a crisp rim, star freckles in the smoke, big glossy eyes, a tiny
// cat mouth when happy, a sprout leaf on top that sways, perks up and droops, and two stubby nub
// hands that pop out only to wave. The button draws the orb's haze and glow in CSS; this adds the
// grain, the eyes, the happy squint, the thinking swirl and the nap "z". Each part is a group with
// a class, so app/globals.css ("PeopleHub pet") moves it with transforms and opacity only.
// The other version is pet-art-dog.tsx; whichever loses is deleted with its file.

export function PetOrbArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const grain = `pet-orb-grain-${id}`;
  const glow = `pet-orb-glow-${id}`;
  const smoke = `pet-orb-smoke-${id}`;
  const inside = `pet-orb-inside-${id}`;
  const wispLight = `pet-orb-wisp-l-${id}`;
  const wispViolet = `pet-orb-wisp-v-${id}`;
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
        {/* Smoke: soft light shapes pushed about by turbulence, so they read as wisps, not a blur. */}
        <filter id={smoke} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="7" result="flow" />
          <feDisplacementMap in="SourceGraphic" in2="flow" scale="26" xChannelSelector="R" yChannelSelector="G" result="pushed" />
          <feGaussianBlur in="pushed" stdDeviation="0.9" />
        </filter>
        <clipPath id={inside}>
          <circle cx="40" cy="40" r="39.4" />
        </clipPath>
        <radialGradient id={wispLight}>
          <stop offset="0%" stopColor="#B4CAFF" stopOpacity="1" />
          <stop offset="55%" stopColor="#5F82E8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#5F82E8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={wispViolet}>
          <stop offset="0%" stopColor="#B7A6FF" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#6C5BD6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Inside a crisp round edge: navy smoke that turns slowly (app/globals.css; still under reduced motion). */}
      <g clipPath={`url(#${inside})`}>
        <g filter={`url(#${smoke})`} className="pet-smoke">
          <g className="pet-smoke-a">
            <ellipse cx="26" cy="30" rx="22" ry="9" fill={`url(#${wispLight})`} transform="rotate(-24 26 30)" />
            <ellipse cx="56" cy="58" rx="20" ry="7" fill={`url(#${wispLight})`} transform="rotate(18 56 58)" />
          </g>
          <g className="pet-smoke-b">
            <ellipse cx="54" cy="24" rx="18" ry="8" fill={`url(#${wispViolet})`} transform="rotate(30 54 24)" />
            <ellipse cx="22" cy="60" rx="16" ry="6" fill={`url(#${wispViolet})`} transform="rotate(-12 22 60)" />
            <circle cx="40" cy="44" r="10" fill="#08123A" opacity="0.55" />
          </g>
        </g>
        {/* Star freckles in the smoke. */}
        <g className="pet-stars" fill="#DCE6FF">
          <path d="M15 56 l0.9 1.9 2.1 0.3 -1.5 1.5 0.4 2.1 -1.9 -1 -1.9 1 0.4 -2.1 -1.5 -1.5 2.1 -0.3 Z" opacity="0.75" />
          <path d="M64.6 57 l0.7 1.5 1.6 0.2 -1.2 1.1 0.3 1.6 -1.4 -0.8 -1.4 0.8 0.3 -1.6 -1.2 -1.1 1.6 -0.2 Z" opacity="0.65" />
          <path d="M58 13.4 l0.6 1.2 1.3 0.2 -0.9 0.9 0.2 1.3 -1.2 -0.6 -1.2 0.6 0.2 -1.3 -0.9 -0.9 1.3 -0.2 Z" opacity="0.6" />
        </g>
      </g>
      <circle cx="40" cy="40" r="40" fill="#fff" filter={`url(#${grain})`} opacity="0.1" />
      {/* Depth: a soft inner glow low in the sphere, a rim light and two glints high on it. */}
      <circle cx="40" cy="40" r="38" fill={`url(#${glow})`} />
      <circle cx="40" cy="40" r="38.6" fill="none" stroke="#9DB6FF" strokeWidth="1.2" opacity="0.35" />
      {/* A crisp rim, so the ball reads sharp while its inside is smoky. */}
      <circle cx="40" cy="40" r="39.5" fill="none" stroke="#C4D3FF" strokeWidth="0.7" opacity="0.6" />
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
        <path className="pet-smile" d="M36.2 52 Q38.1 54.8 40 52.4 Q41.9 54.8 43.8 52" fill="none" stroke="#FBFCFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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

      {/* The sprout leaf on top: it sways, perks up on a hover and droops when tired. */}
      <g className="pet-leaf">
        <path d="M40 2.6 C40 -0.6 40.6 -3.4 42 -5.4" fill="none" stroke="#2E7D4F" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M41.6 -4.8 C44 -10.4 51 -11.6 55.4 -9.4 C53 -4.4 47.4 -2.2 41.6 -4.8 Z" fill="#5CC08A" stroke="#1B2A5E" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M42.6 -5 C46.4 -7.2 50.4 -8.6 54 -9" fill="none" stroke="#2E7D4F" strokeWidth="0.8" strokeLinecap="round" />
      </g>
      {/* Stubby nub hands: they pop out only to wave. */}
      <g className="pet-nub pet-nub-l">
        <ellipse cx="-1.6" cy="48" rx="6" ry="4.8" fill="#22408F" stroke="#C4D3FF" strokeWidth="1" />
      </g>
      <g className="pet-nub pet-nub-r">
        <ellipse cx="81.6" cy="48" rx="6" ry="4.8" fill="#22408F" stroke="#C4D3FF" strokeWidth="1" />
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
