"use client";

import { useLayoutEffect, useRef } from "react";
import { isMotionOff } from "@/components/shell/device-settings";
import { arrivalOrder, ARRIVAL } from "@/components/ui/arrival-order";

// The page the browser loaded first is already on screen when script runs: it doesn't rise again.
let seenFirstPage = false;

/**
 * Cards rise into place once when a page arrives (Story 12 check 36): each card in view settles
 * from 6 px lower and half faded, one after another, 40 ms apart and at most a few, so the page is whole in about a
 * third of a second. It runs when the page mounts, before it is painted, so nothing flashes; a change
 * of view on the same page keeps the page mounted and plays nothing. Off under reduced motion and
 * with animations off. Rendered hidden inside the page frame (components/ui/page.tsx).
 */
export function Arrival() {
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!seenFirstPage) {
      seenFirstPage = true;
      return;
    }
    const page = marker.current?.parentElement;
    if (!page || isMotionOff() || typeof page.animate !== "function") return;
    const cards = [...page.querySelectorAll<HTMLElement>(".astryx-card")].filter((card) => !card.parentElement?.closest(".astryx-card"));
    const boxes = cards.map((card) => card.getBoundingClientRect());
    const order = arrivalOrder(boxes, window.innerHeight);
    const running = order.map(({ index, delay }) =>
      cards[index].animate([{ opacity: ARRIVAL.from, transform: `translateY(${ARRIVAL.rise}px)` }, { opacity: 1, transform: "none" }], {
        duration: ARRIVAL.duration,
        delay,
        easing: ARRIVAL.easing,
        fill: "backwards",
      }),
    );
    return () => running.forEach((animation) => animation.cancel());
  }, []);
  return <span ref={marker} hidden aria-hidden="true" />;
}
