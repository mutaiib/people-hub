import { describe, expect, it } from "vitest";
import { CALENDAR_TEXT } from "@/components/ui/text";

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
