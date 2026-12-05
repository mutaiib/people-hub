import { describe, expect, it, vi } from "vitest";

// The short date hides the year of today, so the clock is fixed.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));

import { onboardingCount, seeAllApprovals, weekLine } from "./text";

describe("Home text", () => {
  it("counts the requests behind the link", () => {
    expect(seeAllApprovals(12)).toBe("See all 12 in Approvals");
  });

  it("counts who is onboarding", () => {
    expect(onboardingCount(1)).toBe("1 person is onboarding");
    expect(onboardingCount(5)).toBe("5 people are onboarding");
  });

  it("writes the week as two dates", () => {
    expect(weekLine("2026-11-30", "2026-12-06")).toBe("Mon 30 Nov to Sun 6 Dec");
  });
});
