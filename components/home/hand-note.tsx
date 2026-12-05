"use client";

import { useEffect, useRef } from "react";

const SEEN_KEY = "ph-hand-note-drawn";

/**
 * The handwritten job title and team beside Home's greeting (owner, 5 Dec, check 39). It writes
 * itself in once per visit; after that it is simply there.
 */
export function HandNote({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) ref.current?.classList.add("is-drawn");
      else sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Storage refused: draw it each time, which is harmless.
    }
  }, []);
  return (
    <span ref={ref} className="ph-hand-note">
      {text}
    </span>
  );
}
