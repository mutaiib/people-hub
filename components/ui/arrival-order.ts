// The order and timing of the cards rising in on a page's arrival (Story 12 check 36). Plain, so
// the rule is easy to test: only cards in view rise, top to bottom and left to right, 40 ms apart,
// and no more than MAX_STAGGERED wait, so the whole page is in place in about a third of a second.

export const ARRIVAL = {
  /** How far a card rises, in px. */
  rise: 6,
  /** Where its fade starts: already half there, so the page reads from the first frame. */
  from: 0.5,
  duration: 240,
  stagger: 40,
  /** Cards after this many start together with the last one. */
  maxStaggered: 5,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
} as const;

type Box = { top: number; left: number; bottom: number };

/** The cards to animate (by index) and each one's delay in ms. Cards outside the view are left still. */
export function arrivalOrder(boxes: Box[], viewHeight: number): { index: number; delay: number }[] {
  const inView = boxes
    .map((box, index) => ({ box, index }))
    .filter(({ box }) => box.bottom > 0 && box.top < viewHeight)
    // Cards in one row (tops within 8 px) go left to right.
    .sort((a, b) => (Math.abs(a.box.top - b.box.top) > 8 ? a.box.top - b.box.top : a.box.left - b.box.left));
  return inView.map(({ index }, position) => ({ index, delay: Math.min(position, ARRIVAL.maxStaggered) * ARRIVAL.stagger }));
}
