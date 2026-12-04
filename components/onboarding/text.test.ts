import { describe, expect, it } from "vitest";
import {
  MESSAGE_KEYS,
  NOTICE_TEXT,
  doneOfText,
  messageText,
  nextTaskText,
  overdueText,
  progressLine,
} from "./text";

describe("messageText", () => {
  it("has text for every message key", () => {
    // The five rows of the "Messages" table in contracts/routes.md.
    expect(MESSAGE_KEYS).toHaveLength(5);

    for (const key of MESSAGE_KEYS) {
      expect(messageText(key).trim(), key).not.toBe("");
    }
  });

  it("fills in the first name of a person who has left", () => {
    expect(messageText("hire_exited", { fullName: "Kabir Das" })).toBe(
      "Kabir has left the company. Their checklist can't change.",
    );
  });

  it('says "This person" when there is no name', () => {
    expect(messageText("hire_not_onboarding")).toBe("This person is not onboarding. Their checklist can't change.");
    expect(messageText("hire_not_onboarding", { fullName: "Kabir Das" })).toBe(
      "Kabir is not onboarding. Their checklist can't change.",
    );
  });
});

describe("progress words", () => {
  it("counts overdue tasks", () => {
    expect(overdueText(0)).toBe("None");
    expect(overdueText(2)).toBe("2 overdue");
  });

  it("counts done tasks", () => {
    expect(doneOfText(5, 8)).toBe("5 of 8 done");
  });

  it("adds the overdue part only above 0", () => {
    expect(progressLine({ percent: 63, done: 5, total: 8, overdue: 1 })).toBe("63%, 5 of 8 done, 1 overdue");
    expect(progressLine({ percent: 63, done: 5, total: 8, overdue: 0 })).toBe("63%, 5 of 8 done");
  });

  it("says when no task is left", () => {
    expect(nextTaskText(null)).toBe("No tasks left");
  });
});

describe("notices", () => {
  it("names the person who is now Active by first name", () => {
    expect(NOTICE_TEXT.all_done("Kabir Das")).toBe("All tasks are done. Kabir is now Active.");
  });
});
