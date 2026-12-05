import { describe, expect, it, vi } from "vitest";

// The short date hides the year of today, so the clock is fixed.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));

import {
  HOME_TEXT,
  WHATS_CHANGED_TEXT,
  changeSentence,
  changesShown,
} from "./text";

// The words of "What's changed" on Home (006 Story 9 check 3, task T060).

const base = { logId: "1", at: "2026-12-04T09:30:00.000Z", href: "/x" };
const dates = {
  startDate: "2026-12-14",
  endDate: "2026-12-15",
  halfDay: false,
};

describe("What's changed: text", () => {
  it("has its heading and its empty state", () => {
    expect(HOME_TEXT.headings.changes).toBe("What's changed");
    expect(WHATS_CHANGED_TEXT.empty).toBe("Nothing new this week");
  });

  it.each([
    ["approved", "Your leave for Mon 14 – Tue 15 Dec was approved."],
    ["rejected", "Your leave for Mon 14 – Tue 15 Dec was rejected."],
    ["cancelled", "Your leave for Mon 14 – Tue 15 Dec was cancelled."],
    ["ended_early", "Your leave for Mon 14 – Tue 15 Dec was ended early."],
  ] as const)("says your leave was %s", (decision, sentence) => {
    expect(
      changeSentence({ ...base, kind: "leave_decided", decision, ...dates }),
    ).toBe(sentence);
  });

  it("writes a half day as one date", () => {
    expect(
      changeSentence({
        ...base,
        kind: "leave_decided",
        decision: "approved",
        startDate: "2026-12-14",
        endDate: "2026-12-14",
        halfDay: true,
      }),
    ).toBe("Your leave for Mon 14 Dec (half day) was approved.");
  });

  it("counts a new hire's own tasks", () => {
    expect(changeSentence({ ...base, kind: "your_checklist", tasks: 1 })).toBe(
      "Your checklist is ready. 1 task is yours.",
    );
    expect(changeSentence({ ...base, kind: "your_checklist", tasks: 4 })).toBe(
      "Your checklist is ready. 4 tasks are yours.",
    );
  });

  it("says a checklist is finished", () => {
    expect(changeSentence({ ...base, kind: "checklist_done" })).toBe(
      "Your checklist is finished. You are now Active.",
    );
  });

  it("says who joined or left your team", () => {
    expect(
      changeSentence({
        ...base,
        kind: "joined_team",
        name: "Lena Fox",
        tasks: 0,
      }),
    ).toBe("Lena Fox joined your team.");
    expect(
      changeSentence({
        ...base,
        kind: "joined_team",
        name: "Lena Fox",
        tasks: 2,
      }),
    ).toBe("Lena Fox joined your team. 2 tasks on their checklist are yours.");
    expect(
      changeSentence({ ...base, kind: "left_team", name: "Lena Fox" }),
    ).toBe("Lena Fox left your team.");
  });

  it("says a report finished onboarding", () => {
    expect(
      changeSentence({ ...base, kind: "report_active", name: "Kabir Das" }),
    ).toBe("Kabir Das finished onboarding and is now Active.");
  });

  it("says who was added or left, for HR", () => {
    expect(
      changeSentence({
        ...base,
        kind: "person_added",
        name: "Lena Fox",
        tasks: 0,
      }),
    ).toBe("Lena Fox was added.");
    expect(
      changeSentence({
        ...base,
        kind: "person_added",
        name: "Lena Fox",
        tasks: 1,
      }),
    ).toBe("Lena Fox was added. 1 task on their checklist is yours.");
    expect(
      changeSentence({ ...base, kind: "person_exited", name: "Lena Fox" }),
    ).toBe("Lena Fox left the company.");
  });

  it("says a request with no manager waits for HR", () => {
    expect(
      changeSentence({
        ...base,
        kind: "request_no_manager",
        name: "Lena Fox",
        ...dates,
      }),
    ).toBe(
      "Lena Fox asked for leave for Mon 14 – Tue 15 Dec. They have no manager, so you decide.",
    );
  });

  it("says when only some are shown", () => {
    expect(changesShown(10, 10)).toBeNull();
    expect(changesShown(10, 13)).toBe("Showing the 10 newest of 13 changes.");
  });
});
