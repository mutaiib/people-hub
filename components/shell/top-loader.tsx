"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isMotionOff } from "@/components/shell/device-settings";

const SHOW_AFTER_MS = 120;
const SAFETY_MS = 10_000;
const FORM_SETTLE_MS = 350;
const FADE_MS = 200;

/** The page's arrival: the path or the search changed. Starting the line is done in the click below. */
function Line() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const finishRef = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current;
    const barEl = bar.current;
    if (!el || !barEl) return;
    let phase: "idle" | "waiting" | "shown" = "idle";
    let formMode = false;
    let pending = 0;
    let showTimer: number | undefined;
    let safetyTimer: number | undefined;
    let endTimer: number | undefined;
    let settleTimer: number | undefined;
    const reduced = () => isMotionOff();

    /** Sit over the main area only: the menu is left alone. */
    const place = () => {
      const side = document.querySelector(".astryx-app-shell-sidenav");
      const rect = side?.getBoundingClientRect();
      const edge = rect && rect.left >= 0 && rect.width > 0 ? rect.right : 0;
      el.style.left = `${Math.min(edge, window.innerWidth * 0.5)}px`;
    };

    const reset = () => {
      el.dataset.state = "idle";
      barEl.style.transition = "none";
      barEl.style.transform = "scaleX(0)";
      el.style.opacity = "0";
      el.style.transition = "none";
    };

    const show = () => {
      phase = "shown";
      place();
      window.clearTimeout(endTimer);
      el.style.transition = "none";
      barEl.style.transition = "none";
      if (reduced()) {
        barEl.style.transform = "scaleX(1)";
        el.style.opacity = "1";
      } else {
        barEl.style.transform = "scaleX(0.06)";
        el.style.opacity = "1";
        void barEl.offsetWidth;
        barEl.style.transition = "transform 9s cubic-bezier(0.08, 0.7, 0.2, 1)";
        barEl.style.transform = "scaleX(0.85)";
      }
      el.dataset.state = "active";
    };

    const finish = () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(safetyTimer);
      window.clearTimeout(settleTimer);
      formMode = false;
      if (phase === "idle") return;
      const wasShown = phase === "shown";
      phase = "idle";
      if (!wasShown) {
        reset();
        return;
      }
      if (reduced()) {
        reset();
        return;
      }
      el.dataset.state = "done";
      barEl.style.transition = "transform 160ms ease-out";
      barEl.style.transform = "scaleX(1)";
      endTimer = window.setTimeout(() => {
        el.style.transition = `opacity ${FADE_MS}ms ease-out`;
        el.style.opacity = "0";
        endTimer = window.setTimeout(reset, FADE_MS + 20);
      }, 160);
    };
    finishRef.current = finish;

    const start = () => {
      if (phase !== "idle") return;
      window.clearTimeout(endTimer);
      reset();
      phase = "waiting";
      showTimer = window.setTimeout(show, SHOW_AFTER_MS);
      safetyTimer = window.setTimeout(finish, SAFETY_MS);
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented && !(event.target instanceof Element && event.target.closest("a[href]"))) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (!/^https?:$/.test(url.protocol)) return;
      const here = new URL(window.location.href);
      if (url.pathname === here.pathname && url.search === here.search) return; // same page or a hash link
      start();
    };

    const onSubmit = () => {
      formMode = true;
      start();
    };

    // A form that does not leave the page: the line ends once its requests have settled.
    const realFetch = window.fetch;
    window.fetch = function (...args: Parameters<typeof fetch>) {
      if (!formMode) return realFetch.apply(this, args);
      pending += 1;
      window.clearTimeout(settleTimer);
      return realFetch.apply(this, args).finally(() => {
        pending -= 1;
        if (pending <= 0 && formMode) {
          pending = 0;
          settleTimer = window.setTimeout(finish, FORM_SETTLE_MS);
        }
      });
    };

    reset();
    place();
    window.addEventListener("resize", place);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      window.fetch = realFetch;
      window.removeEventListener("resize", place);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.clearTimeout(showTimer);
      window.clearTimeout(safetyTimer);
      window.clearTimeout(endTimer);
      window.clearTimeout(settleTimer);
    };
  }, []);

  useEffect(() => {
    finishRef.current();
  }, [pathname, search]);

  return (
    <div ref={root} className="ph-top-loader" data-state="idle" aria-hidden="true">
      <div ref={bar} className="ph-top-loader-bar" />
    </div>
  );
}

/** The thin navy line at the top of the page while a page loads. Quick loads show nothing. */
export function TopLoader() {
  return (
    <Suspense fallback={null}>
      <Line />
    </Suspense>
  );
}
