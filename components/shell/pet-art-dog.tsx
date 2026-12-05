"use client";

import { useId } from "react";
import { PetEye } from "@/components/shell/pet-eye";

// Biscuit, version "dog" (006 check 39): literally a biscuit pup. A chibi pup whose big head is a
// round, slightly square shortbread biscuit with 14 soft scallops, baked golden (light in the
// middle, toasty at the rim) with three docking-hole freckles. One ear stands up; the other has a
// bite out of its tip, like a nibbled biscuit. A navy heart nose, low wide glossy eyes, blush ovals,
// a navy bandana knotted at the side with a tiny calendar-page tag, and a short curled tail. A happy
// wag drops a crumb or two. Clean fills and crisp navy lines, no grain. Each moving part is a group
// with a class, so app/globals.css ("PeopleHub pet") moves it with transforms and opacity only.

const INK = "#1B2A5E";
const COAT = "#F2B53A";
const DEEP = "#D9952A";
const TOAST = "#C47F26";
const CREAM = "#FFF6E3";
const TONGUE = "#E5767C";
const BLUSH = "#F29B8E";
const BEAN = "#F2A0A8";
/** The face around the eyes, for the lids. */
const FACE = "#F8CB63";

const OUTLINE = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const DETAIL = { fill: "none", stroke: INK, strokeWidth: 1, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// Tall enough for the whole pup, its rounded base and its shadow: nothing is cut at the bottom.
const VIEW = { x: 8, y: 0, width: 84, height: 112 } as const;

/** The shortbread head: a squarish round (a superellipse) with 14 soft scallops round its edge. */
function biscuitPath(cx: number, cy: number, rx: number, ry: number): string {
  const points: string[] = [];
  const steps = 160;
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const power = 2 / 2.7;
    const scallop = 1 + 0.03 * Math.cos(14 * t);
    const x = cx + rx * scallop * Math.sign(c) * Math.pow(Math.abs(c), power);
    const y = cy + ry * scallop * Math.sign(s) * Math.pow(Math.abs(s), power);
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${points.join(" ")} Z`;
}

const HEAD = biscuitPath(50, 40, 29, 25.5);

export function PetDogArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const baked = `pet-baked-${id}`;
  const bite = `pet-bite-${id}`;
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        {/* Baked golden: light in the middle, toasty at the rim. */}
        <radialGradient id={baked} cx="50%" cy="46%" r="58%">
          <stop offset="0%" stopColor="#FCD97F" />
          <stop offset="62%" stopColor={COAT} />
          <stop offset="100%" stopColor={TOAST} />
        </radialGradient>
        {/* The nibbled ear: two round bites out of its tip. */}
        <mask id={bite} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="112">
          <rect x="0" y="0" width="100" height="112" fill="#fff" />
          <circle cx="17.2" cy="7.4" r="3.6" fill="#000" />
          <circle cx="21.8" cy="4.6" r="2.6" fill="#000" />
        </mask>
        <mask id={`${bite}-edge`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="112">
          <rect x="0" y="0" width="100" height="112" fill="#fff" />
          <circle cx="17.2" cy="7.4" r="3.6" fill="#000" />
          <circle cx="21.8" cy="4.6" r="2.6" fill="#000" />
        </mask>
        <clipPath id={`${bite}-ear`}>
          <path d="M36.6 22 C35.4 13 30.4 6.6 24.6 5.6 C17 4.6 14.4 10 16.4 15.4 C18 19.6 21.4 23.4 26.6 27.6 Z" />
        </clipPath>
      </defs>

      <g className="pet-dog">
        <ellipse className="pet-shadow" cx="50" cy="107.6" rx="30" ry="3" fill={INK} opacity="0.16" />
        {/* A short curled tail. */}
        <g className="pet-tail">
          <path d="M66 98 C73 99 78 95 77.6 89.6 C77.2 85.4 72.4 85 72 88.4 C71.8 90.4 74 91 75 89.6" fill="none" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M66 98 C73 99 78 95 77.6 89.6 C77.2 85.4 72.4 85 72 88.4 C71.8 90.4 74 91 75 89.6" fill="none" stroke={COAT} strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <g className="pet-body">
          {/* A small body under the big head (chibi). */}
          <path d="M31 104 C30 86 36 68 50 66 C64 68 70 86 69 104 Q69 106.6 65.6 106.6 L34.4 106.6 Q31 106.6 31 104 Z" fill={`url(#${baked})`} {...OUTLINE} />
          <path d="M42 104 C41 92 44.6 80 50 80 C55.4 80 59 92 58 104 Z" fill={CREAM} />
          <g className="pet-paw-r">
            <path d="M51.6 104.6 C51 100.6 52.8 98 57 98 C61.2 98 63 100.6 62.4 104.6 Q62.2 107 57 107 Q51.8 107 51.6 104.6 Z" fill={CREAM} {...OUTLINE} />
            <g fill={BEAN}>
              <ellipse cx="57" cy="104" rx="1.9" ry="1.3" />
              <circle cx="54.2" cy="101.2" r="0.75" />
              <circle cx="57" cy="100.4" r="0.75" />
              <circle cx="59.8" cy="101.2" r="0.75" />
            </g>
          </g>
          <g className="pet-paw-l">
            <path d="M37.6 104.6 C37 100.6 38.8 98 43 98 C47.2 98 49 100.6 48.4 104.6 Q48.2 107 43 107 Q37.8 107 37.6 104.6 Z" fill={CREAM} {...OUTLINE} />
            <g fill={BEAN}>
              <ellipse cx="43" cy="104" rx="1.9" ry="1.3" />
              <circle cx="40.2" cy="101.2" r="0.75" />
              <circle cx="43" cy="100.4" r="0.75" />
              <circle cx="45.8" cy="101.2" r="0.75" />
            </g>
          </g>
          {/* A navy bandana knotted at the side, with a tiny calendar-page tag. */}
          <path d="M34.6 64.4 Q50 71 65.4 64.4 L64 70 Q50 75.6 36 70 Z" fill={INK} />
          <path d="M42 70.6 Q50 73.8 58 70.6 L50 81.4 Z" fill={INK} />
          <circle cx="64.6" cy="67.4" r="2.3" fill={INK} />
          <path d="M65.6 68.6 L70.4 72.6 L67.4 73.4 Z M66 66.2 L71.2 64 L70 66.8 Z" fill={INK} />
          <g className="pet-tag">
            <rect x="46.4" y="76.6" width="7.2" height="7.4" rx="1.2" fill="#fff" stroke={INK} strokeWidth="0.9" />
            <rect x="46.4" y="76.6" width="7.2" height="2.2" rx="1" fill="#E5767C" />
            <path d="M48.4 75.4 V77.8 M51.6 75.4 V77.8" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
          </g>
        </g>

        <g className="pet-head">
          <g className="pet-ear pet-ear-r">
            <path d="M63.4 22 C64.6 13 69.6 6.6 75.4 5.6 C78.6 5 80 8 79.2 11.6 C78 17.2 75.4 21.8 73.4 27.6 Z" fill={`url(#${baked})`} {...OUTLINE} />
            <path d="M68.4 18.4 C69.8 13.6 72.4 10.2 75.4 9" {...DETAIL} strokeWidth={0.8} />
          </g>
          <g className="pet-ear pet-ear-l">
            <g mask={`url(#${bite})`}>
              <path d="M36.6 22 C35.4 13 30.4 6.6 24.6 5.6 C17 4.6 14.4 10 16.4 15.4 C18 19.6 21.4 23.4 26.6 27.6 Z" fill={`url(#${baked})`} {...OUTLINE} />
            </g>
            {/* The bite's edge, inked, so the nibble reads at a small size. */}
            <g clipPath={`url(#${bite}-ear)`} mask={`url(#${bite}-edge)`}>
              <circle cx="17.2" cy="7.4" r="3.6" fill="none" stroke={INK} strokeWidth="3" />
              <circle cx="21.8" cy="4.6" r="2.6" fill="none" stroke={INK} strokeWidth="3" />
            </g>
          </g>

          <path d={HEAD} fill={`url(#${baked})`} {...OUTLINE} strokeWidth={1.7} />
          {/* A soft baked ring just inside the edge, like a shortbread's rim. */}
          <path d={biscuitPath(50, 40, 25.4, 22)} fill="none" stroke={DEEP} strokeWidth="0.8" opacity="0.45" strokeDasharray="0.1 3.2" strokeLinecap="round" />
          {/* Three docking holes on the forehead, in a triangle. */}
          <g fill={TOAST}>
            <circle cx="45.6" cy="22.6" r="1.25" />
            <circle cx="54.4" cy="22.6" r="1.25" />
            <circle cx="50" cy="27.2" r="1.25" />
          </g>
          <g className="pet-blush">
            <ellipse cx="32" cy="50.6" rx="3.8" ry="2.2" fill={BLUSH} opacity="0.6" />
            <ellipse cx="68" cy="50.6" rx="3.8" ry="2.2" fill={BLUSH} opacity="0.6" />
          </g>

          <PetEye cx={38.4} cy={42.4} side="l" size={6} lid={FACE} brow={DEEP} />
          <PetEye cx={61.6} cy={42.4} side="r" size={6} lid={FACE} brow={DEEP} />
          {/* The happy squint on a hover. */}
          <g className="pet-squint" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round">
            <path d="M33 44 Q38.4 37.4 43.8 44" />
            <path d="M56.2 44 Q61.6 37.4 67 44" />
          </g>

          {/* A small navy heart nose. */}
          <path d="M50 52.2 C46.6 49.8 46.2 47.6 47.6 46.6 C48.6 45.9 49.6 46.4 50 47.3 C50.4 46.4 51.4 45.9 52.4 46.6 C53.8 47.6 53.4 49.8 50 52.2 Z" fill={INK} />
          <ellipse cx="48.4" cy="47.4" rx="0.8" ry="0.45" fill="#fff" opacity="0.7" />
          <path className="pet-tongue-tip" d="M49 55 C49.1 56.6 50.9 56.6 51 55 Z" fill={TONGUE} />
          <g className="pet-woof-mouth">
            <path d="M46.6 53.8 C46.6 60 53.4 60 53.4 53.8 C51.8 55 48.2 55 46.6 53.8 Z" fill="#5A1F28" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M48 57.6 C48.8 59 51.2 59 52 57.6 C50.8 56.8 49.2 56.8 48 57.6 Z" fill={TONGUE} />
          </g>
          <g className="pet-tongue">
            <path d="M48.2 54.8 C48.2 59.6 51.8 59.6 51.8 54.8 Z" fill={TONGUE} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
          </g>
          <path d="M46.2 53.6 C47.6 55.6 49.4 55.4 50 53.8 C50.6 55.4 52.4 55.6 53.8 53.6" {...DETAIL} />
        </g>

        {/* Crumbs: a happy wag drops one or two, which bounce once and fade. */}
        <g className="pet-crumbs" fill={DEEP} stroke={INK} strokeWidth="0.5">
          <path className="pet-crumb pet-crumb-a" d="M37 66 l1.6 -0.8 1.2 1.2 -0.6 1.6 -1.8 0.2 Z" />
          <path className="pet-crumb pet-crumb-b" d="M62 67 l1.4 -1 1.2 0.8 -0.2 1.6 -1.6 0.4 Z" />
        </g>
      </g>

      <g className="pet-z" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M76 22 H82 L76 28 H82" />
        <path d="M84 10 H88 L84 14 H88" opacity="0.75" />
      </g>
    </svg>
  );
}
