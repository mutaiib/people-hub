"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";
import { ellipse, furPath } from "@/components/shell/pet-fur";

// Biscuit, look "orange" (006 Story 12 check 37): Orange, a round ginger tabby kitten, named after
// the owner's own cat. Soft ginger fur with gentle darker stripes on the brow, cheeks, sides and
// tail; a cream muzzle, chin, bib, paws and tail tip; pointed ears with rounded tips that perk and
// flatten; big wide-set eyes with three highlights, a pink nose, whiskers and blush; a long tail
// that curls up. Soft fur: fluffy cheeks, a tuft on the crown, a fluffy bib, fluff in the ears, and a
// gentle shading from a light crown to warmer edges. One soft navy line. It shares the pup's box (viewBox 8 0 84 112) and every class
// the motion code moves, so app/globals.css ("PeopleHub pet") drives it with transforms and opacity.

const INK = "rgba(27, 42, 94, 0.72)";
const NAVY = "#1B2A5E";
const GINGER = "#F7A862";
const STRIPE = "#E4863F";
const CREAM = "#FFF4E4";
const EAR_IN = "#F8BBAA";
const NOSE = "#EF8B93";
const BLUSH = "#F2727E";
const TONGUE = "#E5767C";

const GINGER_LIGHT = "#FFC68E";
const GINGER_EDGE = "#EE9447";

const LINE = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

// Worked out once: the head with fluffy cheeks and a crown tuft, and the fluffy bib.
const HEAD = furPath(ellipse(50, 50, 36, 29), [
  { from: 0.03, to: 0.14, count: 3, depth: 3.4 },
  { from: 0.36, to: 0.47, count: 3, depth: 3.4, lean: -1 },
  { from: 0.73, to: 0.77, count: 2, depth: 1.8 },
]);
const BIB = furPath(ellipse(50, 97.2, 7.2, 8.8), [{ from: 0.62, to: 0.88, count: 4, depth: 1.8 }]);
const TAIL = "M60 103 C73 105 83 99 82.5 89 C82.2 82.5 76.5 80 74 84.5";

