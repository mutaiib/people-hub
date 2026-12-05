// Screen text for Home, word for word from specs/004-onboarding/contracts/routes.md, "Home".
// Texts that phases 2 and 3 or Onboarding already hold are imported from there:
// APPROVALS_TEXT, APPROVALS_NOTICES.approved, BALANCE_TEXT and waitingCount from
// components/leave/text.ts; peopleCount and COMMON_TEXT.tryAgain from components/people/text.ts.

import { APPROVALS_TEXT, MY_LEAVE_TEXT } from "@/components/leave/text";
import { formatDate, formatRequestDates } from "@/components/ui/format";
import { CHECKLIST_TEXT, ONBOARDING_TEXT } from "@/components/onboarding/text";
import type { ChangeLine } from "@/lib/domain/whats-changed";

export function seeAllApprovals(n: number): string {
  return `See all ${n} in Approvals`;
}

export function onboardingCount(n: number): string {
  return n === 1 ? "1 person is onboarding" : `${n} people are onboarding`;
}

/** Both dates are YYYY-MM-DD. */
export function weekLine(start: string, end: string): string {
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export const HOME_TEXT = {
  headings: {
    approvals: "Waiting for your approval",
    myTasks: "My tasks",
    balances: "My leave",
    requests: "My requests",
    offWeek: "Off this week",
    headcount: "Headcount",
    onboarding: "Onboarding",
    changes: "What's changed",
  },
  seeAll: "See all",
  open: "Open",
  partError: "Something went wrong",
};

/** The figure cards at the top of HR Home. */
export const FIGURES_TEXT = {
  waiting: "Waiting for you",
  waitingNote: "Leave requests",
  onboarding: "Onboarding",
  overdueNote: (n: number) => (n === 0 ? "All on track" : `${n} overdue`),
  offWeek: "Off this week",
  offNote: "Approved leave",
  headcount: "Headcount",
  departmentsNote: (n: number) => (n === 1 ? "1 department" : `${n} departments`),
  overdueBanner: (n: number) => (n === 1 ? "1 new hire has overdue tasks" : `${n} new hires have overdue tasks`),
  seeOnboarding: "See onboarding",
};

export const HOME_APPROVALS_TEXT = {
  openApprovals: "Open Approvals",
};

export const MY_TASKS_TEXT = {
  columns: { task: "Task", for: "For", due: "Due" },
  you: "You",
  overdueBadge: CHECKLIST_TEXT.overdueBadge,
  caption: "My tasks",
  empty: "No tasks for you",
  emptySpan: "Nothing due",
  spans: { overdue: "Overdue", week: "This week", next: "Next week", month: "Next month" },
  emptyWhy: "",
  firstTask: "Open my first task",
};

export const HOME_LEAVE_TEXT = {
  forYear: (year: number) => `For ${year}`,
  caption: "My leave requests",
  noRequests: MY_LEAVE_TEXT.noRequests,
  seeAll: "See all my leave",
};

export const OFF_WEEK_TEXT = {
  columns: {
    employee: APPROVALS_TEXT.columns.employee,
    dates: APPROVALS_TEXT.columns.dates,
  },
  caption: "Off this week",
  emptyManager: "Nobody's off this week",
  emptyHr: "Nobody's off this week",
  emptyWhy: "",
};

export const HEADCOUNT_TEXT = {
  people: "people",
  caption: "Headcount by department",
  columns: { department: "Department", people: "People" },
  empty: "No departments yet",
};

export const HOME_ONBOARDING_TEXT = {
  open: "Open Onboarding",
  empty: ONBOARDING_TEXT.emptyHr,
  more: (n: number) => (n === 1 ? "1 more" : `${n} more`),
};

// "What's changed" (006 Story 9 check 3, task T060).
export const WHATS_CHANGED_TEXT = {
  empty: "Nothing new this week",
  /** "3 people added" when several of one kind happen the same day. */
  grouped: {
    person_added: (n: number) => `${n} people added`,
    person_exited: (n: number) => `${n} people left the company`,
    joined_team: (n: number) => `${n} people joined your team`,
    left_team: (n: number) => `${n} people left your team`,
    report_active: (n: number) => `${n} people finished onboarding`,
    request_no_manager: (n: number) => `${n} requests need you: no manager`,
    leave_decided: (n: number) => `${n} of your requests were decided`,
    your_checklist: (n: number) => `${n} checklist updates`,
    checklist_done: (n: number) => `${n} checklists finished`,
  } as Record<string, (n: number) => string>,
};

function tasksAreYours(n: number, onTheirChecklist: boolean): string {
  const where = onTheirChecklist ? " on their checklist" : "";
  return n === 1 ? `1 task${where} is yours.` : `${n} tasks${where} are yours.`;
}

/** One line of "What's changed", as a plain sentence. */
export function changeSentence(line: ChangeLine): string {
  switch (line.kind) {
    case "leave_decided":
      return `Your leave for ${formatRequestDates(line.startDate, line.endDate, line.halfDay)} was ${line.decision === "ended_early" ? "ended early" : line.decision}.`;
    case "your_checklist":
      return `Your checklist is ready. ${tasksAreYours(line.tasks, false)}`;
    case "checklist_done":
      return "Your checklist is finished. You are now Active.";
    case "joined_team":
      return line.tasks > 0
        ? `${line.name} joined your team. ${tasksAreYours(line.tasks, true)}`
        : `${line.name} joined your team.`;
    case "left_team":
      return `${line.name} left your team.`;
    case "report_active":
      return `${line.name} finished onboarding and is now Active.`;
    case "person_added":
      return line.tasks > 0
        ? `${line.name} was added. ${tasksAreYours(line.tasks, true)}`
        : `${line.name} was added.`;
    case "person_exited":
      return `${line.name} left the company.`;
    case "request_no_manager":
      return `${line.name} asked for leave for ${formatRequestDates(line.startDate, line.endDate, line.halfDay)}. They have no manager, so you decide.`;
  }
}

/** Says how many are shown when the list is cut short; null when every line shows. */
export function changesShown(shown: number, total: number): string | null {
  return total > shown
    ? `Showing the ${shown} newest of ${total} changes.`
    : null;
}
