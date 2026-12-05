"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { keepsScroll } from "@/components/ui/view-scroll";
import {
  beginPending,
  DEFAULT_REGION,
  delayedFlag,
  isRegionPending,
  PENDING_SHOW_MS,
  regionKeepsScroll,
  roomToKeepScroll,
  subscribePending,
} from "@/components/ui/view-pending";

type Go = (href: string, options?: { replace?: boolean; scroll?: boolean }) => void;

/**
 * Changes the view of the page (Story 12 check 35): the new address loads in a transition, and the
 * region the control drives is pending until the new view arrives. A view of the same page keeps
 * the scroll unless `scroll` says otherwise; another list page starts at its top (view-scroll.ts).
 */
export function useViewChange(region: string = DEFAULT_REGION): { go: Go; isPending: boolean } {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Whether the change on the way keeps the scroll, so its region can hold the page still.
  const keeping = useRef(true);
  useEffect(() => (isPending ? beginPending(region, keeping.current) : undefined), [isPending, region]);
  const go = useCallback<Go>(
    (href, options = {}) => {
      const scroll = options.scroll ?? !keepsScroll(href, { pathname: window.location.pathname, search: window.location.search });
      keeping.current = !scroll;
      startTransition(() => {
        if (options.replace) router.replace(href, { scroll });
        else router.push(href, { scroll });
      });
    },
    [router],
  );
  return { go, isPending };
}

const ViewLinkContext = createContext<Go | null>(null);

/** The way links inside ViewLinks change the view: read by AppLink, the link of every Astryx link. */
export function useViewLinkGo(): Go | null {
  return useContext(ViewLinkContext);
}

/**
 * Links inside (an Astryx TabList or Pagination, which draw their own links) change the view of
 * `region` in place, pending until it arrives. A link to another page, or a click that opens a new
 * tab, is left as it was.
 */
export function ViewLinks({ region = DEFAULT_REGION, children }: { region?: string; children: React.ReactNode }) {
  const { go } = useViewChange(region);
  return <ViewLinkContext value={go}>{children}</ViewLinkContext>;
}

/**
 * The part of the page a control drives. While its change is on the way it is busy for screen
 * readers at once, and after 120 ms it dims under the loading shimmer (`.ph-pending` in
 * globals.css). The shimmer lies over it, so nothing changes size or moves.
 */
export function PendingRegion({ region = DEFAULT_REGION, className = "", children }: { region?: string; className?: string; children: React.ReactNode }) {
  const pending = useSyncExternalStore(subscribePending, () => isRegionPending(region), () => false);
  const [shown, setShown] = useState(false);
  const flag = useRef<ReturnType<typeof delayedFlag> | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // The scroll when the change began, kept until the change has ended.
  const held = useRef<{ top: number; from: React.ReactNode } | null>(null);
  useEffect(() => {
    const next = delayedFlag(PENDING_SHOW_MS, setShown);
    flag.current = next;
    return () => {
      next.dispose();
      flag.current = null;
    };
  }, []);
  useEffect(() => {
    flag.current?.set(pending);
  }, [pending]);
  // A change that keeps the scroll: note where the page is.
  useLayoutEffect(() => {
    if (!pending) {
      held.current = null;
      return;
    }
    if (held.current || !regionKeepsScroll(region)) return;
    const page = scroller();
    if (page) held.current = { top: page.scrollTop, from: children };
  }, [pending, region, children]);
  // The new view arrived. When it is shorter, the page would pull up to its new end and move what
  // is on screen (Story 12 check 7), so the region keeps just enough room under it, and the scroll
  // stays where it was. Before paint, so nothing jumps.
  useLayoutEffect(() => {
    const before = held.current;
    // A change that does not keep the scroll (a new page of a list) starts at the top, so any room
    // kept by an earlier change goes.
    if (!before) {
      if (box.current) box.current.style.minHeight = "";
      return;
    }
    if (before.from === children) return;
    before.from = children;
    const page = scroller();
    const element = box.current;
    if (!page || !element) return;
    element.style.minHeight = "";
    const room = roomToKeepScroll({ scrollTop: before.top, clientHeight: page.clientHeight, scrollHeight: page.scrollHeight });
    if (room > 0) element.style.minHeight = `${element.offsetHeight + room}px`;
    if (page.scrollTop !== before.top) page.scrollTop = before.top;
  }, [children]);
  return (
    <div ref={box} className={`ph-pending ${className}`} aria-busy={pending || undefined} data-shown={(pending && shown) || undefined}>
      <div className="ph-pending-body">{children}</div>
      <div className="ph-pending-veil" aria-hidden="true" />
    </div>
  );
}

/** The box the app scrolls in (the shell's content area), or the page itself. */
function scroller(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".astryx-layout-content") ?? (document.scrollingElement as HTMLElement | null);
}
