"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";
import { ellipse, furPath } from "@/components/shell/pet-fur";

// Biscuit, look "corgi" (006 Story 12 check 37): the pup redrawn as a chibi corgi. A huge round
// head on a tiny body, big rounded ears that perk and flop, a white blaze into a round cream muzzle, big
// low eyes with three highlights, blush, a snub nose and an "ω" mouth, a little fluffy tail. One
// soft navy line, no grain. It shares the pup's box (viewBox 8 0 84 112) and every class the
// motion code moves, so app/globals.css ("PeopleHub pet") drives it with transforms and opacity.

const INK = "rgba(27, 42, 94, 0.72)";
const NAVY = "#1B2A5E";
const HONEY = "#F4B740";
const CREAM = "#FFF6E3";
const EAR_IN = "#FFE2BE";
const BLUSH = "#F6A89B";
const TONGUE = "#E5767C";

const HONEY_LIGHT = "#FFD27A";
const HONEY_EDGE = "#E9A236";

const LINE = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

// Worked out once: the head with cheek and crown tufts, and the fluffy chest.
const HEAD = furPath(ellipse(50, 49.75, 36, 31.75), [
  { from: 0.035, to: 0.13, count: 3, depth: 3 },
  { from: 0.37, to: 0.465, count: 3, depth: 3, lean: -1 },
  { from: 0.715, to: 0.785, count: 3, depth: 2.2 },
]);
const CHEST = furPath(ellipse(50, 97.4, 7.4, 8.6), [{ from: 0.62, to: 0.88, count: 4, depth: 1.8 }]);

