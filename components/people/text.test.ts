import { describe, expect, it } from "vitest";
import { directoryCount, formatDate, MESSAGE_KEYS, messageText, worksHere } from "./text";

describe("messageText", () => {
  it("has text for every message key", () => {
    // The 23 rows of the "Messages" table in contracts/routes.md.
    expect(MESSAGE_KEYS).toHaveLength(23);

    for (const key of MESSAGE_KEYS) {
      expect(messageText(key, { first: "Sara", last: "Arjun Rao", count: 2 }), key).not.toBe("");
    }
  });

  it.each(["role_has_reports", "exit_has_reports"] as const)("uses singular and plural (%s)", (key) => {
    expect(messageText(key, { first: "Meera", count: 1 })).toBe(
      "1 person reports to Meera. Give them a new manager first.",
    );
    expect(messageText(key, { first: "Meera", count: 12 })).toBe(
      "12 people report to Meera. Give them a new manager first.",
    );
  });

  it("names both people in a reporting loop", () => {
    expect(messageText("manager_loop", { first: "Sara Khan", last: "Arjun Rao" })).toBe(
      "This would create a reporting loop: Sara Khan already reports up to Arjun Rao",
    );
  });
});

describe("messageText takes full names and cuts the first name itself (B6)", () => {
  it("role_has_reports", () => {
    expect(messageText("role_has_reports", { first: "Vikram Rao", count: 7 })).toBe(
      "7 people report to Vikram. Give them a new manager first.",
    );
  });

  it("already_exited", () => {
    expect(messageText("already_exited", { first: "Aditi Reddy" })).toBe("Aditi has already exited.");
  });
});

describe("formatDate", () => {
  it("writes the day, month name and year", () => {
    expect(formatDate("2026-12-03")).toBe("3 December 2026");
  });

  // The join date field shows a refused value through this. A crafted post can send one that is not
  // a real date; it must come back as typed, not throw (and lose the form) or show another date.
  it.each(["2026-13-01", "2026-02-30", "tomorrow"])("gives back %s as it is when it is not a real date", (text) => {
    expect(formatDate(text)).toBe(text);
  });
});

// B8: formatDate asks the one date rule, lib/domain/dates.ts, what a real date is.
describe("formatDate follows isCalendarDate", () => {
  it("gives back a year below 100 as it is, as the date rule refuses it", () => {
    expect(formatDate("0050-01-01")).toBe("0050-01-01");
  });
});

// B12: with a search or filter the directory draws at most 50 rows, and the count line says when
// there are more.
describe("directoryCount", () => {
  it.each([
    [1, 1, "1 person"],
    [42, 42, "42 people"],
    [50, 50, "50 people"],
    [50, 51, "Showing the first 50 of 51 people. Add more to your search to narrow it down."],
    [50, 109, "Showing the first 50 of 109 people. Add more to your search to narrow it down."],
  ])("(%i shown, %i match) → %s", (shown, total, text) => {
    expect(directoryCount(shown, total)).toBe(text);
  });
});

// B12: the line on the opening view.
describe("worksHere", () => {
  it.each([
    [1, "1 person works here"],
    [147, "147 people work here"],
  ])("%i → %s", (n, text) => {
    expect(worksHere(n)).toBe(text);
  });
});
