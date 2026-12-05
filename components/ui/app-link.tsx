"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { keepsScroll } from "@/components/ui/view-scroll";

/**
 * The link every Astryx link renders (app/providers.tsx). It is Next's link, except that a link
 * which only changes the view of the page the person is on keeps their scroll (view-scroll.ts).
 */
export function AppLink(props: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  // Read from the address, not useSearchParams, so a link needs no Suspense boundary around it.
  // The scroll choice only matters at the click, after the page has loaded.
  const search = typeof window === "undefined" ? "" : window.location.search;
  const href = typeof props.href === "string" ? props.href : null;
  const keep = props.scroll === undefined && href !== null && keepsScroll(href, { pathname, search });
  return <Link {...props} scroll={keep ? false : props.scroll} />;
}
