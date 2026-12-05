import { describe, expect, it } from "vitest";
import {
  MESSAGE_KEYS,
  NOTICE_TEXT,
  doneOfText,
  messageText,
  nextTaskText,
  overdueText,
  progressLine,
  taskHref,
  waitingText,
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

// 006 Story 10 check 10 (ER-3, OB-2).
describe("waitingText: who must act on a stalled checklist", () => {
  const people = { hireName: "Kabir Singh", managerName: "Arjun Mehta" };

  it("names the new hire and the manager by name, and HR and IT by team", () => {
    expect(waitingText(["new_hire", "manager", "hr", "it"], people)).toBe(
      "Waiting for Kabir Singh, Arjun Mehta, HR and IT",
    );
    expect(waitingText(["new_hire"], people)).toBe("Waiting for Kabir Singh");
    expect(waitingText(["manager", "it"], people)).toBe("Waiting for Arjun Mehta and IT");
  });

  it("a manager task with no manager waits for HR, named once", () => {
    expect(waitingText(["manager", "hr"], { hireName: "Kabir Singh", managerName: null })).toBe("Waiting for HR");
  });

  it("says nothing when nobody is late", () => {
    expect(waitingText([], people)).toBeNull();
  });
});

describe("taskHref: the new hire's own tasks link to where they are done", () => {
  it("links the contact task to the person's contact form", () => {
    expect(taskHref("Add your phone number and emergency contact", "k1")).toBe("/people/k1/contact");
  });

  it("links the policy task to the HR assistant, which answers from the policy", () => {
    expect(taskHref("Read the leave policy", "k1")).toBe("/assistant");
  });

  it("links no other task", () => {
    expect(taskHref("Agree goals for the first 90 days", "k1")).toBeUndefined();
  });
});
