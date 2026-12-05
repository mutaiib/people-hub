import { describe, expect, it } from "vitest";
import { CALENDAR_TEXT } from "@/components/ui/text";

describe("a person's month count (006 Story 12 check 16)", () => {
  it("names the waiting days apart from the days off", () => {
    expect(CALENDAR_TEXT.daysOffWaiting(3, 2)).toBe("3 days off · 2 waiting");
    expect(CALENDAR_TEXT.daysOffWaiting(1, 0)).toBe("1 day off");
    expect(CALENDAR_TEXT.daysOffWaiting(0, 2)).toBe("2 days waiting");
  });
});
