import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatDays, formatRequestDates } from "./format";

describe("formatDate", () => {
  it("writes the day, month name and year", () => {
    expect(formatDate("2026-12-03")).toBe("3 December 2026");
  });

  // The join date field shows a refused value through this. A crafted post can send one that is not
  // a real date; it must come back as typed, not throw (and lose the form) or show another date.
  it.each(["2026-13-01", "2026-02-30", "tomorrow"])("gives back %s as it is when it is not a real date", (text) => {
    expect(formatDate(text)).toBe(text);
  });
});

// B8: formatDate asks the one date rule, lib/domain/dates.ts, what a real date is.
describe("formatDate follows isCalendarDate", () => {
  it("gives back a year below 100 as it is, as the date rule refuses it", () => {
    expect(formatDate("0050-01-01")).toBe("0050-01-01");
  });
});

describe("how numbers and dates show", () => {
  it("counts days", () => {
    expect(formatDays(0.5)).toBe("0.5 days");
    expect(formatDays(1)).toBe("1 day");
  });

  it("shows the dates of a request", () => {
    expect(formatRequestDates("2026-03-03", "2026-03-05", false)).toBe("3 March 2026 to 5 March 2026");
    expect(formatRequestDates("2026-03-03", "2026-03-03", true)).toBe("3 March 2026 (half day)");
  });
});

describe("formatDateTime", () => {
  it("writes the moment in the time zone passed in, on a 24-hour clock", () => {
    expect(formatDateTime("2026-12-04T20:00:00.000Z", "Asia/Kolkata")).toBe("5 December 2026, 01:30");
  });

  it("writes midnight as 00:00", () => {
    expect(formatDateTime("2026-12-04T00:00:00.000Z", "UTC")).toBe("4 December 2026, 00:00");
  });
});
