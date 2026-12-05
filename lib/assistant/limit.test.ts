import { describe, expect, it } from "vitest";
import { createLimiter, questionLimiter } from "@/lib/assistant/limit";

// The cases of contracts/assistant.md §2.

const HOUR = 3_600_000;
const START = 1_000_000_000;

function takes(limiter: ReturnType<typeof createLimiter>, userId: string, nowMs: number, count: number) {
  return Array.from({ length: count }, () => limiter.tryTake(userId, nowMs));
}

const twentyAnHour = () => createLimiter({ max: 20, windowMs: HOUR });

describe("createLimiter", () => {
  it("allows 20 takes at the same moment and refuses the 21st", () => {
    const limiter = twentyAnHour();

    expect(takes(limiter, "a", START, 20)).toEqual(Array(20).fill(true));
    expect(limiter.tryTake("a", START)).toBe(false);
  });

  it("does not record a refused take", () => {
    const limiter = createLimiter({ max: 1, windowMs: HOUR });
    limiter.tryTake("a", START);

    expect(limiter.tryTake("a", START + HOUR - 1)).toBe(false);
    // Had the refused take been recorded, it would still fill the window here.
    expect(limiter.tryTake("a", START + HOUR)).toBe(true);
  });

  it("still refuses one millisecond before the window ends", () => {
    const limiter = twentyAnHour();
    takes(limiter, "a", START, 20);

    expect(limiter.tryTake("a", START + HOUR - 1)).toBe(false);
  });

  it("allows a take exactly windowMs after the first one", () => {
    const limiter = twentyAnHour();
    limiter.tryTake("a", START);
    takes(limiter, "a", START + 1000, 19);

    expect(limiter.tryTake("a", START + HOUR)).toBe(true);
    // Only the first take has left the window.
    expect(limiter.tryTake("a", START + HOUR)).toBe(false);
  });

  it("counts each user on their own", () => {
    const limiter = twentyAnHour();
    takes(limiter, "a", START, 20);

    expect(limiter.tryTake("b", START)).toBe(true);
    expect(limiter.tryTake("a", START)).toBe(false);
  });

  it("works with max: 1", () => {
    const limiter = createLimiter({ max: 1, windowMs: HOUR });

    expect(limiter.tryTake("a", START)).toBe(true);
    expect(limiter.tryTake("a", START)).toBe(false);
    expect(limiter.tryTake("a", START + HOUR)).toBe(true);
  });
});

// 006 Story 12 check 3: what is left for one person, and when the oldest take leaves the window.
describe("remaining and freesAt", () => {
  it("a new user has all of max left and nothing to wait for", () => {
    const limiter = twentyAnHour();

    expect(limiter.remaining("a", START)).toBe(20);
    expect(limiter.freesAt("a", START)).toBeNull();
  });

  it("counts down with each take, and only for that user", () => {
    const limiter = twentyAnHour();
    takes(limiter, "a", START, 2);

    expect(limiter.remaining("a", START)).toBe(18);
    expect(limiter.remaining("b", START)).toBe(20);
  });

  it("is 0 after max takes, and a refused take changes nothing", () => {
    const limiter = twentyAnHour();
    takes(limiter, "a", START, 21);

    expect(limiter.remaining("a", START)).toBe(0);
  });

  it("does not take one itself", () => {
    const limiter = createLimiter({ max: 1, windowMs: HOUR });
    limiter.remaining("a", START);
    limiter.freesAt("a", START);

    expect(limiter.tryTake("a", START)).toBe(true);
  });

  it("freesAt is when the oldest take in the window leaves it", () => {
    const limiter = twentyAnHour();
    limiter.tryTake("a", START);
    takes(limiter, "a", START + 5000, 19);

    expect(limiter.freesAt("a", START + 6000)).toBe(START + HOUR);
    // One millisecond before, still 0 left; at that moment, one is back.
    expect(limiter.remaining("a", START + HOUR - 1)).toBe(0);
    expect(limiter.remaining("a", START + HOUR)).toBe(1);
    expect(limiter.freesAt("a", START + HOUR)).toBe(START + 5000 + HOUR);
  });

  it("everything is back once the window has passed", () => {
    const limiter = twentyAnHour();
    takes(limiter, "a", START, 20);

    expect(limiter.remaining("a", START + HOUR)).toBe(20);
    expect(limiter.freesAt("a", START + HOUR)).toBeNull();
  });
});

describe("questionLimiter", () => {
  it("allows 20 questions an hour", () => {
    expect(takes(questionLimiter, "limit-test", START, 21)).toEqual([...Array(20).fill(true), false]);
    expect(questionLimiter.tryTake("limit-test", START + HOUR)).toBe(true);
  });
});
