"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";
import { cubics, furPath, type Outline } from "@/components/shell/pet-fur";

// Biscuit, look "mochi" (006 Story 12 check 37): a soft pink rice cake with a two-leaf sprout on
// top. Its face sits low on the dome: wide bean eyes, blush and a tiny mouth, with two nub hands at
// the sides. It has no ears or tail; it talks with its whole body, squashing and stretching. The
// face is inside the body, so every squash carries it. Its top is soft and a little fuzzy, like a
// peach, with a gentle shading from a light top to a deeper pink base. One soft navy line. It shares the pup's box
// (viewBox 8 0 84 112) and every class the motion code moves, so app/globals.css ("PeopleHub pet")
// drives it with transforms and opacity.

const INK = "rgba(27, 42, 94, 0.72)";
const NAVY = "#1B2A5E";
const MOCHI = "#FFE4EA";
const MOCHI_D = "#F7C4D0";
const LEAF = "#8CCB9E";
const LEAF_D = "#5FA676";
const BLUSH = "#F592A9";
const TONGUE = "#E5767C";

const MOCHI_LIGHT = "#FFF5F7";

const LINE = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

// The dome, starting from its left side so the fuzzy top is one stretch; worked out once.
const DOME: Outline = cubics([13.5, 84], [
  [13.5, 60, 28.5, 40, 50, 40],
  [71.5, 40, 86.5, 60, 86.5, 84],
  [86.5, 99.5, 76, 106.4, 50, 106.4],
  [24, 106.4, 13.5, 99.5, 13.5, 84],
]);
const BODY = furPath(DOME, [{ from: 0.06, to: 0.44, count: 12, depth: 1.05 }]);

export function PetMochiArt({ className }: { className?: string }) {
  const soft = `pet-mochi-soft-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="8 0 84 112" aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* The fur, and the same shading for each lid, shifted by how far that lid slides in
            (pet-eye.tsx), so a closed or squinting eye blends into the fur. */}
        {(
          [
            ["", 0],
            ["-up", -18.76],
            ["-down", 10.2],
          ] as const
        ).map(([part, dy]) => (
          <radialGradient key={part} id={`${soft}${part}`} gradientUnits="userSpaceOnUse" cx="43" cy="58" r="58" gradientTransform={`translate(0 ${dy})`}>
            <stop offset="0%" stopColor={MOCHI_LIGHT} />
            <stop offset="55%" stopColor={MOCHI} />
            <stop offset="100%" stopColor={MOCHI_D} />
          </radialGradient>
        ))}
      </defs>
      <g className="pet-dog">
        <ellipse className="pet-shadow" cx="50" cy="108" rx="30" ry="3.2" fill={NAVY} opacity="0.1" />
        {/* Kept empty so the motion code finds them: this look has no ears or tail. */}
        <g className="pet-tail" />
        <g className="pet-body">
          {/* The sprout: two leaves that sway, perk and droop. */}
          <g className="pet-leaf">
            <path d="M50.4 42 C40.6 41.4 35.6 37 34.2 31.8 C40.6 30.4 47.4 33.6 50.4 42 Z" fill={LEAF} {...LINE} />
            <path d="M49.6 42 C47.4 33 50.6 24.6 59.6 21 C62.6 29.4 59 37.6 49.6 42 Z" fill={LEAF} {...LINE} />
            <path d="M50.6 39.6 C52.6 33.4 55 28.6 58 24.6" fill="none" stroke={LEAF_D} strokeWidth="1.3" strokeLinecap="round" />
          </g>
          <path d={BODY} fill={`url(#${soft})`} {...LINE} />
          {/* A soft shade along the bottom and a light at the top. */}
          <path d="M16.4 91 C20.4 100.6 32 104.4 50 104.4 C68 104.4 79.6 100.6 83.6 91 C76.4 97.6 64.4 99.8 50 99.8 C35.6 99.8 23.6 97.6 16.4 91 Z" fill={MOCHI_D} />
          <ellipse cx="34" cy="52.5" rx="7.4" ry="3.6" fill="#fff" opacity="0.75" transform="rotate(-32 34 52.5)" />
          <circle cx="44.6" cy="47.4" r="1.5" fill="#fff" opacity="0.7" />
          <g className="pet-paw-l">
            <ellipse cx="17.4" cy="92" rx="5" ry="3.8" fill={MOCHI} {...LINE} transform="rotate(-24 17.4 92)" />
          </g>
          <g className="pet-paw-r">
            <ellipse cx="82.6" cy="92" rx="5" ry="3.8" fill={MOCHI} {...LINE} transform="rotate(24 82.6 92)" />
          </g>
          <g className="pet-tag" />

          <g className="pet-head">
            <g className="pet-ear pet-ear-l" />
            <g className="pet-ear pet-ear-r" />
            <g className="pet-blush">
              <ellipse cx="26" cy="84.5" rx="5.6" ry="3.1" fill={BLUSH} opacity="0.85" />
              <ellipse cx="74" cy="84.5" rx="5.6" ry="3.1" fill={BLUSH} opacity="0.85" />
            </g>
            <PetEye cx={35.5} cy={75} side="l" size={7.2} lid={`url(#${soft}-up)`} lidDown={`url(#${soft}-down)`} />
            <PetEye cx={64.5} cy={75} side="r" size={7.2} lid={`url(#${soft}-up)`} lidDown={`url(#${soft}-down)`} />
            <g className="pet-squint" fill="none" stroke={NAVY} strokeWidth="2.6" strokeLinecap="round">
              <path d="M29 77 Q35.5 69.6 42 77" />
              <path d="M58 77 Q64.5 69.6 71 77" />
            </g>
            <g className="pet-woof-mouth">
              <path d="M46.8 83 Q50 89.6 53.2 83 Q50 84.2 46.8 83 Z" fill="#8A2E44" stroke={NAVY} strokeWidth="1.2" strokeLinejoin="round" />
            </g>
            <g className="pet-tongue">
              <path d="M48.4 84.2 C48.4 88 51.6 88 51.6 84.2 Z" fill={TONGUE} stroke={NAVY} strokeWidth="0.8" strokeLinejoin="round" />
            </g>
            <path className="pet-mouth" d="M46 83 Q48 85.8 50 83.4 Q52 85.8 54 83" fill="none" stroke={NAVY} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path className="pet-frown" d="M46.6 86.4 Q50 83 53.4 86.4" fill="none" stroke={NAVY} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        </g>

        <g className="pet-crumbs">
          <g className="pet-crumb pet-crumb-a" />
          <g className="pet-crumb pet-crumb-b" />
        </g>
      </g>

      <g className="pet-z" fill="none" stroke={NAVY} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M82 34 H88 L82 40 H88" />
        <path d="M89 23 H93 L89 27 H93" opacity="0.75" />
      </g>
    </svg>
  );
}
