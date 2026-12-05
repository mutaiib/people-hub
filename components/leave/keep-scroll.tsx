"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

let saved: { top: number; main: number } | null = null;

function mainElement(): HTMLElement | null {
  return document.getElementById("astryx-app-shell-main");
}

/** Remember where the page is scrolled, just before a dialog's save reloads the page. */
export function rememberScroll() {
  saved = { top: window.scrollY, main: mainElement()?.scrollTop ?? 0 };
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
    const { top, main } = saved;
    saved = null;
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
