"use client";

import { useSyncExternalStore } from "react";
import { SideNav } from "@astryxdesign/core/SideNav";

/** Tablet widths, where the menu shrinks to its icons (006 Story 12 check 26). Phones (< 768) use the tab bar. */
const TABLET = "(min-width: 768px) and (max-width: 1100px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(TABLET);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The side menu. From 768 to 1100 px wide it is a narrow rail of icons, each with its name on hover
 * and for screen readers, so lists have the room to keep names and dates on one line. It changes
 * only with the window's width, never on a click.
 */
export function SideRail(props: Omit<React.ComponentProps<typeof SideNav>, "collapsible">) {
  const isTablet = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(TABLET).matches,
    () => false,
  );
  return <SideNav {...props} collapsible={{ isCollapsed: isTablet, onCollapsedChange: () => {}, hasButton: false }} />;
}
