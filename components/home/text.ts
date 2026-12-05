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
    welcome: "Welcome",
    myTasks: "My tasks",
    balances: "My leave",
    requests: "My requests",
    offWeek: "Off this week",
    offMonth: "Who is off this month",
    nextLeave: "My next leave",
    onboarding: "Onboarding",
    changes: "What's changed",
  },
  /** Still read by approvals-part (group B) until it moves to the arrow. */
  seeAll: "See all",
  /** Names where a card's arrow goes: "Open My leave". */
  openPage: (page: string) => `Open ${page}`,
  openMyLeave: "Open My leave",
  openOnboarding: "Open Onboarding",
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
  withManagers: (n: number) => `${n} with managers`,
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
  spans: { overdue: "Overdue", week: "This week", next: "Next week", month: "Month", later: "Later" },
  emptyWhy: "",
  /** The main button of a new hire's Home: says what it opens; the task's name sits in the welcome card. */
  openTask: "Open next task",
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
  stripLabel: "Off this week",
  emptyManager: "Nobody's off this week",
  emptyHr: "Nobody's off this week",
  emptyWhy: "",
};

/** A new hire's welcome on Home (006 Story 11 check 10). */
export const WELCOME_TEXT = {
  heading: (firstName: string) => `Welcome, ${firstName}`,
  progress: (done: number, total: number) => `Your first weeks: ${done} of ${total} done`,
  next: (title: string) => `Next: ${title}`,
  barLabel: "Your checklist",
};

export const NEXT_LEAVE_TEXT = {
  label: "Your leave, next six weeks",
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

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The month view on Home (006 Story 11 check 22). */
export const MONTH_TEXT = {
  heading: "Who is off this month",
  previous: "Previous",
  next: "Next",
  today: "This month",
  /** "December 2026" for a month key written YYYY-MM. */
  title: (key: string) => `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`,
  more: (n: number) => `+${n} more`,
  empty: "Nobody is off this month.",
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  halfDay: "half day",
  /** The words for a screen reader: one line for each day with someone off or a holiday. */
  dayWords: (date: string, parts: string[]) => `${date}: ${parts.join(", ")}`,
};
