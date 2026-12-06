// Screen text for the Onboarding screens, word for word from
// specs/004-onboarding/contracts/routes.md. "Try again" and "Page not found" are COMMON_TEXT in
// components/people/text.ts.

import { LABELS, firstName } from "@/components/leave/text";
import { formatDate } from "@/components/ui/format";
import { VOCAB } from "@/components/ui/text";
import { COMMON_TEXT } from "@/components/people/text";
import { templateTaskKey, type OnboardingMessageKey, type TemplateTaskKey } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";

const OWNER_LABELS: Record<OnboardingOwner, string> = {
  hr: "HR",
  it: "IT",
  manager: "Manager",
  new_hire: "New hire",
};

export function ownerLabel(owner: OnboardingOwner): string {
  return OWNER_LABELS[owner];
}

export function doneOfText(done: number, total: number): string {
  return `${done} of ${total} done`;
}

/** The friendly line beside the checklist ring: "3 steps to go", "All done! Welcome aboard." */
export function stepsLeftText(done: number, total: number): string {
  const left = Math.max(total - done, 0);
  if (left === 0) return "All done! Welcome aboard.";
  return left === 1 ? "1 step to go" : `${left} steps to go`;
}

/** Both dates are YYYY-MM-DD. "Joined Fri 4 Dec", as on the person page, with no "on" (owner audit, 6 Dec 2026). */
export function joinLine(joinDate: string, today: string): string {
  return `${VOCAB.joined(joinDate, today)} ${formatDate(joinDate)}`;
}

/**
 * Who must act on a stalled checklist (006 Story 10 check 10; OB-2): the new hire and the manager
 * by name, HR and IT by team. A manager task with no manager is HR's (004 Q2). Null when nobody is
 * late.
 */
export function waitingText(
  owners: readonly OnboardingOwner[],
  people: { hireName: string; managerName: string | null },
): string | null {
  const list = waitingWho(owners, people);
  return list === null ? null : `Waiting for ${list}`;
}

/** The who part alone: "Kabir Das, Arjun Mehta and IT". Null when nobody is late. */
export function waitingWho(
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
  return unique.length === 1 ? unique[0] : `${unique.slice(0, -1).join(", ")} and ${unique.at(-1)}`;
}

/** The "Waiting on" column on one line: "Kabir Das · Add contact details" (who, then the late task). */
export function waitingOnLine(
  owners: readonly OnboardingOwner[],
  taskTitle: string | null,
  people: { hireName: string; managerName: string | null },
): string | null {
  const who = waitingWho(owners, people);
  if (who === null) return null;
  return taskTitle ? `${who} \u00b7 ${taskTitle}` : who;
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
 * Where a new hire does one of their own tasks when it can't open in place (006 Story 10 checks 10
 * and 17; ER-3): the contact task on My profile, where the contact form is. The contact and policy
 * tasks open in a dialog where they show (task-opener.tsx, Story 12 check 40); this link is only the
 * contact task's fallback. Found by the template key (owner and place), never by title.
 */
const TASK_LINKS: Partial<Record<TemplateTaskKey, string>> = {
  contact_details: "/my-profile?edit=contact",
};

export function taskHref(task: { owner: OnboardingOwner; sortOrder: number }): string | undefined {
  const key = templateTaskKey(task);
  return key === null ? undefined : TASK_LINKS[key];
}

/** The leave policy dialog (006 Story 12 check 40): the new hire's task, and My leave's button. */
export const POLICY_TASK_TEXT = {
  /** The dialog's title when HR has saved more than one policy; with one, its own title. */
  heading: "Leave policy",
  /** My leave's button that opens the same dialog, without "I've read it". */
  open: "Leave policy",
  readIt: "I've read it",
  readItLabel: (title: string) => `I've read it: mark '${title}' as done`,
  /** In the look's name (check 37): "Questions? Ask Orange". */
  ask: (name: string) => `Questions? Ask ${name}`,
  empty: "HR hasn't added a leave policy yet.",
};

