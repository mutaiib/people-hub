import { describe, expect, it, vi } from "vitest";

// The short date hides the year of today, so the clock is fixed.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));

import { weekLine } from "./text";

describe("Home text", () => {
  it("writes the week as two dates", () => {
    expect(weekLine("2026-11-30", "2026-12-06")).toBe("Mon 30 Nov – Sun 6 Dec");
  });
});
