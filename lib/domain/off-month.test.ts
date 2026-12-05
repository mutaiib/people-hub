import { describe, expect, it } from "vitest";
import { monthOf, offByDay, type OffMonthRow } from "@/lib/domain/off-month";

// Who is off each day of a month: the month view on Home for managers and HR (006 Story 11
// check 22, task T131). Pure: the rows come already filtered to the people the viewer may see.

function row(overrides: Partial<OffMonthRow>): OffMonthRow {
  return {
    employeeId: "sara",
    fullName: "Sara Khan",
    startDate: "2026-12-14",
    endDate: "2026-12-14",
    halfDay: false,
    status: "approved",
    ...overrides,
  };
}

const DECEMBER = monthOf("2026-12", "2026-12-05")!;
const NO_HOLIDAYS: { date: string; name: string }[] = [];

function day(days: ReturnType<typeof offByDay>, date: string) {
  const found = days.find((d) => d.date === date);
  if (!found) throw new Error(`No day ${date}`);
  return found;
}

describe("monthOf", () => {
  it("gives the first and last day of a month written YYYY-MM", () => {
    expect(monthOf("2026-12", "2026-12-05")).toEqual({ key: "2026-12", start: "2026-12-01", end: "2026-12-31" });
    expect(monthOf("2027-02", "2026-12-05")).toEqual({ key: "2027-02", start: "2027-02-01", end: "2027-02-28" });
    expect(monthOf("2028-02", "2028-01-10")).toEqual({ key: "2028-02", start: "2028-02-01", end: "2028-02-29" });
  });

  it("takes any month of this year and next", () => {
    expect(monthOf("2026-01", "2026-12-05")).not.toBeNull();
    expect(monthOf("2027-12", "2026-12-05")).not.toBeNull();
  });

  it("refuses a month outside this year and next", () => {
    expect(monthOf("2025-12", "2026-12-05")).toBeNull();
    expect(monthOf("2028-01", "2026-12-05")).toBeNull();
  });

  it("refuses text that is not a month", () => {
    for (const text of ["", "2026-13", "2026-00", "2026-1", "26-12", "2026-12-01", "abcd-ef", " 2026-12"]) {
      expect(monthOf(text, "2026-12-05"), text).toBeNull();
    }
  });
});

describe("offByDay", () => {
  it("gives one entry for each day of the month, in order", () => {
    const days = offByDay([], DECEMBER, NO_HOLIDAYS);
    expect(days).toHaveLength(31);
    expect(days[0].date).toBe("2026-12-01");
    expect(days[30].date).toBe("2026-12-31");
    expect(days.every((d) => d.people.length === 0)).toBe(true);
  });

  it("marks weekends and names holidays", () => {
    const days = offByDay([], DECEMBER, [{ date: "2026-12-25", name: "Christmas Day" }]);
    expect(day(days, "2026-12-05")).toMatchObject({ weekend: true, holiday: null });
    expect(day(days, "2026-12-06")).toMatchObject({ weekend: true, holiday: null });
    expect(day(days, "2026-12-07")).toMatchObject({ weekend: false, holiday: null });
    expect(day(days, "2026-12-25")).toMatchObject({ weekend: false, holiday: "Christmas Day" });
  });

  it("puts a person on each working day of their request, not on weekends or holidays", () => {
    // Fri 11 Dec to Tue 15 Dec, with Mon 14 Dec a holiday: off on Fri 11 and Tue 15 only.
    const days = offByDay(
      [row({ startDate: "2026-12-11", endDate: "2026-12-15" })],
      DECEMBER,
      [{ date: "2026-12-14", name: "Company day" }],
    );
    const withSara = days.filter((d) => d.people.length > 0).map((d) => d.date);
    expect(withSara).toEqual(["2026-12-11", "2026-12-15"]);
  });

  it("lists the people off on a day A to Z", () => {
    const days = offByDay(
      [
        row({ employeeId: "z", fullName: "Zoya Rao" }),
        row({ employeeId: "a", fullName: "Aman Gill" }),
        row({ employeeId: "k", fullName: "Kabir Das" }),
      ],
      DECEMBER,
      NO_HOLIDAYS,
    );
    expect(day(days, "2026-12-14").people.map((p) => p.fullName)).toEqual(["Aman Gill", "Kabir Das", "Zoya Rao"]);
  });

  it("keeps a half day as a half day and a waiting request as waiting", () => {
    const days = offByDay(
      [
        row({ employeeId: "s", fullName: "Sara Khan", halfDay: true }),
        row({ employeeId: "k", fullName: "Kabir Das", status: "pending" }),
      ],
      DECEMBER,
      NO_HOLIDAYS,
    );
    expect(day(days, "2026-12-14").people).toEqual([
      { employeeId: "k", fullName: "Kabir Das", halfDay: false, waiting: true },
      { employeeId: "s", fullName: "Sara Khan", halfDay: true, waiting: false },
    ]);
  });

  it("counts a request that crosses the month's edge only on its days inside the month", () => {
    const days = offByDay(
      [
        row({ employeeId: "a", fullName: "Aman Gill", startDate: "2026-11-27", endDate: "2026-12-02" }),
        row({ employeeId: "b", fullName: "Bea Roy", startDate: "2026-12-30", endDate: "2027-01-05" }),
      ],
      DECEMBER,
      NO_HOLIDAYS,
    );
    const dates = days.filter((d) => d.people.length > 0).map((d) => d.date);
    expect(dates).toEqual(["2026-12-01", "2026-12-02", "2026-12-30", "2026-12-31"]);
    expect(days).toHaveLength(31);
  });

  it("leaves out rejected and cancelled requests", () => {
    const days = offByDay(
      [row({ status: "rejected" }), row({ status: "cancelled" })],
      DECEMBER,
      NO_HOLIDAYS,
    );
    expect(day(days, "2026-12-14").people).toEqual([]);
  });

  it("names a person once on a day, approved before waiting", () => {
    const days = offByDay(
      [row({ status: "pending" }), row({ status: "approved" })],
      DECEMBER,
      NO_HOLIDAYS,
    );
    expect(day(days, "2026-12-14").people).toEqual([
      { employeeId: "sara", fullName: "Sara Khan", halfDay: false, waiting: false },
    ]);
  });

  it("does not change the rows it is given", () => {
    const rows = [row({ employeeId: "z", fullName: "Zoya Rao" }), row({ employeeId: "a", fullName: "Aman Gill" })];
    const copy = structuredClone(rows);
    offByDay(rows, DECEMBER, NO_HOLIDAYS);
    expect(rows).toEqual(copy);
  });

  it("gives only the fields the view needs: no manager, dates or status", () => {
    const days = offByDay([{ ...row({}), managerId: "arjun" } as OffMonthRow], DECEMBER, NO_HOLIDAYS);
    expect(Object.keys(day(days, "2026-12-14").people[0]).sort()).toEqual(["employeeId", "fullName", "halfDay", "waiting"]);
  });
});
