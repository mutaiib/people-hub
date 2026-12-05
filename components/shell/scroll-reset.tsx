"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * A new page opens at its top (Story 12 check 7). The app scrolls inside its content box, not the
 * window, and Next resets only the window, so this resets the box when the page changes. A change
 * of view on the same page (a tab, a switch, a filter) keeps the scroll (components/ui/view-scroll.ts).
 */
export function ScrollReset() {
  const pathname = usePathname();
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    document.querySelector(".astryx-layout-content")?.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}
