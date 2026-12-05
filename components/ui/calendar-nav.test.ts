import { describe, expect, it } from "vitest";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";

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
    expect(nav).toEqual({ previous: "/my-leave?view=calendar&month=2026-11", current: undefined, next: "/my-leave?view=calendar&month=2027-01" });
  });

  it("offers no month outside this year and next", () => {
    expect(calendarNav("/", {}, calendarMonth("2026-01", today), today).previous).toBeUndefined();
    expect(calendarNav("/", {}, calendarMonth("2027-12", today), today).next).toBeUndefined();
    expect(calendarNav("/", { month: "2027-12" }, calendarMonth("2027-12", today), today).current).toBe("/");
  });
});
