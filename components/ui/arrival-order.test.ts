import { describe, expect, it } from "vitest";
import { ARRIVAL, arrivalOrder } from "@/components/ui/arrival-order";

const box = (top: number, left: number, height = 100) => ({ top, left, bottom: top + height });

describe("arrivalOrder", () => {
  it("rises the cards in view top to bottom, 40 ms apart", () => {
    expect(arrivalOrder([box(300, 0), box(100, 0)], 900)).toEqual([
      { index: 1, delay: 0 },
      { index: 0, delay: ARRIVAL.stagger },
    ]);
  });

  it("takes the cards of one row left to right", () => {
    expect(arrivalOrder([box(104, 600), box(100, 0)], 900).map(({ index }) => index)).toEqual([1, 0]);
  });

  it("leaves cards outside the view still", () => {
    expect(arrivalOrder([box(100, 0), box(950, 0), box(-300, 0, 200)], 900)).toEqual([{ index: 0, delay: 0 }]);
  });

  it("caps the wait, so a page of many cards is whole quickly", () => {
    const delays = arrivalOrder(Array.from({ length: 9 }, (_, i) => box(i * 80, 0, 60)), 900).map(({ delay }) => delay);
    expect(Math.max(...delays)).toBe(ARRIVAL.maxStaggered * ARRIVAL.stagger);
    expect(delays.slice(0, 3)).toEqual([0, 40, 80]);
  });
});
