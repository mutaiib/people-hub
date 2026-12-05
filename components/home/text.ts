// Screen text for Home, word for word from specs/004-onboarding/contracts/routes.md, "Home".
// Texts that phases 2 and 3 or Onboarding already hold are imported from there:
// APPROVALS_TEXT, APPROVALS_NOTICES.approved, BALANCE_TEXT and waitingCount from
// components/leave/text.ts; peopleCount and COMMON_TEXT.tryAgain from components/people/text.ts.

import { APPROVALS_TEXT, MY_LEAVE_TEXT } from "@/components/leave/text";
import { formatDate } from "@/components/ui/format";
import { CHECKLIST_TEXT, ONBOARDING_TEXT } from "@/components/onboarding/text";

export function seeAllApprovals(n: number): string {
  return `See all ${n} in Approvals`;
}

export function onboardingCount(n: number): string {
  return n === 1 ? "1 person is onboarding" : `${n} people are onboarding`;
}

/** Both dates are YYYY-MM-DD. */
export function weekLine(start: string, end: string): string {
  return `${formatDate(start)} to ${formatDate(end)}`;
}

export const HOME_TEXT = {
  headings: {
    approvals: "Waiting for your approval",
    myTasks: "My tasks",
    balances: "My leave balances",
    requests: "My leave requests",
    offWeek: "Off this week",
    headcount: "Headcount by department",
    onboarding: "Onboarding in progress",
  },
  partError: "Something went wrong",
};

export const HOME_APPROVALS_TEXT = {
  openApprovals: "Open Approvals",
};

export const MY_TASKS_TEXT = {
  columns: { task: "Task", for: "For", due: "Due" },
  you: "You",
  overdueBadge: CHECKLIST_TEXT.overdueBadge,
  caption: "My tasks",
  empty: "You have no tasks.",
};

export const HOME_LEAVE_TEXT = {
  forYear: (year: number) => `For ${year}`,
  caption: "My leave requests",
  noRequests: MY_LEAVE_TEXT.noRequests,
  seeAll: "See all my leave",
};

export const OFF_WEEK_TEXT = {
  columns: { employee: APPROVALS_TEXT.columns.employee, dates: APPROVALS_TEXT.columns.dates },
  caption: "Off this week",
  emptyManager: "Nobody on your team is off this week.",
  emptyHr: "Nobody is off this week.",
};

export const HEADCOUNT_TEXT = {
  note: "Onboarding and Active employees. Exited employees are not counted.",
  caption: "Headcount by department",
  columns: { department: "Department", people: "People" },
  empty: "There are no departments yet.",
};

export const HOME_ONBOARDING_TEXT = {
  open: "Open Onboarding",
  empty: ONBOARDING_TEXT.emptyHr,
};
