// Screen text for Home, word for word from specs/004-onboarding/contracts/routes.md, "Home".

import { formatDate, formatRequestDates } from "@/components/ui/format";
import type { ChangeLine } from "@/lib/domain/whats-changed";

/** Both dates are YYYY-MM-DD. */
export function weekLine(start: string, end: string): string {
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export const HOME_TEXT = {
  headings: {
    approvals: "Waiting for your approval",
    welcome: "Welcome",
    myTasks: "My tasks",
    myLeave: "My leave",
    whosOff: "Who's off",
    onboarding: "Onboarding",
    changes: "What's changed",
  },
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

export const MY_TASKS_TEXT = {
  columns: { task: "Task", for: "For", due: "Due" },
  you: "You",
  caption: "My tasks",
  emptySpan: "Nothing due",
  spans: { overdue: "Overdue", week: "This week", next: "Next week", month: "Month", later: "Later" },
  /** The main button of a new hire's Home: says what it opens; the task's name sits in the welcome card. */
  openTask: "Open next task",
};

/** Home's "My leave" card (Story 11 check 32). */
/** "5 left of 6 · 1 waiting": the words beside a meter on Home's My leave card. */
export function meterWords(card: { allocated: number | null; used: number; pending: number }): string {
  const allocated = card.allocated ?? 0;
  const left = Math.max(0, allocated - card.used - card.pending);
  const base = `${left} left of ${allocated}`;
  return card.pending > 0 ? `${base} · ${card.pending} waiting` : base;
}

export const MY_LEAVE_PART_TEXT = {
  nothingComing: "No leave coming up.",
};

/** Home's "Who's off" card (Story 11 check 32). */
export const WHOS_OFF_TEXT = {
  switchLabel: "Who's off, shown by",
  week: "Week",
  month: "Month",
  noOne: "No one off",
  halfDay: "(half day)",
  nobodyThisWeek: "Nobody is off this week.",
  nobodyThisMonth: "Nobody is off this month.",
};

/** A new hire's welcome on Home (006 Story 11 check 10). */
export const WELCOME_TEXT = {
  heading: (firstName: string) => `Welcome, ${firstName}`,
  progress: (done: number, total: number) => `Your first weeks: ${done} of ${total} done`,
  next: (title: string) => `Next: ${title}`,
  barLabel: "Your checklist",
};

// "What's changed" (006 Story 9 check 3, task T060).
export const WHATS_CHANGED_TEXT = {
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

