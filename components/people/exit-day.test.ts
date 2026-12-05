import { describe, expect, it } from "vitest";
import { lastWorkingDayOnOrBefore } from "./exit-day";

// The exit form's last working day starts on the last working day on or before today (006 Story 12 check 15).
describe("lastWorkingDayOnOrBefore", () => {
  const none = new Set<string>();

  it("is today on a working day", () => {
    expect(lastWorkingDayOnOrBefore("2026-12-04", none, "2020-01-01")).toBe("2026-12-04");
  });

  it("steps back from a Saturday or Sunday to the Friday", () => {
    expect(lastWorkingDayOnOrBefore("2026-12-05", none, "2020-01-01")).toBe("2026-12-04");
    expect(lastWorkingDayOnOrBefore("2026-12-06", none, "2020-01-01")).toBe("2026-12-04");
  });

  it("steps back over a company holiday too", () => {
    expect(lastWorkingDayOnOrBefore("2026-12-28", new Set(["2026-12-25"]), "2020-01-01")).toBe("2026-12-28");
    expect(lastWorkingDayOnOrBefore("2026-12-27", new Set(["2026-12-25"]), "2020-01-01")).toBe("2026-12-24");
  });

  it("never goes before the join date: then it is today", () => {
    expect(lastWorkingDayOnOrBefore("2026-12-06", none, "2026-12-05")).toBe("2026-12-06");
  });
});
