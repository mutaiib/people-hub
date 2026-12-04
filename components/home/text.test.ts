import { describe, expect, it } from "vitest";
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
    expect(weekLine("2026-11-30", "2026-12-06")).toBe("30 November 2026 to 6 December 2026");
  });
});