export function PetOrangeArt({ className }: { className?: string }) {
  const fur = `pet-orange-fur-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="8 0 84 112" aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* The fur, and the same shading for each lid, shifted by how far that lid slides in
            (pet-eye.tsx), so a closed or squinting eye blends into the fur. */}
        {(
          [
            ["", 0],
            ["-up", -22.93],
            ["-down", 12.46],
          ] as const
        ).map(([part, dy]) => (
          <radialGradient key={part} id={`${fur}${part}`} gradientUnits="userSpaceOnUse" cx="44" cy="38" r="50" gradientTransform={`translate(0 ${dy})`}>
            <stop offset="0%" stopColor={GINGER_LIGHT} />
            <stop offset="55%" stopColor={GINGER} />
            <stop offset="100%" stopColor={GINGER_EDGE} />
          </radialGradient>
        ))}
      </defs>
      <g className="pet-dog">
        <ellipse className="pet-shadow" cx="50" cy="108" rx="24" ry="3" fill={NAVY} opacity="0.1" />
        {/* A long striped tail with a cream tip that curls up, drawn as a line inside a line. */}
        <g className="pet-tail">
          <path d={TAIL} fill="none" stroke={INK} strokeWidth="8.6" strokeLinecap="round" />
          <path d={TAIL} fill="none" stroke={GINGER} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M71.4 101.6 L72.6 105.4 M79.6 96 L83 98 M82.4 89.6 L86 89.4" fill="none" stroke={STRIPE} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M77.4 81.4 C75.8 81.6 74.6 82.8 74 84.5" fill="none" stroke={CREAM} strokeWidth="4.8" strokeLinecap="round" />
        </g>
        <g className="pet-body">
          <path d="M34 106 C31 93 38.5 81 50 81 C61.5 81 69 93 66 106 Z" fill={`url(#${fur})`} {...LINE} />
          <path d={BIB} fill={CREAM} />
          <path d="M35.2 91.6 L39.4 92.8 M34.4 97.4 L38.6 98" fill="none" stroke={STRIPE} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M64.8 91.6 L60.6 92.8 M65.6 97.4 L61.4 98" fill="none" stroke={STRIPE} strokeWidth="2.2" strokeLinecap="round" />
          <g className="pet-paw-l">
            <ellipse cx="42.5" cy="105.4" rx="6" ry="4" fill={CREAM} {...LINE} />
          </g>
          <g className="pet-paw-r">
            <ellipse cx="57.5" cy="105.4" rx="6" ry="4" fill={CREAM} {...LINE} />
          </g>
          <g className="pet-tag" />
        </g>

        <g className="pet-head">
          <g className="pet-ear pet-ear-l">
            <path d="M18.5 42 C15.6 31 14.6 19 16.6 10.6 C17.2 8 19.4 7.2 21.6 8.4 C29 12.8 35.6 18.6 40.4 25 Z" fill={GINGER} {...LINE} />
            <path d="M22.4 33 C21 26 20.6 19 21.6 13.8 C26.8 17 31.2 21 34.4 25.4 Z" fill={EAR_IN} />
            <path d="M23.4 33.6 Q22.2 28.4 24 24.2 M27.2 31.8 Q26.6 27.8 28.4 25.2" fill="none" stroke={CREAM} strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <g className="pet-ear pet-ear-r">
            <path d="M81.5 42 C84.4 31 85.4 19 83.4 10.6 C82.8 8 80.6 7.2 78.4 8.4 C71 12.8 64.4 18.6 59.6 25 Z" fill={GINGER} {...LINE} />
            <path d="M77.6 33 C79 26 79.4 19 78.4 13.8 C73.2 17 68.8 21 65.6 25.4 Z" fill={EAR_IN} />
            <path d="M76.6 33.6 Q77.8 28.4 76 24.2 M72.8 31.8 Q73.4 27.8 71.6 25.2" fill="none" stroke={CREAM} strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <path d={HEAD} fill={`url(#${fur})`} {...LINE} />
          {/* Gentle tabby stripes: three on the brow, two on each cheek. */}
          <path d="M50 23.4 V31.4 M43.2 24.4 L44.8 30.2 M56.8 24.4 L55.2 30.2" fill="none" stroke={STRIPE} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M15.6 46.4 L21.4 47.8 M16 52.6 L21.4 52.8 M84.4 46.4 L78.6 47.8 M84 52.6 L78.6 52.8" fill="none" stroke={STRIPE} strokeWidth="2.2" strokeLinecap="round" />
          {/* A cream muzzle of two round puffs, and a cream chin. */}
          <path d="M50 57.4 C46.4 53.4 38.2 54.2 37.2 61 C36.4 66.6 41 70.4 46 70 C47.4 72.6 52.6 72.6 54 70 C59 70.4 63.6 66.6 62.8 61 C61.8 54.2 53.6 53.4 50 57.4 Z" fill={CREAM} />
          <g className="pet-blush">
            <ellipse cx="26" cy="61" rx="5.2" ry="2.9" fill={BLUSH} opacity="0.55" />
            <ellipse cx="74" cy="61" rx="5.2" ry="2.9" fill={BLUSH} opacity="0.55" />
          </g>

          <PetEye cx={33.5} cy={46.5} side="l" size={8.8} lid={`url(#${fur}-up)`} lidDown={`url(#${fur}-down)`} sparkle />
          <PetEye cx={66.5} cy={46.5} side="r" size={8.8} lid={`url(#${fur}-up)`} lidDown={`url(#${fur}-down)`} sparkle />
          <g className="pet-squint" fill="none" stroke={NAVY} strokeWidth="2.6" strokeLinecap="round">
            <path d="M26 48.5 Q33.5 40 41 48.5" />
            <path d="M59 48.5 Q66.5 40 74 48.5" />
          </g>

          {/* A small pink nose, rounder at the top like a heart. */}
          <path d="M50 57.6 C48.6 55.6 46.4 56 46.6 57.4 C46.8 58.8 48.8 60.2 50 60.6 C51.2 60.2 53.2 58.8 53.4 57.4 C53.6 56 51.4 55.6 50 57.6 Z" fill={NOSE} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
          {/* Whiskers, out past the cheeks. */}
          <g className="pet-whiskers" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round">
            <path d="M33 59.6 Q22 57 10.5 57.8" />
            <path d="M33.4 63.4 Q22.4 63.6 11.6 66.4" />
            <path d="M67 59.6 Q78 57 89.5 57.8" />
            <path d="M66.6 63.4 Q77.6 63.6 88.4 66.4" />
          </g>
          <g className="pet-woof-mouth">
            <path d="M46.8 61.6 Q50 68 53.2 61.6 Q50 62.8 46.8 61.6 Z" fill="#8A2E44" stroke={NAVY} strokeWidth="1.2" strokeLinejoin="round" />
          </g>
          {/* A little "blep". */}
          <g className="pet-tongue">
            <path d="M48.3 62.8 C48.3 66.6 51.7 66.6 51.7 62.8 Z" fill={TONGUE} stroke={NAVY} strokeWidth="0.8" strokeLinejoin="round" />
          </g>
          <path className="pet-mouth" d="M50 60.6 V62 M45.9 61.6 Q47.95 64.4 50 62 Q52.05 64.4 54.1 61.6" fill="none" stroke={NAVY} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path className="pet-frown" d="M46.6 65.2 Q50 61.8 53.4 65.2" fill="none" stroke={NAVY} strokeWidth="1.6" strokeLinecap="round" />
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
