import { describe, expect, it } from "vitest";
import { calendarMonth, calendarNav, monthHref, shiftMonthKey } from "@/components/ui/calendar-nav";

describe("calendarMonth", () => {
  it("takes the month in the address when the app shows it, else this month", () => {
    expect(calendarMonth("2027-03", "2026-12-05").key).toBe("2027-03");
    expect(calendarMonth("2029-01", "2026-12-05").key).toBe("2026-12");
    expect(calendarMonth(undefined, "2026-12-05")).toEqual({ key: "2026-12", start: "2026-12-01", end: "2026-12-31" });
  });
});

describe("calendarNav", () => {
  const today = "2026-12-05";

  it("keeps the view and drops one-time parts such as a notice", () => {
    const nav = calendarNav("/my-leave", { view: "calendar", notice: "applied", why: "x" }, calendarMonth(undefined, today), today);
    expect(nav).toMatchObject({ previous: "/my-leave?view=calendar&month=2026-11", current: undefined, next: "/my-leave?view=calendar&month=2027-01" });
  });

  it("offers no month outside this year and next", () => {
    expect(calendarNav("/", {}, calendarMonth("2026-01", today), today).previous).toBeUndefined();
    expect(calendarNav("/", {}, calendarMonth("2027-12", today), today).next).toBeUndefined();
    expect(calendarNav("/", { month: "2027-12" }, calendarMonth("2027-12", today), today).current).toBe("/");
  });
});

describe("shiftMonthKey and monthHref", () => {
  const today = "2026-12-05";
  it("moves a month key across years", () => {
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
    expect(shiftMonthKey("2027-01", -1)).toBe("2026-12");
    expect(shiftMonthKey("2026-10", 4)).toBe("2027-02");
    expect(shiftMonthKey("2026-03", -3)).toBe("2025-12");
  });
  it("builds the address four months on in one step, and none outside the shown years", () => {
    const base = calendarNav("/my-leave", { tab: "calendar", notice: "x" }, calendarMonth(undefined, today), today).base!;
    expect(monthHref(base, shiftMonthKey("2026-12", 4))).toBe("/my-leave?tab=calendar&month=2027-04");
    expect(monthHref(base, "2026-12")).toBe("/my-leave?tab=calendar");
    expect(monthHref(base, shiftMonthKey("2027-12", 1))).toBeUndefined();
  });
});
