// The checklist a new employee gets on add: a copy of the onboarding template
// (contracts/changes.md §3 "onboarding-copy.ts"; data-model.md "onboarding_tasks"; OB-1).
// Pure: no database, clock or network. It never changes its input and never assumes 8 tasks.

import { addDays } from "@/lib/domain/dates";
import type { OnboardingOwner } from "@/lib/types";

export type TemplateTask = {
  title: string;
  owner: OnboardingOwner;
  sortOrder: number;
  dueOffsetDays: number;
};

export type ChecklistTask = {
  title: string;
  owner: OnboardingOwner;
  sortOrder: number;
  dueDate: string;
};

/** One copy per template task, in sortOrder; dueDate is joinDate plus dueOffsetDays calendar days. */
export function buildChecklist(template: TemplateTask[], joinDate: string): ChecklistTask[] {
  return [...template]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((task) => ({
      title: task.title,
      owner: task.owner,
      sortOrder: task.sortOrder,
      dueDate: addDays(joinDate, task.dueOffsetDays),
    }));
}
