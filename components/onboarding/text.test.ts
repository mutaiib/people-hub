import { describe, expect, it } from "vitest";
import {
  MESSAGE_KEYS,
  NOTICE_TEXT,
  CHECKLIST_TEXT,
  doneOfText,
  messageText,
  stepsLeftText,
  taskHref,
  lateLine,
  waitingText,
  waitingOnLine,
  joinLine,
} from "./text";

describe("messageText", () => {
  it("has text for every message key", () => {
    // The five rows of the "Messages" table in contracts/routes.md, and the four of 006 Story 10
    // checks 15 and 16 (the contact task and Undo), and the four of Story 12 check 17 (Reopen).
    expect(MESSAGE_KEYS).toHaveLength(13);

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
  it("counts done tasks", () => {
    expect(doneOfText(5, 8)).toBe("5 of 8 done");
  });

  it("says how many steps are left, and cheers at the end (check 39)", () => {
    expect(stepsLeftText(5, 8)).toBe("3 steps to go");
    expect(stepsLeftText(7, 8)).toBe("1 step to go");
    expect(stepsLeftText(8, 8)).toBe("All done! Welcome aboard.");
    expect(CHECKLIST_TEXT.ringCount(5, 8)).toBe("5 of 8");
    expect(CHECKLIST_TEXT.doneFold(3)).toBe("Done · 3");
    expect(CHECKLIST_TEXT.markDoneLabel("Sign the contract")).toBe("Mark 'Sign the contract' as done");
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
  // By the template key (owner and place), never the title (006 Story 10 checks 10 and 17).
  it("links the contact task to My profile, where the contact form is", () => {
    expect(taskHref({ owner: "new_hire", sortOrder: 6 })).toBe("/my-profile?edit=contact");
  });

  it("gives the policy task no link: it opens in a dialog, and no address opens it (Story 12 check 40)", () => {
    expect(taskHref({ owner: "new_hire", sortOrder: 5 })).toBeUndefined();
  });

  it("links no other task", () => {
    expect(taskHref({ owner: "manager", sortOrder: 7 })).toBeUndefined();
    expect(taskHref({ owner: "hr", sortOrder: 6 })).toBeUndefined();
  });
});

describe("Undo after Mark as done (006 Story 10 check 16)", () => {
  it("names a reopened task in curly quotes, as the Activity log does (006 Story 12 check 17)", () => {
    expect(NOTICE_TEXT.reopened("Welcome meeting and team introductions")).toBe("Reopened “Welcome meeting and team introductions”.");
  });

  it("says the task reopened, and names a person who is Onboarding again", () => {
    expect(NOTICE_TEXT.undone()).toBe("Task reopened.");
    expect(NOTICE_TEXT.undone_onboarding("Kabir Das")).toBe("Task reopened. Kabir is Onboarding again.");
  });

  it("explains each refusal in plain words", () => {
    expect(messageText("not_your_mark")).toBe("Only the person who marked this task done can undo it.");
    expect(messageText("checklist_changed")).toBe(
      "The checklist has changed since this task was marked done, so it can't be undone.",
    );
    expect(messageText("task_not_done")).toBe("This task is not done, so there is nothing to undo.");
    expect(messageText("contact_task")).toBe(
      "This task is done by saving a phone number and emergency contact on My profile.",
    );
  });
});

describe("lateLine (006 Story 11)", () => {
  const people = { hireName: "Kabir Das", managerName: "Arjun Mehta" };
  it("names who must act and the late task", () => {
    expect(lateLine(["new_hire"], "Add contact details", people)).toBe("Waiting for Kabir Das: Add contact details");
  });
  it("says who without a task, and nothing when nobody is late", () => {
    expect(lateLine(["it"], null, people)).toBe("Waiting for IT");
    expect(lateLine([], "x", people)).toBeNull();
  });
});

describe("waitingOnLine", () => {
  const people = { hireName: "Kabir Das", managerName: "Arjun Mehta" };
  it("puts who and the task on one line", () => {
    expect(waitingOnLine(["new_hire"], "Add contact details", people)).toBe("Kabir Das · Add contact details");
    expect(waitingOnLine(["it"], null, people)).toBe("IT");
    expect(waitingOnLine([], "x", people)).toBeNull();
  });
});

// Owner audit, 6 Dec 2026: one way to say a join date, as the person page does.
describe("joinLine", () => {
  it("says Joined or Joins with the date, with no \"on\"", () => {
    expect(joinLine("2026-12-04", "2026-12-06")).toMatch(/^Joined \w{3} 4 Dec/);
    expect(joinLine("2026-12-14", "2026-12-06")).toMatch(/^Joins \w{3} 14 Dec/);
  });
});
