import { describe, expect, it } from "vitest";
import { pickSpan, spanOf, splitTasks } from "./task-spans";

const today = "2026-12-07"; // a Monday

describe("splitTasks", () => {
  it("puts every task in one span, so the counts add up", () => {
    const days = ["2026-12-01", "2026-12-07", "2026-12-13", "2026-12-14", "2026-12-20", "2026-12-21", "2027-01-07", "2027-01-08", "2027-03-01"];
    const groups = splitTasks(days.map((dueDate) => ({ dueDate })), today);
    const sum = Object.values(groups).reduce((n, rows) => n + rows.length, 0);
    expect(sum).toBe(days.length);
    expect(groups.overdue).toHaveLength(1);
    expect(groups.week).toHaveLength(2);
    expect(groups.next).toHaveLength(2);
    expect(groups.month.length + groups.later.length).toBe(4);
  });

  it("puts a task due after next month in Later", () => {
    expect(spanOf("2027-02-01", today)).toBe("later");
    expect(spanOf("2027-01-07", today)).toBe("month");
  });
});

describe("pickSpan", () => {
  const groups = { overdue: [], week: [], next: [1], month: [], later: [1] };
  it("opens on the first span with tasks", () => expect(pickSpan(groups, undefined)).toBe("next"));
  it("keeps the span in the address when it has tasks", () => expect(pickSpan(groups, "later")).toBe("later"));
  it("ignores an empty or unknown span", () => {
    expect(pickSpan(groups, "week")).toBe("next");
    expect(pickSpan(groups, "nope")).toBe("next");
  });
});
