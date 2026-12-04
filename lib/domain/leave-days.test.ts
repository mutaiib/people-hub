import { describe, expect, it } from "vitest";
import { countWorkingDays, isWorkingDay, yearOf } from "@/lib/domain/leave-days";

// Working days, half days and the year of a date (contracts/changes.md §1 "leave-days.ts";
// data-model.md "Worked-out values"; FR-010, FR-011, FR-043; LV-3).
//
// The week used below, with real 2026 dates:
//
//   Mon 2 Mar · Tue 3 · Wed 4 · Thu 5 · Fri 6 · Sat 7 · Sun 8 · Mon 9

const NONE: ReadonlySet<string> = new Set();

describe("countWorkingDays: ranges", () => {
  it("counts Monday to Friday of one week as 5", () => {
    expect(countWorkingDays("2026-03-02", "2026-03-06", false, NONE)).toBe(5);
  });

  it("counts one Wednesday as 1", () => {
    expect(countWorkingDays("2026-03-04", "2026-03-04", false, NONE)).toBe(1);
  });

  it("counts Thursday to the next Monday as 3", () => {
    expect(countWorkingDays("2026-03-05", "2026-03-09", false, NONE)).toBe(3);
  });

  it("counts Friday to Monday as 2", () => {
    expect(countWorkingDays("2026-03-06", "2026-03-09", false, NONE)).toBe(2);
  });

  it("counts Saturday to Sunday as 0", () => {
    expect(countWorkingDays("2026-03-07", "2026-03-08", false, NONE)).toBe(0);
  });

  it("counts one Saturday as 0", () => {
    expect(countWorkingDays("2026-03-07", "2026-03-07", false, NONE)).toBe(0);
  });

  it("counts one Sunday as 0", () => {
    expect(countWorkingDays("2026-03-08", "2026-03-08", false, NONE)).toBe(0);
  });

  it("counts a range across a month end: 30 March to 2 April 2026 is 4", () => {
    expect(countWorkingDays("2026-03-30", "2026-04-02", false, NONE)).toBe(4);
  });

  it("counts a range across a leap day: 28 February to 1 March 2028 is 3", () => {
    expect(countWorkingDays("2028-02-28", "2028-03-01", false, NONE)).toBe(3);
  });

  it("returns 0 when the end is before the start", () => {
    expect(countWorkingDays("2026-03-06", "2026-03-02", false, NONE)).toBe(0);
  });
});

describe("countWorkingDays: holidays", () => {
  it("counts one fewer for a holiday on a Wednesday inside the range", () => {
    const holidays = new Set(["2026-03-04"]);
    expect(countWorkingDays("2026-03-02", "2026-03-06", false, holidays)).toBe(4);
  });

  it("does not change the count for a holiday on a Saturday inside the range", () => {
    const holidays = new Set(["2026-03-07"]);
    expect(countWorkingDays("2026-03-05", "2026-03-09", false, holidays)).toBe(3);
  });

  it("counts a range that is one holiday on a weekday as 0", () => {
    const holidays = new Set(["2026-03-04"]);
    expect(countWorkingDays("2026-03-04", "2026-03-04", false, holidays)).toBe(0);
  });

  it("counts Monday to Friday with two holidays in that week as 3", () => {
    const holidays = new Set(["2026-03-03", "2026-03-05"]);
    expect(countWorkingDays("2026-03-02", "2026-03-06", false, holidays)).toBe(3);
  });

  it("does not change the holiday set passed in", () => {
    const holidays = new Set(["2026-03-04", "2026-03-07"]);
    countWorkingDays("2026-03-02", "2026-03-09", false, holidays);
    countWorkingDays("2026-03-04", "2026-03-04", true, holidays);
    isWorkingDay("2026-03-04", holidays);
    expect([...holidays]).toEqual(["2026-03-04", "2026-03-07"]);
  });
});

describe("countWorkingDays: half days", () => {
  it("counts a half day on a working day as 0.5", () => {
    expect(countWorkingDays("2026-03-04", "2026-03-04", true, NONE)).toBe(0.5);
  });

  it("counts a half day on a Saturday as 0", () => {
    expect(countWorkingDays("2026-03-07", "2026-03-07", true, NONE)).toBe(0);
  });

  it("counts a half day on a holiday as 0", () => {
    const holidays = new Set(["2026-03-04"]);
    expect(countWorkingDays("2026-03-04", "2026-03-04", true, holidays)).toBe(0);
  });
});

describe("isWorkingDay", () => {
  it("is true for a Friday", () => {
    expect(isWorkingDay("2026-03-06", NONE)).toBe(true);
  });

  it("is false for a Saturday", () => {
    expect(isWorkingDay("2026-03-07", NONE)).toBe(false);
  });

  it("is false for a Monday that is a holiday", () => {
    expect(isWorkingDay("2026-03-02", new Set(["2026-03-02"]))).toBe(false);
  });
});

describe("yearOf", () => {
  it("gives 2027 for 2027-01-04", () => {
    expect(yearOf("2027-01-04")).toBe(2027);
  });
});
