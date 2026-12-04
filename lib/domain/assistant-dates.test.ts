import { describe, expect, it } from "vitest";
import { chooseDate, chooseMonthYear, isWeekend, weekdayOf } from "@/lib/domain/assistant-dates";
import { isWorkingDay } from "@/lib/domain/leave-days";

// The date rules (contracts/assistant.md §10; spec FR-063, FR-064, SC-020). The server, not the
// AI, chooses the year of a date and its weekday. `today` always comes in as YYYY-MM-DD.
// - chooseDate with a year: that date if it is real, even when it has passed; chosen by "question".
// - chooseDate with no year: this year or one of the next 8, the first in which the date is real
//   and is today or later; chosen by "server". No such year → not ok.
// - chooseMonthYear with no year: this month or a later one → this year; an ended month → next year.

type Row = {
  today: string;
  asked: string;
  year: number | null;
  month: number;
  day: number;
  expected: string | null; // null = not ok
  by?: "question" | "server";
};

const ROWS: Row[] = [
  { today: "2026-12-04", asked: "26 January", year: null, month: 1, day: 26, expected: "2027-01-26", by: "server" },
  { today: "2026-12-04", asked: "15 August", year: null, month: 8, day: 15, expected: "2027-08-15" },
  { today: "2026-12-04", asked: "25 December", year: null, month: 12, day: 25, expected: "2026-12-25" },
  { today: "2026-12-04", asked: "4 December (today)", year: null, month: 12, day: 4, expected: "2026-12-04" },
  { today: "2026-12-04", asked: "3 December (yesterday)", year: null, month: 12, day: 3, expected: "2027-12-03" },
  { today: "2026-12-04", asked: "5 December (tomorrow)", year: null, month: 12, day: 5, expected: "2026-12-05" },
  { today: "2027-01-01", asked: "1 January", year: null, month: 1, day: 1, expected: "2027-01-01" },
  { today: "2027-01-01", asked: "31 December", year: null, month: 12, day: 31, expected: "2027-12-31" },
  { today: "2027-01-02", asked: "1 January", year: null, month: 1, day: 1, expected: "2028-01-01" },
  { today: "2026-12-31", asked: "31 December", year: null, month: 12, day: 31, expected: "2026-12-31" },
  { today: "2026-12-31", asked: "30 December", year: null, month: 12, day: 30, expected: "2027-12-30" },
  { today: "2026-12-31", asked: "1 January", year: null, month: 1, day: 1, expected: "2027-01-01" },
  { today: "2026-12-04", asked: "29 February", year: null, month: 2, day: 29, expected: "2028-02-29" },
  { today: "2028-02-29", asked: "29 February", year: null, month: 2, day: 29, expected: "2028-02-29" },
  { today: "2028-03-01", asked: "29 February", year: null, month: 2, day: 29, expected: "2032-02-29" },
  { today: "2028-03-01", asked: "28 February", year: null, month: 2, day: 28, expected: "2029-02-28" },
  {
    today: "2097-06-15",
    asked: "29 February (2100 is not a leap year)",
    year: null,
    month: 2,
    day: 29,
    expected: "2104-02-29",
  },
  { today: "2026-12-04", asked: "30 February", year: null, month: 2, day: 30, expected: null },
  { today: "2026-12-04", asked: "31 April", year: null, month: 4, day: 31, expected: null },
  {
    today: "2026-12-04",
    asked: "26 January 2026 (a year given)",
    year: 2026,
    month: 1,
    day: 26,
    expected: "2026-01-26",
    by: "question",
  },
  { today: "2026-12-04", asked: "29 February 2027 (a year given)", year: 2027, month: 2, day: 29, expected: null },
  {
    today: "2026-12-04",
    asked: "29 February 2028 (a year given)",
    year: 2028,
    month: 2,
    day: 29,
    expected: "2028-02-29",
    by: "question",
  },
];

describe("chooseDate: the 22 rows of §10", () => {
  it("has all 22 rows", () => {
    expect(ROWS).toHaveLength(22);
  });

  it.each(ROWS.map((row) => [`${row.today}, asked ${row.asked}`, row] as const))("%s", (_label, row) => {
    const result = chooseDate({ today: row.today, year: row.year, month: row.month, day: row.day });
    if (row.expected === null) {
      expect(result).toEqual({ ok: false });
      return;
    }
    const by = row.by ?? (row.year === null ? "server" : "question");
    expect(result).toEqual({
      ok: true,
      date: row.expected,
      year: Number(row.expected.slice(0, 4)),
      yearChosenBy: by,
    });
  });
});

describe("chooseMonthYear", () => {
  it.each([
    ["2026-12-04", 3, 2027, "March"],
    ["2026-12-04", 12, 2026, "December"],
    ["2026-12-04", 1, 2027, "January"],
    ["2026-03-15", 3, 2026, "March"],
    ["2027-01-01", 1, 2027, "January"],
  ] as const)("%s and month %s → %s, server (%s)", (...row) => {
    const [today, month, year] = row;
    expect(chooseMonthYear({ today, year: null, month })).toEqual({ year, yearChosenBy: "server" });
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])("month %s with year 2030 → 2030, question", (month) => {
    expect(chooseMonthYear({ today: "2026-12-04", year: 2030, month })).toEqual({
      year: 2030,
      yearChosenBy: "question",
    });
  });
});

describe("weekdayOf", () => {
  it.each([
    ["2026-12-04", "Friday"],
    ["2027-01-26", "Tuesday"],
    ["2027-01-30", "Saturday"],
    ["2028-02-29", "Tuesday"],
  ] as const)("%s → %s", (date, weekday) => {
    expect(weekdayOf(date)).toBe(weekday);
  });
});

describe("isWeekend", () => {
  it.each([
    ["2027-01-30", true],
    ["2027-01-31", true],
    ["2027-02-01", false],
  ] as const)("%s → %s", (date, weekend) => {
    expect(isWeekend(date)).toBe(weekend);
  });

  it("agrees with isWorkingDay(date, no holidays) for every day of January 2027", () => {
    for (let day = 1; day <= 31; day++) {
      const date = `2027-01-${String(day).padStart(2, "0")}`;
      expect(isWeekend(date), date).toBe(!isWorkingDay(date, new Set()));
    }
  });
});
