import { describe, expect, it } from "vitest";
import { APPLY_TEXT, formatDays, formatRequestDates, MESSAGE_KEYS, messageText, workingDaysLine } from "./text";

describe("messageText", () => {
  it("has text for every message key", () => {
    // The 40 rows of the "Messages" table in contracts/routes.md.
    expect(MESSAGE_KEYS).toHaveLength(40);

    for (const key of MESSAGE_KEYS) {
      expect(messageText(key).trim(), key).not.toBe("");
    }
  });

  it("fills in the over-balance message", () => {
    expect(messageText("over_balance", { available: 2, needed: 3, typeName: "Annual" })).toBe(
      "You have 2 Annual days available. This request needs 3.",
    );
  });

  it('says "day" when one day is available', () => {
    expect(messageText("over_balance", { available: 1, needed: 3, typeName: "Annual" })).toContain(
      "1 Annual day available",
    );
  });
});

describe("how numbers and dates show", () => {
  it("counts days", () => {
    expect(formatDays(0.5)).toBe("0.5 days");
    expect(formatDays(1)).toBe("1 day");
  });

  it("shows the dates of a request", () => {
    expect(formatRequestDates("2026-03-03", "2026-03-05", false)).toBe("3 March 2026 to 5 March 2026");
    expect(formatRequestDates("2026-03-03", "2026-03-03", true)).toBe("3 March 2026 (half day)");
  });

  it("words the working-day count", () => {
    expect(workingDaysLine(1)).toBe("This request uses 1 working day");
  });
});

describe("the leave type options of the apply form", () => {
  it("gives the available days with the day word", () => {
    expect(APPLY_TEXT.typeOption("Annual", 13)).toBe("Annual (13 days available)");
    expect(APPLY_TEXT.typeOption("Annual", 1)).toBe("Annual (1 day available)");
  });

  it("says when a type has no limit", () => {
    expect(APPLY_TEXT.typeOption("Unpaid", null)).toBe("Unpaid (no limit)");
  });
});
