import { describe, expect, it } from "vitest";
import { todayInZone } from "@/lib/domain/dates";

// todayInZone(zone, now): the calendar date in the company time zone, as YYYY-MM-DD
// (research.md sections 6 and 7, FR-021).

describe("todayInZone", () => {
  it("gives the same day at 23:30 in Kolkata", () => {
    expect(todayInZone("Asia/Kolkata", new Date("2026-12-03T18:00:00Z"))).toBe("2026-12-03");
  });

  it("gives the next day at 00:30 in Kolkata", () => {
    expect(todayInZone("Asia/Kolkata", new Date("2026-12-03T19:00:00Z"))).toBe("2026-12-04");
  });
});
