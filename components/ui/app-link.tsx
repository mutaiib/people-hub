"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { useViewLinkGo } from "@/components/ui/view-change";
import { isPlainClick } from "@/components/ui/view-pending";
import { keepsScroll } from "@/components/ui/view-scroll";

/**
 * The link every Astryx link renders (app/providers.tsx). It is Next's link, except that a link
 * which only changes the view of the page the person is on keeps their scroll (view-scroll.ts), and
 * a link inside ViewLinks (tabs, a pager) changes the view in place with loading feedback
 * (view-change.tsx, Story 12 check 35).
 */
export function AppLink(props: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const go = useViewLinkGo();
  // Read from the address, not useSearchParams, so a link needs no Suspense boundary around it.
  // The scroll choice only matters at the click, after the page has loaded.
  const search = typeof window === "undefined" ? "" : window.location.search;
  const href = typeof props.href === "string" ? props.href : null;
  const keep = props.scroll === undefined && href !== null && keepsScroll(href, { pathname, search });
  if (!go || href === null) return <Link {...props} scroll={keep ? false : props.scroll} />;
  const { onClick } = props;
  return (
    <Link
      {...props}
      scroll={keep ? false : props.scroll}
      onClick={(event) => {
        onClick?.(event);
        const anchor = event.currentTarget;
        if (!isPlainClick(event, { target: anchor.getAttribute("target"), download: anchor.hasAttribute("download") })) return;
        // Only a view of this page: a link to another page goes the usual way.
        if (new URL(anchor.href).pathname !== window.location.pathname) return;
        event.preventDefault();
        go(href, { replace: props.replace ?? false, scroll: props.scroll ?? undefined });
      }}
    />
  );
}
