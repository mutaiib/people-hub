import { describe, expect, it, vi } from "vitest";

// The short date hides the year of today, so the clock is fixed.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));

import { formatDate, formatDateTime, formatDays, formatDue, formatRelativeDay, formatRequestDates, formatShortDate, formatShortRange, wholeDates } from "./format";

describe("formatDate", () => {
  it("writes the day, month name and year", () => {
    expect(formatDate("2026-12-03")).toBe("Thu 3 Dec");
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
    expect(formatRequestDates("2026-03-03", "2026-03-05", false)).toBe("Tue 3 – Thu 5 Mar");
    expect(formatRequestDates("2026-03-03", "2026-03-03", true)).toBe("Tue 3 Mar (half day)");
  });
});

describe("formatDateTime", () => {
  it("writes the moment in the time zone passed in, on a 24-hour clock", () => {
    expect(formatDateTime("2026-12-04T20:00:00.000Z", "Asia/Kolkata")).toBe("Sat 5 Dec, 01:30");
  });

  it("writes midnight as 00:00", () => {
    expect(formatDateTime("2026-12-04T00:00:00.000Z", "UTC")).toBe("Fri 4 Dec, 00:00");
  });
});

describe("the short dates of the design", () => {
  const today = "2026-12-05";
  it("writes a range with the month once", () => {
    expect(formatShortRange("2026-12-23", "2026-12-24", false, today)).toBe("Wed 23 – Thu 24 Dec");
  });
  it("adds the year only when it is not this year", () => {
    expect(formatShortRange("2027-01-04", "2027-01-05", false, today)).toBe("Mon 4 – Tue 5 Jan 2027");
    expect(formatShortDate("2026-12-14", today)).toBe("Mon 14 Dec");
    expect(formatShortRange("2026-12-30", "2027-01-02", false, today)).toBe("Wed 30 Dec 2026 – Sat 2 Jan 2027");
  });
  it("marks a half day", () => {
    expect(formatShortRange("2026-12-07", "2026-12-07", true, today)).toBe("Mon 7 Dec · half day");
  });
  it("says how far away a day is", () => {
    expect(formatRelativeDay("2026-12-23", today)).toBe("in 18 days");
    expect(formatRelativeDay("2026-12-05", today)).toBe("today");
    expect(formatDue("2026-11-28", today)).toBe("7 days overdue");
    expect(formatDue("2026-12-06", today)).toBe("tomorrow");
  });
});

// Code review, 5 Dec 2026: whether a date shows its year was decided by the UTC date. At 03:00 on
// 1 Jan 2027 in India it is still 31 Dec 2026 in UTC. The year is decided by the company's date.
describe("the year at 03:00 on 1 Jan 2027 in India (still 31 Dec 2026 in UTC)", () => {
  const at = (fn: () => void) => {
    vi.setSystemTime(new Date("2026-12-31T21:30:00Z"));
    try {
      fn();
    } finally {
      vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));
    }
  };

  it("formatDate: a January 2027 date has no year, a December 2026 date has one", () => {
    at(() => {
      expect(formatDate("2027-01-05")).toBe("Tue 5 Jan");
      expect(formatDate("2026-12-21")).toBe("Mon 21 Dec 2026");
    });
  });

  it("formatRequestDates: the same", () => {
    at(() => {
      expect(formatRequestDates("2027-01-05", "2027-01-06", false)).toBe("Tue 5 – Wed 6 Jan");
      expect(formatRequestDates("2026-12-21", "2026-12-21", true)).toBe("Mon 21 Dec 2026 (half day)");
    });
  });

  it("another zone can be passed in", () => {
    at(() => {
      expect(formatDate("2026-12-21", "UTC")).toBe("Mon 21 Dec");
    });
  });
});

describe("wholeDates", () => {
  it("keeps each date on one line and lets a range break only at its dash", () => {
    expect(wholeDates("Thu 14 – Fri 15 Jan 2027")).toBe("Thu 14 – Fri 15 Jan 2027");
    expect(wholeDates("Mon 21 Dec")).toBe("Mon 21 Dec");
  });
});

describe("formatClockTime (owner's pass, 5 Dec 2026)", () => {
  it("is a 24-hour clock, like every other time in the app", async () => {
    const { formatClockTime } = await import("./format");
    expect(formatClockTime(new Date(2026, 11, 5, 22, 10).getTime())).toBe("22:10");
    expect(formatClockTime(new Date(2026, 11, 5, 9, 5).getTime())).toBe("09:05");
  });
});
