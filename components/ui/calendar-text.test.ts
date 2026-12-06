import { describe, expect, it } from "vitest";
import { CALENDAR_TEXT, METER_TEXT } from "@/components/ui/text";
import { dayLines } from "@/components/ui/day-lines";

describe("a person's month count (006 Story 12 check 15)", () => {
  it("names the waiting days apart from the days off", () => {
    expect(CALENDAR_TEXT.daysOffWaiting(3, 2)).toBe("3 days off · 2 waiting");
    expect(CALENDAR_TEXT.daysOffWaiting(1, 0)).toBe("1 day off");
    expect(CALENDAR_TEXT.daysOffWaiting(0, 2)).toBe("2 days waiting");
  });
});

describe("a calendar of people's month count (v1.2.1)", () => {
  it("counts only people with approved leave as off, and names the waiting apart", () => {
    expect(CALENDAR_TEXT.peopleOffWaiting(3, 2)).toBe("3 people off · 2 waiting");
    expect(CALENDAR_TEXT.peopleOffWaiting(1, 0)).toBe("1 person off");
    expect(CALENDAR_TEXT.peopleOffWaiting(0, 3)).toBe("3 people waiting");
    expect(CALENDAR_TEXT.peopleOffWaiting(0, 1)).toBe("1 person waiting");
  });

  it("names a phone's holidays with their date", () => {
    expect(CALENDAR_TEXT.holidayLine("Fri 25 Dec", "Christmas Day")).toBe("Fri 25 Dec · Christmas Day");
  });
});

describe("a leave meter's tip (owner audit, 6 Dec 2026)", () => {
  it("names only the parts that aren't zero", () => {
    expect(METER_TEXT.tip("Casual", 6, 0, 0, 6)).toBe("Casual: 6 of 6 left");
    expect(METER_TEXT.tip("Annual", 14, 1, 3, 18)).toBe("Annual: 14 of 18 left, 1 waiting, 3 used");
    expect(METER_TEXT.tip("Sick", 8, 0, 2, 10)).toBe("Sick: 8 of 10 left, 2 used");
    expect(METER_TEXT.tip("Sick", 0.5, 0, 9.5, 10)).toBe("Sick: 0.5 of 10 left, 9.5 used");
  });
});

describe("a day on one person's own calendar (owner audit, 6 Dec 2026)", () => {
  it("says only the date when nothing is on it", () => {
    expect(dayLines("2026-12-07", "2026-12-05", { weekend: false, entries: [] }, { people: false })).toEqual(["Mon 7 Dec"]);
    expect(dayLines("2026-12-07", "2026-12-05", { weekend: false, entries: [] })).toEqual(["Mon 7 Dec", "No one off"]);
  });
});
