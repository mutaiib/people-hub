import { describe, expect, it } from "vitest";
import { addDays, isCalendarDate, todayInZone } from "@/lib/domain/dates";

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

// isCalendarDate(text): true only for a real date written YYYY-MM-DD
// (002 contracts/changes.md section 3, "dates.ts").

describe("isCalendarDate", () => {
  it("refuses 29 February in a year that is not a leap year", () => {
    expect(isCalendarDate("2026-02-29")).toBe(false);
  });

  it("accepts 29 February in a leap year", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
  });

  it("refuses month 13", () => {
    expect(isCalendarDate("2026-13-01")).toBe(false);
  });

  it("refuses a month and day without leading zeros", () => {
    expect(isCalendarDate("2026-1-5")).toBe(false);
  });

  it("refuses empty text", () => {
    expect(isCalendarDate("")).toBe(false);
  });

  it("refuses a word", () => {
    expect(isCalendarDate("tomorrow")).toBe(false);
  });
});

// addDays(date, n): calendar-day maths on YYYY-MM-DD text, in UTC
// (002 contracts/changes.md section 3, the cases under "onboarding-copy.ts").

describe("addDays", () => {
  it("gives the same date for 0 days", () => {
    expect(addDays("2026-01-30", 0)).toBe("2026-01-30");
  });

  it("crosses a month end", () => {
    expect(addDays("2026-01-30", 5)).toBe("2026-02-04");
  });

  it("crosses a year end", () => {
    expect(addDays("2026-12-30", 5)).toBe("2027-01-04");
  });

  it("lands on a leap day", () => {
    expect(addDays("2028-02-27", 2)).toBe("2028-02-29");
  });

  it("goes back a day across a month start", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  // Amendment B2: addDays throws if `date` is not a real calendar date.
  it("throws for a word", () => {
    expect(() => addDays("tomorrow", 1)).toThrow();
  });

  it("throws for 30 February", () => {
    expect(() => addDays("2026-02-30", 1)).toThrow();
  });

  // Amendment B4: addDays throws if its result is not a real YYYY-MM-DD date.
  it("throws when the result is past year 9999", () => {
    expect(() => addDays("9999-12-20", 30)).toThrow();
  });
});
