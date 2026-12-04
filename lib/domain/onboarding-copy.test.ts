import { describe, expect, it } from "vitest";
import { buildChecklist, type TemplateTask } from "@/lib/domain/onboarding-copy";

// buildChecklist(template, joinDate): one copy per template task, in sortOrder, with the same
// title, owner and order; dueDate = join date + dueOffsetDays in calendar days
// (contracts/changes.md §3 "onboarding-copy.ts"; data-model.md "onboarding_tasks"; OB-1).

const EIGHT: TemplateTask[] = [
  { title: "Send the welcome email", owner: "hr", sortOrder: 1, dueOffsetDays: -3 },
  { title: "Set up the laptop", owner: "it", sortOrder: 2, dueOffsetDays: -1 },
  { title: "Create the email account", owner: "it", sortOrder: 3, dueOffsetDays: 0 },
  { title: "Sign the contract", owner: "new_hire", sortOrder: 4, dueOffsetDays: 0 },
  { title: "Meet the team", owner: "manager", sortOrder: 5, dueOffsetDays: 1 },
  { title: "Read the policies", owner: "new_hire", sortOrder: 6, dueOffsetDays: 3 },
  { title: "Set first goals", owner: "manager", sortOrder: 7, dueOffsetDays: 7 },
  { title: "Check in after a month", owner: "hr", sortOrder: 8, dueOffsetDays: 30 },
];

function task(dueOffsetDays: number): TemplateTask {
  return { title: "Set up the laptop", owner: "it", sortOrder: 1, dueOffsetDays };
}

describe("buildChecklist", () => {
  it("gives 8 tasks for 8 template tasks, with the same titles, owners and order", () => {
    const checklist = buildChecklist(EIGHT, "2026-12-07");

    expect(checklist).toHaveLength(8);
    expect(checklist.map((t) => t.title)).toEqual(EIGHT.map((t) => t.title));
    expect(checklist.map((t) => t.owner)).toEqual(EIGHT.map((t) => t.owner));
    expect(checklist.map((t) => t.sortOrder)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(checklist[0]).toEqual({
      title: "Send the welcome email",
      owner: "hr",
      sortOrder: 1,
      dueDate: "2026-12-04",
    });
    expect(checklist[7]).toEqual({
      title: "Check in after a month",
      owner: "hr",
      sortOrder: 8,
      dueDate: "2027-01-06",
    });
  });

  it("gives no tasks for an empty template", () => {
    expect(buildChecklist([], "2026-12-07")).toEqual([]);
  });

  it("gives the join date for an offset of 0", () => {
    expect(buildChecklist([task(0)], "2026-12-07")[0].dueDate).toBe("2026-12-07");
  });

  it("crosses a month end: 2026-01-30 + 5 is 2026-02-04", () => {
    expect(buildChecklist([task(5)], "2026-01-30")[0].dueDate).toBe("2026-02-04");
  });

  it("crosses a year end: 2026-12-30 + 5 is 2027-01-04", () => {
    expect(buildChecklist([task(5)], "2026-12-30")[0].dueDate).toBe("2027-01-04");
  });

  it("lands on a leap day: 2028-02-27 + 2 is 2028-02-29", () => {
    expect(buildChecklist([task(2)], "2028-02-27")[0].dueDate).toBe("2028-02-29");
  });

  it("goes back for a negative offset: 2026-03-01 - 1 is 2026-02-28", () => {
    expect(buildChecklist([task(-1)], "2026-03-01")[0].dueDate).toBe("2026-02-28");
  });

  it("does not change the input list, even when it is not in sortOrder", () => {
    const template: TemplateTask[] = [EIGHT[2], EIGHT[0], EIGHT[1]].map((t) => ({ ...t }));
    const copy = structuredClone(template);

    const checklist = buildChecklist(template, "2026-12-07");

    expect(template).toEqual(copy);
    expect(checklist.map((t) => t.sortOrder)).toEqual([1, 2, 3]);
  });
});
