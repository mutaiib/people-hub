import { describe, expect, it } from "vitest";
import { formatDate, MESSAGE_KEYS, messageText } from "./text";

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

describe("formatDate", () => {
  it("writes the day, month name and year", () => {
    expect(formatDate("2026-12-03")).toBe("3 December 2026");
  });
});
