// Screen text for the Onboarding screens, word for word from
// specs/004-onboarding/contracts/routes.md. "Try again" and "Page not found" are COMMON_TEXT in
// components/people/text.ts.

import { LABELS, firstName } from "@/components/leave/text";
import { formatDate } from "@/components/ui/format";
import { COMMON_TEXT, STATUS_LABELS } from "@/components/people/text";
import type { OnboardingMessageKey } from "@/lib/domain/onboarding";
import type { EmployeeStatus, OnboardingOwner } from "@/lib/types";

const OWNER_LABELS: Record<OnboardingOwner, string> = {
  hr: "HR",
  it: "IT",
  manager: "Manager",
  new_hire: "New hire",
};

export function ownerLabel(owner: OnboardingOwner): string {
  return OWNER_LABELS[owner];
}

export function employeeStatusLabel(status: EmployeeStatus): string {
  return STATUS_LABELS[status];
}

export function percentText(n: number): string {
  return `${n}%`;
}

export function doneOfText(done: number, total: number): string {
  return `${done} of ${total} done`;
}

export function overdueText(n: number): string {
  return n === 0 ? "None" : `${n} overdue`;
}

export function nextTaskText(task: { title: string; owner: OnboardingOwner; dueDate: string } | null): string {
  if (task === null) return "No tasks left";
  return `${task.title} (${ownerLabel(task.owner)}, due ${formatDate(task.dueDate)})`;
}

/** "63%, 5 of 8 done", with ", <n> overdue" when above 0. A checklist with no tasks: "No tasks". */
export function progressLine(progress: { percent: number | null; done: number; total: number; overdue: number }): string {
  if (progress.percent === null) return ONBOARDING_TEXT.noTasks;
  const line = `${percentText(progress.percent)}, ${doneOfText(progress.done, progress.total)}`;
  return progress.overdue > 0 ? `${line}, ${overdueText(progress.overdue)}` : line;
}

export function doneByText(fullName: string, isoDate: string): string {
  return `Done by ${fullName} on ${formatDate(isoDate)}`;
}

/** Both dates are YYYY-MM-DD. */
export function joinLine(joinDate: string, today: string): string {
  return `${joinDate > today ? "Joins" : "Joined"} on ${formatDate(joinDate)}`;
}

/** Browser tab titles (the root layout adds " · PeopleHub"). They are also the headings. */
export const TAB_TITLES = {
  checklist: (fullName: string) => `${fullName}'s checklist`,
  myChecklist: "My checklist",
};

/** Onboarding: /onboarding */
export const ONBOARDING_TEXT = {
  title: "Onboarding",
  myChecklistHeading: "My checklist",
  newHiresHeading: "New hires",
  caption: "New hires",
  columns: {
    newHire: "New hire",
    manager: "Manager",
    joinDate: "Join date",
    progress: "Progress",
    overdue: "Overdue",
    nextTask: "Next task",
  },
  noManager: COMMON_TEXT.noManager,
  noTasks: "No tasks",
  emptyHr: "Nobody is onboarding right now.",
  emptyManager: "Nobody on your team is onboarding right now.",
  loadError: "We can't load onboarding.",
};

/** One person's checklist: /onboarding/[id] */
export const CHECKLIST_TEXT = {
  backToOnboarding: "Back to Onboarding",
  backToHome: "Back to Home",
  exitedLine: (fullName: string) => `${firstName(fullName)} has left the company. Their checklist can't change.`,
  finishedLine: (fullName: string) => `${firstName(fullName)} has finished onboarding.`,
  columns: { task: "Task", owner: "Owner", due: "Due", status: "Status" },
  actions: LABELS.actions,
  overdueBadge: "Overdue",
  toDo: "To do",
  doneBadge: "Done",
  markDone: "Mark as done",
  markDoneLabel: (title: string) => `Mark ${title} as done`,
  noTasksOnboarding: "This checklist has no tasks.",
  noChecklist: (fullName: string) => `${firstName(fullName)} has no onboarding checklist.`,
  loadError: "We can't load this checklist.",
};

/** The one addition to the profile. */
export const ONBOARDING_LINK_TEXT = {
  viewChecklist: "View onboarding checklist",
};

/** The notices at the top of a checklist, by the `?notice=` value. */
export const NOTICE_TEXT = {
  done: () => "Task marked as done.",
  all_done: (fullName: string) => `All tasks are done. ${firstName(fullName)} is now Active.`,
};

type MessageDetails = { fullName?: string };

const MESSAGES: Record<OnboardingMessageKey, (d: MessageDetails) => string> = {
  task_not_found: () => "We can't find this task.",
  task_already_done: () => "This task is already done.",
  hire_exited: (d) => `${nameOr(d)} has left the company. Their checklist can't change.`,
  hire_not_onboarding: (d) => `${nameOr(d)} is not onboarding. Their checklist can't change.`,
  no_access: () => "You don't have access to this",
};

/** The first name, or "This person" when the refusal carries no name. */
function nameOr({ fullName }: MessageDetails): string {
  return fullName ? firstName(fullName) : "This person";
}

export function messageText(key: OnboardingMessageKey, details: MessageDetails = {}): string {
  return MESSAGES[key](details);
}

export const MESSAGE_KEYS = Object.keys(MESSAGES) as OnboardingMessageKey[];
