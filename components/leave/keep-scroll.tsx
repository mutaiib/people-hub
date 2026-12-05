"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

let saved: { top: number; main: number; at: number } | null = null;

/** A save that comes back later than this was refused or abandoned: its position is stale. */
const FRESH_MS = 10_000;

function mainElement(): HTMLElement | null {
  return document.getElementById("astryx-app-shell-main");
}

/** Remember where the page is scrolled, just before a dialog's save reloads the page. */
export function rememberScroll() {
  saved = { top: window.scrollY, main: mainElement()?.scrollTop ?? 0, at: Date.now() };
}

/**
 * Puts the page back where `rememberScroll` found it once the saved page has loaded (006 Story 11
 * check 38): removing a holiday must not send the person back to the top. It renders nothing and
 * runs when the address changes.
 */
export function KeepScroll() {
  const address = useSearchParams().toString();
  useEffect(() => {
    if (!saved) return;
    const { top, main, at } = saved;
    saved = null;
    if (Date.now() - at > FRESH_MS) return;
    const restore = () => {
      window.scrollTo({ top, behavior: "instant" });
      const element = mainElement();
      if (element) element.scrollTop = main;
    };
    restore();
    const frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [address]);
  return null;
}