export function PetCorgiArt({ className }: { className?: string }) {
  const fur = `pet-corgi-fur-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="8 0 84 112" aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* The fur, and the same shading for each lid, shifted by how far that lid slides in
            (pet-eye.tsx), so a closed or squinting eye blends into the fur. */}
        {(
          [
            ["", 0],
            ["-up", -22.41],
            ["-down", 12.18],
          ] as const
        ).map(([part, dy]) => (
          <radialGradient key={part} id={`${fur}${part}`} gradientUnits="userSpaceOnUse" cx="44" cy="37" r="50" gradientTransform={`translate(0 ${dy})`}>
            <stop offset="0%" stopColor={HONEY_LIGHT} />
            <stop offset="55%" stopColor={HONEY} />
            <stop offset="100%" stopColor={HONEY_EDGE} />
          </radialGradient>
        ))}
      </defs>
      <g className="pet-dog">
        <ellipse className="pet-shadow" cx="50" cy="108" rx="22" ry="3" fill={NAVY} opacity="0.1" />
        {/* A small fluffy tail behind the body. */}
        <g className="pet-tail">
          <path d="M63 99 C70 100 75.4 96.6 76.6 91.4 L79 90.4 L76.8 89.4 C77 86.4 74.6 85.2 72.6 87.4 L72.4 85.4 L71.4 88.4 C70.2 92 67.4 94 62.5 94 Z" fill={HONEY} {...LINE} />
        </g>
        <g className="pet-body">
          <path d="M34 106 C31.5 93 38.5 82 50 82 C61.5 82 68.5 93 66 106 Z" fill={`url(#${fur})`} {...LINE} />
          <path d={CHEST} fill={CREAM} />
          <g className="pet-paw-l">
            <ellipse cx="42.5" cy="105.4" rx="6.2" ry="4" fill={CREAM} {...LINE} />
          </g>
          <g className="pet-paw-r">
            <ellipse cx="57.5" cy="105.4" rx="6.2" ry="4" fill={CREAM} {...LINE} />
          </g>
          <g className="pet-tag" />
        </g>

        <g className="pet-head">
          {/* Tall rounded ears, behind the head. */}
          <g className="pet-ear pet-ear-l">
            <path d="M19 45 C11 35 8.2 22 10.4 13.4 C12 6.8 18.8 4.2 25 7.4 C33 11.8 39.6 18 43.4 25.4 Z" fill={HONEY} {...LINE} />
            <path d="M22.8 37 C18 29 16 21.4 17.2 15.8 C18.2 11.6 21.8 10.6 25.4 12.6 C29.8 15.4 33 19.8 35 24.4 Z" fill={EAR_IN} />
            <path d="M24.4 34 Q22.6 28.6 24.4 24 M28.2 31.6 Q27.4 27.4 29.2 24.6" fill="none" stroke={CREAM} strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <g className="pet-ear pet-ear-r">
            <path d="M81 45 C89 35 91.8 22 89.6 13.4 C88 6.8 81.2 4.2 75 7.4 C67 11.8 60.4 18 56.6 25.4 Z" fill={HONEY} {...LINE} />
            <path d="M77.2 37 C82 29 84 21.4 82.8 15.8 C81.8 11.6 78.2 10.6 74.6 12.6 C70.2 15.4 67 19.8 65 24.4 Z" fill={EAR_IN} />
            <path d="M75.6 34 Q77.4 28.6 75.6 24 M71.8 31.6 Q72.6 27.4 70.8 24.6" fill="none" stroke={CREAM} strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <path d={HEAD} fill={`url(#${fur})`} {...LINE} />
          {/* The white blaze into round cream cheeks. */}
          <path d="M50 25 C47.4 34 45.6 42 44.8 50.5 C37 53.6 32.2 59 32.6 66.4 C33.2 75.6 41 80.2 50 79.2 C59 80.2 66.8 75.6 67.4 66.4 C67.8 59 63 53.6 55.2 50.5 C54.4 42 52.6 34 50 25 Z" fill={CREAM} />
          <g className="pet-blush">
            <ellipse cx="24.5" cy="62.5" rx="5" ry="2.8" fill={BLUSH} opacity="0.8" />
            <ellipse cx="75.5" cy="62.5" rx="5" ry="2.8" fill={BLUSH} opacity="0.8" />
          </g>

          <PetEye cx={33} cy={48.5} side="l" size={8.6} lid={`url(#${fur}-up)`} lidDown={`url(#${fur}-down)`} sparkle />
          <PetEye cx={67} cy={48.5} side="r" size={8.6} lid={`url(#${fur}-up)`} lidDown={`url(#${fur}-down)`} sparkle />
          <g className="pet-squint" fill="none" stroke={NAVY} strokeWidth="2.6" strokeLinecap="round">
            <path d="M25.5 50.5 Q33 42 40.5 50.5" />
            <path d="M59.5 50.5 Q67 42 74.5 50.5" />
          </g>

          <path d="M45.4 59.4 C45.4 57.2 54.6 57.2 54.6 59.4 C54.6 61.9 51.6 63.6 50 63.6 C48.4 63.6 45.4 61.9 45.4 59.4 Z" fill={NAVY} />
          <ellipse cx="48.2" cy="58.9" rx="1.4" ry="0.8" fill="#fff" opacity="0.8" />
          <path className="pet-tongue-tip" d="M48.7 67.4 C48.9 69.6 51.1 69.6 51.3 67.4 Z" fill={TONGUE} />
          <g className="pet-woof-mouth">
            <path d="M46.2 65.6 Q50 72.6 53.8 65.6 Z" fill="#8A2E44" stroke={NAVY} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M47.9 68.8 Q50 70.8 52.1 68.8 Q50 67.8 47.9 68.8 Z" fill={TONGUE} />
          </g>
          <g className="pet-tongue">
            <path d="M48 66.8 C48 71.6 52 71.6 52 66.8 Z" fill={TONGUE} stroke={NAVY} strokeWidth="0.8" strokeLinejoin="round" />
          </g>
          <path className="pet-mouth" d="M50 63.4 V65.6 M45.8 65.4 Q47.9 68.4 50 65.6 Q52.1 68.4 54.2 65.4" fill="none" stroke={NAVY} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path className="pet-frown" d="M46.4 68.6 Q50 65 53.6 68.6" fill="none" stroke={NAVY} strokeWidth="1.7" strokeLinecap="round" />
        </g>

        <g className="pet-crumbs">
          <g className="pet-crumb pet-crumb-a" />
          <g className="pet-crumb pet-crumb-b" />
        </g>
      </g>

      <g className="pet-z" fill="none" stroke={NAVY} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M86 32 H92 L86 38 H92" />
        <path d="M93 21 H97 L93 25 H97" opacity="0.75" />
      </g>
    </svg>
  );
}
