import { describe, expect, it } from "vitest";
import { stripWords } from "./leave-strip";

describe("stripWords", () => {
  it("says approved and waiting leave in words", () => {
    const words = stripWords(
      [
        { id: "b", start: "2027-01-05", end: "2027-01-05", status: "waiting" },
        { id: "a", start: "2026-12-22", end: "2026-12-24", status: "approved" },
      ],
      "2026-12-05",
    );
    expect(words).toBe("Off Tue 22 – Thu 24 Dec, approved; Tue 5 Jan 2027, waiting.");
  });

  it("names the person when the row has a name", () => {
    expect(stripWords([{ id: "a", name: "Isha Rao", start: "2026-12-07", end: "2026-12-07", halfDay: true, status: "approved" }], "2026-12-05")).toBe(
      "Off Isha Rao Mon 7 Dec · half day, approved.",
    );
  });

  it("says so when nobody is off", () => {
    expect(stripWords([], "2026-12-05")).toBe("Nobody is off.");
  });
});
