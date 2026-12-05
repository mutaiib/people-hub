import { describe, expect, it } from "vitest";
import { dayLines } from "@/components/ui/day-lines";

describe("dayLines", () => {
  const today = "2026-12-05";

  it("names the date, the holiday and each person with their status words", () => {
    expect(
      dayLines("2026-12-24", today, {
        holiday: "Christmas Eve",
        weekend: false,
        entries: [
          { label: "Asha Mishra", halfDay: false, waiting: false },
          { label: "Isha Joshi", halfDay: true, waiting: true },
        ],
      }),
    ).toEqual(["Thu 24 Dec", "Christmas Eve", "Asha Mishra · approved", "Isha Joshi · half day · waiting for approval"]);
  });

  it("says Weekend or No one off when nothing happens", () => {
    expect(dayLines("2026-12-05", today, { weekend: true, entries: [] })).toEqual(["Sat 5 Dec", "Weekend"]);
    expect(dayLines("2026-12-07", today, { weekend: false, entries: [] })).toEqual(["Mon 7 Dec", "No one off"]);
  });

  it("writes the year for a day in another year", () => {
    expect(dayLines("2027-01-04", today, { weekend: false, entries: [{ label: "Annual leave", halfDay: false, waiting: true }] })).toEqual([
      "Mon 4 Jan 2027",
      "Annual leave · waiting for approval",
    ]);
  });
});
