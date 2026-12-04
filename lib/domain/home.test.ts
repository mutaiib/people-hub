import { describe, expect, it } from "vitest";
import { headcount, offThisWeek, weekOf } from "@/lib/domain/home";
import type { EmployeeStatus, LeaveRequestStatus } from "@/lib/types";

// The rules behind Home: the dates of "this week", who is off this week, and the headcount
// (contracts/changes.md section 1, "home.ts"; spec FR-025, FR-026, FR-044, FR-045; DA-1).
// 30 November 2026 is a Monday; 6 December 2026 is a Sunday.

describe("weekOf", () => {
  it("gives Monday 30 November to Sunday 6 December for Friday 4 December", () => {
    expect(weekOf("2026-12-04")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
  });

  it("gives the same week when today is the Monday", () => {
    expect(weekOf("2026-11-30")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
  });

  it("gives the same week when today is the Sunday", () => {
    expect(weekOf("2026-12-06")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
  });

  it("gives the next week for Monday 7 December", () => {
    expect(weekOf("2026-12-07")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });

  it("crosses New Year: Friday 1 January 2027 is in the week of 28 December 2026", () => {
    expect(weekOf("2027-01-01")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
  });
});

type OffRow = {
  id: string;
  fullName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  status: LeaveRequestStatus;
};

function leave(
  id: string,
  fullName: string,
  startDate: string,
  endDate: string,
  status: LeaveRequestStatus = "approved",
  halfDay = false,
): OffRow {
  return { id, fullName, startDate, endDate, halfDay, status };
}

const WEEK = { start: "2026-11-30", end: "2026-12-06" };

function ids(rows: OffRow[]): string[] {
  return rows.map((row) => row.id);
}

describe("offThisWeek (week of 30 November 2026)", () => {
  it("keeps leave that ends on Monday 30 November", () => {
    expect(ids(offThisWeek([leave("a", "Asha", "2026-11-25", "2026-11-30")], WEEK))).toEqual(["a"]);
  });

  it("keeps leave that starts on Sunday 6 December", () => {
    expect(ids(offThisWeek([leave("a", "Asha", "2026-12-06", "2026-12-09")], WEEK))).toEqual(["a"]);
  });

  it("drops leave that ends on Sunday 29 November", () => {
    expect(offThisWeek([leave("a", "Asha", "2026-11-23", "2026-11-29")], WEEK)).toEqual([]);
  });

  it("drops leave that starts on Monday 7 December", () => {
    expect(offThisWeek([leave("a", "Asha", "2026-12-07", "2026-12-11")], WEEK)).toEqual([]);
  });

  it("keeps leave from 23 November to 11 December, which covers the whole week", () => {
    expect(ids(offThisWeek([leave("a", "Asha", "2026-11-23", "2026-12-11")], WEEK))).toEqual(["a"]);
  });

  it("keeps one day inside the week", () => {
    expect(ids(offThisWeek([leave("a", "Asha", "2026-12-02", "2026-12-02")], WEEK))).toEqual(["a"]);
  });

  it("keeps a half day, with its halfDay flag unchanged", () => {
    const half = leave("a", "Asha", "2026-12-03", "2026-12-03", "approved", true);
    const result = offThisWeek([half], WEEK);
    expect(result).toEqual([half]);
    expect(result[0].halfDay).toBe(true);
  });

  it("drops pending, rejected and cancelled leave inside the week", () => {
    const rows = [
      leave("p", "Asha", "2026-12-01", "2026-12-02", "pending"),
      leave("r", "Ben", "2026-12-01", "2026-12-02", "rejected"),
      leave("c", "Chen", "2026-12-01", "2026-12-02", "cancelled"),
    ];
    expect(offThisWeek(rows, WEEK)).toEqual([]);
  });

  it("keeps both requests of one person", () => {
    const rows = [
      leave("a1", "Asha", "2026-11-30", "2026-11-30"),
      leave("a2", "Asha", "2026-12-04", "2026-12-04"),
    ];
    expect(ids(offThisWeek(rows, WEEK))).toEqual(["a1", "a2"]);
  });

  it("orders by start date, then by name", () => {
    const rows = [
      leave("zara-thu", "Zara", "2026-12-03", "2026-12-03"),
      leave("ben-tue", "Ben", "2026-12-01", "2026-12-01"),
      leave("asha-thu", "Asha", "2026-12-03", "2026-12-04"),
      leave("chen-before", "Chen", "2026-11-27", "2026-12-01"),
    ];
    expect(ids(offThisWeek(rows, WEEK))).toEqual(["chen-before", "ben-tue", "asha-thu", "zara-thu"]);
  });

  it("does not change the input list", () => {
    const rows = [
      leave("b", "Ben", "2026-12-03", "2026-12-03"),
      leave("p", "Asha", "2026-12-01", "2026-12-01", "pending"),
      leave("a", "Asha", "2026-12-01", "2026-12-01"),
    ];
    const copy = rows.map((row) => ({ ...row }));
    const result = offThisWeek(rows, WEEK);
    expect(rows).toEqual(copy);
    expect(result).not.toBe(rows);
  });
});

type Count = { departmentId: string; status: EmployeeStatus; count: number };

describe("headcount", () => {
  it("orders 5, 12 and 5 people as 12 first, then the two fives by name, with total 22 and largest 12", () => {
    const departments = [
      { id: "d-sales", name: "Sales" },
      { id: "d-eng", name: "Engineering" },
      { id: "d-fin", name: "Finance" },
    ];
    const counts: Count[] = [
      { departmentId: "d-sales", status: "active", count: 5 },
      { departmentId: "d-eng", status: "active", count: 12 },
      { departmentId: "d-fin", status: "active", count: 5 },
    ];
    expect(headcount(departments, counts)).toEqual({
      total: 22,
      largest: 12,
      rows: [
        { departmentId: "d-eng", name: "Engineering", count: 12 },
        { departmentId: "d-fin", name: "Finance", count: 5 },
        { departmentId: "d-sales", name: "Sales", count: 5 },
      ],
    });
  });

  it("leaves out Exited people: 3 Active, 1 Onboarding and 2 Exited gives 4", () => {
    const departments = [{ id: "d-ops", name: "Operations" }];
    const counts: Count[] = [
      { departmentId: "d-ops", status: "active", count: 3 },
      { departmentId: "d-ops", status: "onboarding", count: 1 },
      { departmentId: "d-ops", status: "exited", count: 2 },
    ];
    expect(headcount(departments, counts)).toEqual({
      total: 4,
      largest: 4,
      rows: [{ departmentId: "d-ops", name: "Operations", count: 4 }],
    });
  });

  it("lists a department with nobody in it, with 0", () => {
    const departments = [
      { id: "d-ops", name: "Operations" },
      { id: "d-legal", name: "Legal" },
    ];
    const counts: Count[] = [{ departmentId: "d-ops", status: "active", count: 2 }];
    expect(headcount(departments, counts)).toEqual({
      total: 2,
      largest: 2,
      rows: [
        { departmentId: "d-ops", name: "Operations", count: 2 },
        { departmentId: "d-legal", name: "Legal", count: 0 },
      ],
    });
  });

  it("gives 0 to a department with only Exited people", () => {
    const departments = [{ id: "d-legal", name: "Legal" }];
    const counts: Count[] = [{ departmentId: "d-legal", status: "exited", count: 3 }];
    expect(headcount(departments, counts)).toEqual({
      total: 0,
      largest: 0,
      rows: [{ departmentId: "d-legal", name: "Legal", count: 0 }],
    });
  });

  it("ignores counts for a department id that is not in the list", () => {
    const departments = [{ id: "d-ops", name: "Operations" }];
    const counts: Count[] = [
      { departmentId: "d-ops", status: "active", count: 2 },
      { departmentId: "d-unknown", status: "active", count: 40 },
    ];
    expect(headcount(departments, counts)).toEqual({
      total: 2,
      largest: 2,
      rows: [{ departmentId: "d-ops", name: "Operations", count: 2 }],
    });
  });

  it("gives total 0, largest 0 and no rows when there are no departments", () => {
    expect(headcount([], [])).toEqual({ total: 0, largest: 0, rows: [] });
  });
});