/** Browser tab titles (the root layout adds " · PeopleHub"). They are also the headings. */
export const TAB_TITLES = {
  checklist: (fullName: string) => `${fullName}'s checklist`,
  myChecklist: "My checklist",
};

/** Onboarding: /onboarding */
export const ONBOARDING_TEXT = {
  /** The hire in their own row's "Waiting on": the row already names them. */
  theHire: "New hire",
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
    waitingOn: "Waiting on",
    nextTask: "Next task",
  },
  noManager: COMMON_TEXT.noManager,
  noTasks: "No tasks",
  onTrack: "On track",
  showLabel: "Hires shown",
  showAll: "All",
  showOverdue: "Overdue",
  pagesLabel: "Pages of new hires",
  emptyOverdue: "Nobody is overdue.",
  emptyHr: "Nobody is onboarding.",
  emptyManager: "Nobody on your team is onboarding.",
};

/** One person's checklist: /onboarding/[id] */
export const CHECKLIST_TEXT = {
  /** Names the progress bar for a screen reader; its value reads "5 of 8 done". */
  progressLabel: "Checklist progress",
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
  /** In place of Mark as done on the new hire's own contact-details task (006 Story 10 check 15). */
  addContact: "Add your contact details",
  markDoneLabel: (title: string) => `Mark '${title}' as done`,
  /** A done task's quiet button (006 Story 12 check 17). */
  reopen: "Reopen",
  reopenLabel: (title: string) => `Reopen '${title}'`,
  /** The highlight above the steps: the next task (check 39). */
  next: "Next",
  /** The Next card when the task is the viewer's own to do (006 Story 12 check 27). */
  nextForYou: "Next for you",
  /** The owner chip on the new hire's own list. */
  you: "You",
  /** A grey tick the viewer can't press: "Arjun Mehta ticks this". */
  ticksThis: (who: string) => `${who} ticks this`,
  /** The Next card's button when the task is done somewhere else in the app. */
  goToTask: "Go to task",
  /** The fold that holds the done tasks: "Done · 5". */
  doneFold: (count: number) => `Done · ${count}`,
  /** The ring's middle: "5 of 8". */
  ringCount: (done: number, total: number) => `${done} of ${total}`,
  dueOn: (date: string) => `Due ${date}`,
  noTasksOnboarding: "No tasks yet.",
  noChecklist: (fullName: string) => `${firstName(fullName)} has no onboarding checklist.`,
};

/** The one addition to the profile. */
export const ONBOARDING_LINK_TEXT = {
  viewChecklist: "View onboarding checklist",
};

/** The notices at the top of a checklist, by the `?notice=` value. */
export const NOTICE_TEXT = {
  /** Names the task when it is known (006 Story 12 check 32). */
  done: (_fullName: string, title?: string) => (title ? `Done: ${title}.` : "Task marked as done."),
  all_done: (fullName: string) => `All tasks are done. ${firstName(fullName)} is now Active.`,
  added: (fullName: string) => `${fullName} is added. Here is their onboarding checklist.`,
  // Undo after Mark as done (006 Story 10 check 16).
  undone: () => "Task reopened.",
  undone_onboarding: (fullName: string) => `Task reopened. ${firstName(fullName)} is Onboarding again.`,
  // Reopen a done task, and its Undo (006 Story 12 check 17).
  reopened: (title: string) => `Reopened “${title}”.`,
  reopen_undone: () => "Task marked done again.",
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
  task_open: () => "This task is already open.",
  reopen_not_allowed: () => "Only the person who marked this task done, or HR, can reopen it.",
  checklist_finished: () => "This checklist is finished, so its tasks can't be reopened.",
  reopen_changed: () => "The checklist has changed since this task was reopened, so it can't be undone.",
};

/** The first name, or "This person" when the refusal carries no name. */
function nameOr({ fullName }: MessageDetails): string {
  return fullName ? firstName(fullName) : "This person";
}

export function messageText(key: OnboardingMessageKey, details: MessageDetails = {}): string {
  return MESSAGES[key](details);
}

export const MESSAGE_KEYS = Object.keys(MESSAGES) as OnboardingMessageKey[];
