"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";
import { ellipse, furPath } from "@/components/shell/pet-fur";

// Biscuit, version "dog" (006 check 39, owner's pick 5 Dec: "Pup A, gentle corgi"): a soft honey
// corgi pup with a big round head, rounded floppy ears, a white blaze and muzzle, low wide dark
// eyes with two highlights, blush, a small nose and an "ω" mouth, on a small body with a cream
// chest and two cream paws. Story 12 check 37 adds soft fur: small tufts at the cheeks and the crown,
// and a gentle shading from a light crown to warmer edges. One soft navy line, no grain. Each moving part is a group with a class,
// so app/globals.css ("PeopleHub pet") moves it with transforms and opacity only.

const INK = "rgba(27, 42, 94, 0.72)";
const NAVY = "#1B2A5E";
const HONEY = "#F4B740";
const HONEY_D = "#E09B2D";
const CREAM = "#FFF6E3";
const BLUSH = "#F6A89B";
const TONGUE = "#E5767C";

const HONEY_LIGHT = "#FFD27A";
const HONEY_EDGE = "#E9A236";

const LINE = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

// Worked out once: the head with small cheek and crown tufts.
const HEAD = furPath(ellipse(50, 47, 29, 27), [
  { from: 0.05, to: 0.13, count: 2, depth: 2.2 },
  { from: 0.37, to: 0.45, count: 2, depth: 2.2, lean: -1 },
  { from: 0.72, to: 0.78, count: 2, depth: 1.8 },
]);

// Tall enough for the whole pup and its shadow: nothing is cut at the bottom.
const VIEW = { x: 8, y: 0, width: 84, height: 112 } as const;

export function PetDogArt({ className }: { className?: string }) {
  const fur = `pet-dog-fur-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* The fur, and the same shading for each lid, shifted by how far that lid slides in
            (pet-eye.tsx), so a closed or squinting eye blends into the fur. */}
        {(
          [
            ["", 0],
            ["-up", -11.99],
            ["-down", 6.51],
          ] as const
        ).map(([part, dy]) => (
          <radialGradient key={part} id={`${fur}${part}`} gradientUnits="userSpaceOnUse" cx="45" cy="36" r="41" gradientTransform={`translate(0 ${dy})`}>
            <stop offset="0%" stopColor={HONEY_LIGHT} />
            <stop offset="55%" stopColor={HONEY} />
            <stop offset="100%" stopColor={HONEY_EDGE} />
          </radialGradient>
        ))}
      </defs>
      <g className="pet-dog">
        <ellipse className="pet-shadow" cx="50" cy="108" rx="26" ry="3.2" fill={NAVY} opacity="0.1" />
        {/* A short tail peeking out at the side. */}
        <g className="pet-tail">
          <path d="M70 98 C78 98 82 92 80 86" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
          <path d="M70 98 C78 98 82 92 80 86" fill="none" stroke={HONEY} strokeWidth="3.6" strokeLinecap="round" />
        </g>
        <g className="pet-body">
          <path d="M28 105 C26 85 34 73 50 73 C66 73 74 85 72 105 Z" fill={`url(#${fur})`} {...LINE} />
          <path d="M40 105 C40 89 44 81 50 81 C56 81 60 89 60 105 Z" fill={CREAM} />
          <g className="pet-paw-l">
            <ellipse cx="40" cy="105" rx="7" ry="4.5" fill={CREAM} {...LINE} strokeWidth={1.8} />
          </g>
          <g className="pet-paw-r">
            <ellipse cx="60" cy="105" rx="7" ry="4.5" fill={CREAM} {...LINE} strokeWidth={1.8} />
          </g>
          {/* Kept empty so the motion code finds them: this look has no tag. */}
          <g className="pet-tag" />
        </g>

        <g className="pet-head">
          <g className="pet-ear pet-ear-l">
            <path d="M25 31 C14 31 12 53 20 59 C26 63 30 53 30 45 Z" fill={HONEY_D} {...LINE} />
          </g>
          <g className="pet-ear pet-ear-r">
            <path d="M72 25 C84 19 90 35 84 45 C80 51 74 45 72 39 Z" fill={HONEY_D} {...LINE} />
          </g>
          <path d={HEAD} fill={`url(#${fur})`} {...LINE} />
          {/* The white blaze and muzzle. */}
          <path d="M50 21 C47 31 44 39 43 49 L57 49 C56 39 53 31 50 21 Z" fill={CREAM} />
          <ellipse cx="50" cy="58" rx="13" ry="10" fill={CREAM} />
          <g className="pet-blush">
            <ellipse cx="30" cy="58" rx="4.4" ry="2.4" fill={BLUSH} opacity="0.75" />
            <ellipse cx="70" cy="58" rx="4.4" ry="2.4" fill={BLUSH} opacity="0.75" />
          </g>

          <PetEye cx={37} cy={48} side="l" size={4.6} lid={`url(#${fur}-up)`} lidDown={`url(#${fur}-down)`} />
          <PetEye cx={63} cy={48} side="r" size={4.6} lid={`url(#${fur}-up)`} lidDown={`url(#${fur}-down)`} />
          {/* The happy squint on a hover: two soft arcs. */}
          <g className="pet-squint" fill="none" stroke={NAVY} strokeWidth="2.6" strokeLinecap="round">
            <path d="M32 49 Q37 43 42 49" />
            <path d="M58 49 Q63 43 68 49" />
          </g>

          <ellipse cx="50" cy="55" rx="3.6" ry="2.6" fill={NAVY} />
          <circle cx="49" cy="54.3" r="0.9" fill="#fff" opacity="0.8" />
          <path className="pet-tongue-tip" d="M48.6 61 C48.8 63.4 51.2 63.4 51.4 61 Z" fill={TONGUE} />
          <g className="pet-woof-mouth">
            <path d="M46 59.5 Q50 66.5 54 59.5 Z" fill="#8A2E44" stroke={NAVY} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M47.8 62.6 Q50 64.6 52.2 62.6 Q50 61.6 47.8 62.6 Z" fill={TONGUE} />
          </g>
          <g className="pet-tongue">
            <path d="M48 60.5 C48 65 52 65 52 60.5 Z" fill={TONGUE} stroke={NAVY} strokeWidth="0.8" strokeLinejoin="round" />
          </g>
          <path className="pet-mouth" d="M45.5 59.5 Q47.8 62.5 50 59.5 Q52.2 62.5 54.5 59.5" fill="none" stroke={NAVY} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          {/* Sad (out of credits): a small frown in place of the "ω". */}
          <path className="pet-frown" d="M46.4 62.6 Q50 59 53.6 62.6" fill="none" stroke={NAVY} strokeWidth="1.7" strokeLinecap="round" />
        </g>

        {/* Kept empty so the motion code finds them: this look drops no crumbs. */}
        <g className="pet-crumbs">
          <g className="pet-crumb pet-crumb-a" />
          <g className="pet-crumb pet-crumb-b" />
        </g>
      </g>

      <g className="pet-z" fill="none" stroke={NAVY} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M78 22 H84 L78 28 H84" />
        <path d="M86 10 H90 L86 14 H90" opacity="0.75" />
      </g>
    </svg>
  );
}
