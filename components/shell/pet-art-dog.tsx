"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";

// Biscuit, version "dog" (006 check 39): our own yellow sheepdog pup peeking up from the bottom
// right corner, head, shoulders and front paws, drawn here. Warm yellow with a narrow white blaze
// and a white chest ruff, one folded ear and one half-up ear, big glossy eyes, a black nose, navy
// ink with varied weight, halftone shading and a light grain. Each moving part is a group with a
// class, so app/globals.css ("PeopleHub pet") moves it with transforms and opacity only.
// The other version is pet-art-orb.tsx; whichever loses is deleted with its file.

const INK = "#1B2A5E";
const COAT = "#F2B53A";
const DEEP = "#D9952A";
const CREAM = "#FFF6E3";
const NOSE = "#1B1714";
const TONGUE = "#E5767C";
const BLUSH = "#F29B8E";
const BEAN = "#F2A0A8";
/** The face around the eyes, for the lids. */
const FACE = "#F5BE48";

const OUTLINE = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const DETAIL = { fill: "none", stroke: INK, strokeWidth: 0.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const TUFT = { fill: "none", stroke: INK, strokeWidth: 0.8, strokeLinecap: "round", opacity: 0.8 } as const;

/** The picture's frame: room above the head for the ears, the paws on the bottom edge. */
const VIEW = { x: 8, y: 0, width: 84, height: 106 } as const;

const SKULL =
  "M29 38 C28 25.6 37.6 16.4 50 16.4 C62.4 16.4 72 25.6 71 38 Q75.6 41.6 72.2 45.2 Q74.8 49.6 70.2 51.6 Q69.2 56.6 63.8 57.6 C58.4 60.6 41.6 60.6 36.2 57.6 Q30.8 56.6 29.8 51.6 Q25.2 49.6 27.8 45.2 Q24.4 41.6 29 38 Z";
const RUFF =
  "M35 55 C40 59.4 60 59.4 65 55 Q70.4 60.6 67.4 65.4 Q72 69.6 66.8 73 Q69.4 78.4 63.4 80.4 Q63.8 86.4 57.6 87.2 Q54.6 93.2 50 94 Q45.4 93.2 42.4 87.2 Q36.2 86.4 36.6 80.4 Q30.6 78.4 33.2 73 Q28 69.6 32.6 65.4 Q29.6 60.6 35 55 Z";

export function PetDogArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const grain = `pet-grain-${id}`;
  const dots = `pet-dots-${id}`;
  const coat = `pet-coat-${id}`;
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <filter id={grain} filterUnits="userSpaceOnUse" x="0" y="-6" width="100" height="118">
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.19  0 0 0 0 0.48  0 0 0 0.46 -0.1" result="specks" />
          <feComposite in="specks" in2="SourceAlpha" operator="in" result="grainOnly" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="grainOnly" />
          </feMerge>
        </filter>
        {/* Soft warm shading on the coat: lighter in the middle, deeper at the edges. */}
        <radialGradient id={coat} cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#F9CD66" />
          <stop offset="60%" stopColor={COAT} />
          <stop offset="100%" stopColor="#E09A2C" />
        </radialGradient>
        {/* Halftone dots for the shading under the chin and on the chest. */}
        <pattern id={dots} width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="1.1" cy="1.1" r="0.5" fill={INK} />
        </pattern>
      </defs>

        <g className="pet-dog" filter={`url(#${grain})`}>
          {/* The tail hides behind the shoulders and peeks out to wag on a hover. */}
          <g className="pet-tail">
            <path d="M74 96 C80 94 84 88 85.4 81 Q86 77.6 88.6 76 Q91.6 75 92.4 78 Q93.4 82 91.6 86.6 Q92.6 90 89.6 92.4 C86 97 80 99.6 74 100 Z" fill={COAT} {...OUTLINE} />
            <path d="M86.6 76.6 Q89.4 74.8 91.6 76.6 Q92.8 78.4 92.6 80.6 Q89.4 79.6 86.6 76.6 Z" fill={CREAM} />
            <path d="M86.6 86 q1.6 -0.6 2.6 -2 M82.6 92.4 q1.8 -0.2 3 -1.4" {...TUFT} />
          </g>
          <g className="pet-body">
            <path d="M14 106 C15 88 25 70 38 61 L62 61 C75 70 85 88 86 106 Z" fill={`url(#${coat})`} {...OUTLINE} />
            <path d="M23 82 q-1.6 1.6 -1.4 3.6 M18.6 93 q-1.6 1.4 -1.4 3.4 M77 82 q1.6 1.6 1.4 3.6 M81.4 93 q1.6 1.4 1.4 3.4" {...TUFT} />
            <path d={RUFF} fill={CREAM} {...OUTLINE} strokeWidth={1.1} />
            <path d="M37 58.4 C43.4 63 56.6 63 63 58.4 C61 64.6 55.6 66.6 50 66.6 C44.4 66.6 39 64.6 37 58.4 Z" fill={`url(#${dots})`} opacity="0.28" />
            <path d="M41.4 72 q1.4 1.6 1 3.6 M58.6 72 q-1.4 1.6 -1 3.6 M47.6 78.4 q2.4 1.4 4.8 0 M44 84 q1 1.4 0.6 2.8 M56 84 q-1 1.4 -0.6 2.8" {...TUFT} />
            {/* A tiny navy collar with a tag. */}
            <path d="M37.4 60.6 Q50 67.4 62.6 60.6" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="50" cy="67.2" r="2.5" fill={INK} />
            <circle cx="49.3" cy="66.5" r="0.7" fill="#fff" opacity="0.7" />
            {/* Front paws resting on the bottom edge; the left one waves hello. */}
            <g className="pet-paw-r">
              <path d="M56 106 C55 99 57 94.4 63.6 94.4 C70.2 94.4 72 99 71 106 Z" fill={CREAM} {...OUTLINE} />
              <path d="M61.2 96.6 v3.4 M66 96.6 v3.4" {...DETAIL} strokeWidth={0.8} />
              <g fill={BEAN}>
                <ellipse cx="63.6" cy="102.6" rx="2.4" ry="1.6" />
                <circle cx="59" cy="99.8" r="0.9" />
                <circle cx="63.6" cy="98.8" r="0.9" />
                <circle cx="68.2" cy="99.8" r="0.9" />
              </g>
            </g>
            <g className="pet-paw-l">
              <path d="M29 106 C28 99 29.8 94.4 36.4 94.4 C43 94.4 45 99 44 106 Z" fill={CREAM} {...OUTLINE} />
              <path d="M34 96.6 v3.4 M38.8 96.6 v3.4" {...DETAIL} strokeWidth={0.8} />
              <g fill={BEAN}>
                <ellipse cx="36.4" cy="102.6" rx="2.4" ry="1.6" />
                <circle cx="31.8" cy="99.8" r="0.9" />
                <circle cx="36.4" cy="98.8" r="0.9" />
                <circle cx="41" cy="99.8" r="0.9" />
              </g>
            </g>
          </g>

          <g className="pet-head">
            {/* The head sits high, so its crown and ears rise out of the orb. */}
            <g transform="translate(0 -4)">
            <g className="pet-ear pet-ear-r">
              <path d="M60.4 24 C62.4 16.6 66.8 10.6 72.8 8.6 C76.6 7.4 78.4 10.6 77.4 14.4 C76.2 19.4 73 24.4 70.6 30.4 Z" fill={COAT} {...OUTLINE} />
              <path d="M72.8 8.6 C76.6 7.4 78.4 10.6 77.4 14.4 C75.2 13.8 73.2 11.6 72.8 8.6 Z" fill={DEEP} />
              <path d="M64.8 22.6 C66.4 17.6 69 14 72.2 12.4" {...DETAIL} strokeWidth={0.7} />
            </g>

            <path d={SKULL} fill={`url(#${coat})`} {...OUTLINE} />
            {/* The narrow white blaze runs from the forehead into the muzzle. */}
            <path d="M48.7 19 C49.4 18.2 50.6 18.2 51.3 19 L53.6 35 L46.4 35 Z" fill={CREAM} />
            <path d="M41.6 44.4 C41.6 37 45.4 34 50 34 C54.6 34 58.4 37 58.4 44.4 C58.4 51 54.6 55 50 55 C45.4 55 41.6 51 41.6 44.4 Z" fill={CREAM} />
            <path d="M42.4 51.4 C44.8 56.2 55.2 56.2 57.6 51.4 C56.8 57.2 53.4 59 50 59 C46.6 59 43.2 57.2 42.4 51.4 Z" fill={`url(#${dots})`} opacity="0.22" />
            <g className="pet-blush">
              <circle cx="35.6" cy="45" r="2.8" fill={BLUSH} opacity="0.32" />
              <circle cx="64.4" cy="45" r="2.8" fill={BLUSH} opacity="0.32" />
            </g>
            {/* Cheek and forehead tufts. */}
            <path d="M28.6 44.8 q-1.8 0.4 -2.6 1.8 M30 50.8 q-1.6 0.6 -2.2 2 M71.4 44.8 q1.8 0.4 2.6 1.8 M70 50.8 q1.6 0.6 2.2 2 M47.6 17 q1 -1.6 2.6 -2.2 M52.4 17.2 q1.2 -1.2 2.8 -1.4" {...TUFT} />
            {/* Soft brows. */}
            

            <g className="pet-ear pet-ear-l">
              <path d="M39.6 21.2 C33.4 15.8 25 17 22.1 24.1 C20.4 28.3 21.9 34.6 25.4 34 C27.9 33.6 29.2 29.6 31.5 27.1 C33.8 24.6 37.1 23.5 40.7 23.1 Z" fill={DEEP} {...OUTLINE} />
              <path d="M25 29.8 C25.6 25.6 28.3 22.5 32.3 21.4" {...DETAIL} strokeWidth={0.7} />
            </g>

            <PetEye cx={41.2} cy={33.4} side="l" size={5} lid={FACE} brow={DEEP} />
            <PetEye cx={58.8} cy={33.4} side="r" size={5} lid={FACE} brow={DEEP} />
            {/* The happy squint on a hover. */}
            <g className="pet-squint" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round">
              <path d="M36.8 35.2 Q41.4 29.4 46 35.2" />
              <path d="M54 35.2 Q58.6 29.4 63.2 35.2" />
            </g>

            <path d="M46 41 C46 39.1 54 39.1 54 41 C54 43.3 51.9 45.2 50 45.2 C48.1 45.2 46 43.3 46 41 Z" fill={NOSE} />
            <ellipse cx="48.3" cy="40.6" rx="1.4" ry="0.6" fill="#fff" opacity="0.5" />
            <path className="pet-tongue-tip" d="M48.9 48.4 C49 50 51 50 51.1 48.4 Z" fill={TONGUE} />
            <g className="pet-woof-mouth">
              <path d="M46.4 47 C46.4 53.6 53.6 53.6 53.6 47 C52 48.4 48 48.4 46.4 47 Z" fill="#5A1F28" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
              <path d="M47.8 51 C48.6 52.6 51.4 52.6 52.2 51 C51 50.2 49 50.2 47.8 51 Z" fill={TONGUE} />
            </g>
            <g className="pet-tongue">
              <path d="M48.1 48 C48.1 53 51.9 53 51.9 48 Z" fill={TONGUE} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
              <path d="M50 48.6 v2.3" stroke={INK} strokeWidth="0.5" strokeLinecap="round" opacity="0.5" />
            </g>
            <path d="M50 45.2 V47.2 M45.6 47 C47.3 49.3 49.4 48.9 50 47.2 C50.6 48.9 52.7 49.3 54.4 47" {...DETAIL} />
            </g>
          </g>
        </g>

      <g className="pet-z" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M76 22 H82 L76 28 H82" />
        <path d="M84 10 H88 L84 14 H88" opacity="0.75" />
      </g>
    </svg>
  );
}
