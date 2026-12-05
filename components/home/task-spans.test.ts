import { describe, expect, it } from "vitest";
import { pickSpan, spanOf, splitTasks } from "./task-spans";

const today = "2026-12-07"; // a Monday

describe("splitTasks", () => {
  it("puts a late task in This week and leaves out tasks after next week", () => {
    const days = ["2026-12-01", "2026-12-07", "2026-12-13", "2026-12-14", "2026-12-20", "2026-12-21"];
    const groups = splitTasks(days.map((dueDate) => ({ dueDate })), today);
    expect(groups.week.map((t) => t.dueDate)).toEqual(["2026-12-01", "2026-12-07", "2026-12-13"]);
    expect(groups.next).toHaveLength(2);
  });

  it("names the view of one date", () => {
    expect(spanOf("2026-11-01", today)).toBe("week");
    expect(spanOf("2026-12-20", today)).toBe("next");
    expect(spanOf("2027-02-01", today)).toBeNull();
  });
});

describe("pickSpan", () => {
  it("opens on This week", () => expect(pickSpan(undefined)).toBe("week"));
  it("keeps Next week from the address", () => expect(pickSpan("next")).toBe("next"));
  it("ignores an unknown view", () => expect(pickSpan("later")).toBe("week"));
});
