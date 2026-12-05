"use client";

import { useState } from "react";
import { isMotionOff } from "@/components/shell/device-settings";

/**
 * A number in tabular figures with a fixed minimum width. When the value changes the new number
 * fades in and rises 3 px over 150 ms (`.ph-count-in`, off under reduced motion). It adds no live
 * region of its own: inside one that already exists, the change is read as it is for any text.
 */
export function AnimatedCount({ value, minWidth = "2ch", className = "" }: { value: number | string; minWidth?: string; className?: string }) {
  const [seen, setSeen] = useState(value);
  const [changes, setChanges] = useState(0);
  if (seen !== value) {
    setSeen(value);
    setChanges(changes + 1);
  }
  return (
    <span key={changes} className={`inline-block tabular-nums ${changes > 0 ? "ph-count-in" : ""} ${className}`} style={{ minWidth }}>
      {value}
    </span>
  );
}

/** Plays the same fade and rise on text a component draws for us (Astryx's pager text). */
export function playCountIn(element: Element | null) {
  if (!element || typeof element.animate !== "function") return;
  if (isMotionOff()) return;
  element.animate([{ opacity: 0, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }], { duration: 150, easing: "ease-out" });
}
