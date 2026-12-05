import { describe, expect, it } from "vitest";
import { lastDateThatFits } from "@/components/leave/last-fit";

// Apply's end-date cap (006 Story 12 check 9; T159): the last end date whose working days fit the
// days left, counted as the server counts them (weekends and holidays skipped, each year against its
// own days). Only a preview: the server checks again on Send.

const NO_HOLIDAYS = new Set<string>();
const LATEST = "2027-12-31";
const left = (thisYear: number | null, nextYear: number | null = thisYear) => (year: number) => (year === 2026 ? thisYear : nextYear);

describe("lastDateThatFits", () => {
  it("2 days left from Mon 14 Dec: up to Tue 15 Dec", () => {
    expect(lastDateThatFits("2026-12-14", left(2), NO_HOLIDAYS, LATEST)).toBe("2026-12-15");
  });

  it("1.5 days left from Mon 14 Dec: one full day, so Mon 14 Dec", () => {
    expect(lastDateThatFits("2026-12-14", left(1.5), NO_HOLIDAYS, LATEST)).toBe("2026-12-14");
  });

  it("skips weekends: 2 days from Fri 11 Dec runs to Mon 14 Dec", () => {
    expect(lastDateThatFits("2026-12-11", left(2), NO_HOLIDAYS, LATEST)).toBe("2026-12-14");
  });

  it("skips holidays: 2 days from Thu 24 Dec with Christmas off runs to Mon 28 Dec", () => {
    expect(lastDateThatFits("2026-12-24", left(2), new Set(["2026-12-25"]), LATEST)).toBe("2026-12-28");
  });

  it("no limit: null", () => {
    expect(lastDateThatFits("2026-12-14", left(null), NO_HOLIDAYS, LATEST)).toBeNull();
  });

  it("less than a day left: the start itself, for a half day", () => {
    expect(lastDateThatFits("2026-12-14", left(0.5), NO_HOLIDAYS, LATEST)).toBe("2026-12-14");
    expect(lastDateThatFits("2026-12-14", left(0), NO_HOLIDAYS, LATEST)).toBe("2026-12-14");
  });

  it("across New Year, each year's part counts against its own days", () => {
    // Thu 31 Dec uses the last 2026 day; 2027 has 2: Fri 1 Jan and Mon 4 Jan.
    expect(lastDateThatFits("2026-12-31", left(1, 2), NO_HOLIDAYS, LATEST)).toBe("2027-01-04");
    // No 2027 limit: up to the latest date allowed.
    expect(lastDateThatFits("2026-12-31", left(1, null), NO_HOLIDAYS, LATEST)).toBe(LATEST);
  });

  it("never runs past the latest date allowed", () => {
    expect(lastDateThatFits("2027-12-28", left(30), NO_HOLIDAYS, LATEST)).toBe(LATEST);
  });

  it("not a date: null", () => {
    expect(lastDateThatFits("", left(2), NO_HOLIDAYS, LATEST)).toBeNull();
  });
});
