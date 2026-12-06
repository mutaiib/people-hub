import { describe, expect, it } from "vitest";
import { directoryHelp, exitLine, exitListLine, exitListParts, exitWhen, MESSAGE_KEYS, messageText, worksHere } from "./text";

describe("messageText", () => {
  it("has text for every message key", () => {
    // The 23 rows of the "Messages" table in contracts/routes.md, the 5 of 006 Story 10
    // (move all reports before an exit; new hire or already working here), and the 6 of the exit
    // form (006 Story 11 check 36), and the Undo after Move all (006 Story 12 check 23).
    expect(MESSAGE_KEYS).toHaveLength(35);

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

  it("names the person chosen and the person leaving when the choice is one of the reports (006 Story 10)", () => {
    expect(messageText("move_to_report", { first: "Kabir Singh", last: "Arjun Mehta" })).toBe(
      "Kabir Singh reports to Arjun now. Choose someone outside Arjun's team, or give Kabir a new manager first.",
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

// B12: the line on the opening view.
describe("worksHere", () => {
  it.each([
    [1, "1 person works here"],
    [147, "147 people work here"],
  ])("%i → %s", (n, text) => {
    expect(worksHere(n)).toBe(text);
  });
});

describe("directoryHelp", () => {
  it.each([
    [147, false, "147 people work here"],
    [1, true, "1 person matches"],
    [0, true, "0 people match"],
    [40, true, "40 people match"],
  ])("%i, filtered %s → %s", (n, filtered, text) => {
    expect(directoryHelp(n, filtered)).toBe(text);
  });
});

// 006 Story 12 check 26 (T204): the People list's short form, no weekday, so Status fits two lines.
describe("exitListParts", () => {
  it("gives the day without its weekday, and why on its own", () => {
    expect(exitListParts("2026-12-04", "contract_ended", "2026-12-05")).toEqual({ left: "Left 4 Dec", why: "Contract ended" });
  });
  it("adds the year when it is not this year", () => {
    expect(exitListParts("2025-06-30", "retired", "2026-12-05")).toEqual({ left: "Left 30 Jun 2025", why: "Retired" });
  });
  it("an exit saved before the reason was asked has no why", () => {
    expect(exitListParts("2025-06-30", null, "2026-12-05")).toEqual({ left: "Left 30 Jun 2025", why: null });
  });
  it("the phone line joins both", () => {
    expect(exitListLine("2026-12-04", "let_go", "2026-12-05")).toBe("Left 4 Dec · Let go");
    expect(exitListLine("2025-06-30", null, "2026-12-05")).toBe("Left 30 Jun 2025");
  });
});

// 006 Story 11 check 36: "Left on <date> · <why>" on the profile and the People list.
describe("exitLine", () => {
  it("says the day and why", () => {
    expect(exitWhen("2026-12-04", "let_go", "2026-12-05")).toBe("Fri 4 Dec · Let go");
    expect(exitLine("2026-12-04", "contract_ended", "2026-12-05")).toBe("Left on Fri 4 Dec · Contract ended");
  });

  it("an exit saved before the reason was asked says the day only", () => {
    expect(exitLine("2025-06-30", null, "2026-12-05")).toBe("Left on Mon 30 Jun 2025");
  });

  it.each([
    ["exit_reason_required", "Choose why they are leaving"],
    ["exit_note_required", "Add a note to say why"],
    ["exit_note_too_long", "Note must be 500 characters or fewer"],
    ["last_day_invalid", "Enter a real date"],
    ["last_day_future", "Choose today or an earlier day"],
    ["last_day_before_join", "Choose a day on or after their join date"],
  ] as const)("%s reads: %s", (key, words) => {
    expect(messageText(key)).toBe(words);
  });
});

// Story 12 check 32: a title that already names the department isn't followed by it again.
describe("titleWithDepartment", () => {
  it("leaves out the department when the title names it", async () => {
    const { titleWithDepartment } = await import("./text");
    expect(titleWithDepartment("Head of People", "People")).toBe("Head of People");
    expect(titleWithDepartment("Engineering Manager", "Engineering")).toBe("Engineering Manager");
    expect(titleWithDepartment("Software Engineer", "Engineering")).toBe("Software Engineer · Engineering");
  });
});
