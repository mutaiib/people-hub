import { describe, expect, it } from "vitest";
import { APPLY_TEXT, APPROVALS_TEXT, MESSAGE_KEYS, messageText, REJECT_TEXT, workingDaysLine } from "./text";

describe("messageText", () => {
  it("has text for every message key", () => {
    // The 40 rows of the "Messages" table in contracts/routes.md, and the 3 of one person's days
    // (006 T058, specs/006-ui-polish/contracts/balances.md §3).
    // 43, less the three of one person's days (removed 5 Dec 2026), plus the seven of 006 Story 10,
    // plus undo_recorded_leave (recorded leave is never undone, 5 Dec 2026).
    expect(MESSAGE_KEYS).toHaveLength(51);

    for (const key of MESSAGE_KEYS) {
      expect(messageText(key).trim(), key).not.toBe("");
    }
  });

  it("fills in the over-balance message", () => {
    expect(messageText("over_balance", { available: 2, needed: 3, typeName: "Annual" })).toBe(
      "You have 2 Annual days left. This request needs 3.",
    );
  });

  it('says "day" when one day is left', () => {
    expect(messageText("over_balance", { available: 1, needed: 3, typeName: "Annual" })).toContain(
      "1 Annual day left",
    );
  });
});

describe("how numbers and dates show", () => {
  it("words the working-day count", () => {
    expect(workingDaysLine(1)).toBe("This request uses 1 working day");
  });
});

describe("the leave type options of the apply form", () => {
  it("gives the days left with the day word", () => {
    expect(APPLY_TEXT.typeOption("Annual", 13)).toBe("Annual (13 days left)");
    expect(APPLY_TEXT.typeOption("Annual", 1)).toBe("Annual (1 day left)");
  });

  it("says when a type has no limit", () => {
    expect(APPLY_TEXT.typeOption("Unpaid", null)).toBe("Unpaid (no limit)");
  });
});

// v1.2.1 (006 Story 12 check 28): the dialogs' days left are the person's own card's.
describe("the Approve and Reject dialogs' balance line", () => {
  it("Approve: the card's number, with this request taken off", () => {
    expect(APPROVALS_TEXT.balance("Sara", "Annual", 11, null)).toBe("Sara has 11 days of Annual left, with this request taken off.");
  });

  it("Reject: the card's number and what it is after", () => {
    expect(APPROVALS_TEXT.balance("Sara", "Annual", 11, 13)).toBe("Sara has 11 days of Annual left; 13 after this.");
    expect(APPROVALS_TEXT.balance("Isha", "Casual", 1, 1.5)).toBe("Isha has 1 day of Casual left; 1.5 after this.");
  });

  it("Reject says the person keeps the days: nothing was taken", () => {
    expect(REJECT_TEXT.next("Isha")).toBe("Isha keeps these days. Isha sees your comment.");
  });
});
