// Screen text for the Onboarding screens, word for word from
// specs/004-onboarding/contracts/routes.md. "Try again" and "Page not found" are COMMON_TEXT in
// components/people/text.ts.

import { LABELS, firstName } from "@/components/leave/text";
import { formatDate } from "@/components/ui/format";
import { COMMON_TEXT, STATUS_LABELS } from "@/components/people/text";
import { templateTaskKey, type OnboardingMessageKey, type TemplateTaskKey } from "@/lib/domain/onboarding";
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

/**
 * Who must act on a stalled checklist (006 Story 10 check 10; OB-2): the new hire and the manager
 * by name, HR and IT by team. A manager task with no manager is HR's (004 Q2). Null when nobody is
 * late.
 */
export function waitingText(
  owners: readonly OnboardingOwner[],
  { hireName, managerName }: { hireName: string; managerName: string | null },
): string | null {
  const names = owners.map((owner) => {
    if (owner === "new_hire") return hireName;
    if (owner === "manager") return managerName ?? OWNER_LABELS.hr;
    return OWNER_LABELS[owner];
  });
  const unique = [...new Set(names)];
  if (unique.length === 0) return null;
  const list = unique.length === 1 ? unique[0] : `${unique.slice(0, -1).join(", ")} and ${unique.at(-1)}`;
  return `Waiting for ${list}`;
}

/** "Waiting for Kabir Das: Add contact details": who must act, and on which late task. */
export function lateLine(
  owners: readonly OnboardingOwner[],
  taskTitle: string | null,
  people: { hireName: string; managerName: string | null },
): string | null {
  const who = waitingText(owners, people);
  if (who === null) return null;
  return taskTitle ? `${who}: ${taskTitle}` : who;
}

/**
 * Where a new hire does one of their own tasks (006 Story 10 checks 10 and 17; ER-3): the contact
 * task on My profile, where the contact form is, the policy task in the HR assistant, which answers
 * from the policy. Found by the template key (owner and place), never by title; any other task has
 * no link.
 */
const TASK_LINKS: Record<TemplateTaskKey, string> = {
  contact_details: "/my-profile",
  leave_policy: "/assistant",
};

export function taskHref(task: { owner: OnboardingOwner; sortOrder: number }): string | undefined {
  const key = templateTaskKey(task);
  return key === null ? undefined : TASK_LINKS[key];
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
    startDate: "Start date",
    progress: "Progress",
    overdue: "Status",
    nextTask: "Next task",
  },
  noManager: COMMON_TEXT.noManager,
  noTasks: "No tasks",
  onTrack: "On track",
  emptyHr: "Nobody is onboarding.",
  emptyManager: "Nobody on your team is onboarding.",
  loadError: "We can't load onboarding.",
};

/** One person's checklist: /onboarding/[id] */
export const CHECKLIST_TEXT = {
  backToOnboarding: "Back to Onboarding",
  backToHome: "Back to Home",
  exitedLine: (fullName: string) => `${firstName(fullName)} has left the company. Their checklist can't change.`,
  finishedLine: (fullName: string) => `${firstName(fullName)} has finished onboarding.`,
  columns: { task: "Task", owner: "Owner", due: "Due", status: "Status", doneBy: "Done by" },
  actions: LABELS.actions,
  overdueBadge: "Overdue",
  toDo: "To do",
  doneBadge: "Done",
  markDone: "Mark as done",
  saving: "Saving…",
  /** In place of Mark as done on the new hire's own contact-details task (006 Story 10 check 15). */
  addContact: "Add your contact details",
  markDoneLabel: (title: string) => `Mark ${title} as done`,
  noTasksOnboarding: "No tasks yet.",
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
  added: (fullName: string) => `${fullName} is added. Here is their onboarding checklist.`,
  // Undo after Mark as done (006 Story 10 check 16).
  undone: () => "Task reopened.",
  undone_onboarding: (fullName: string) => `Task reopened. ${firstName(fullName)} is Onboarding again.`,
  undo: "Undo",
};

type MessageDetails = { fullName?: string };

const MESSAGES: Record<OnboardingMessageKey, (d: MessageDetails) => string> = {
  task_not_found: () => "We can't find this task.",
  task_already_done: () => "This task is already done.",
  hire_exited: (d) => `${nameOr(d)} has left the company. Their checklist can't change.`,
  hire_not_onboarding: (d) => `${nameOr(d)} is not onboarding. Their checklist can't change.`,
  no_access: () => "You don't have access to this",
  contact_task: () => "This task is done by saving a phone number and emergency contact on My profile.",
  task_not_done: () => "This task is not done, so there is nothing to undo.",
  not_your_mark: () => "Only the person who marked this task done can undo it.",
  checklist_changed: () => "The checklist has changed since this task was marked done, so it can't be undone.",
};

/** The first name, or "This person" when the refusal carries no name. */
function nameOr({ fullName }: MessageDetails): string {
  return fullName ? firstName(fullName) : "This person";
}

export function messageText(key: OnboardingMessageKey, details: MessageDetails = {}): string {
  return MESSAGES[key](details);
}

export const MESSAGE_KEYS = Object.keys(MESSAGES) as OnboardingMessageKey[];
