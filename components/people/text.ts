// Screen text for the People screens, word for word from specs/002-people/contracts/routes.md.

import { formatDayMonth, formatShortDate } from "@/components/ui/format";
import { VOCAB } from "@/components/ui/text";
import type { MessageKey } from "@/lib/domain/employee-input";
import type { ExitReason } from "@/lib/domain/exit-input";
import type { MessageNames } from "@/lib/domain/people-decisions";
import type { EmployeeStatus, Role } from "@/lib/types";

export const ROLE_LABELS: Record<Role, string> = {
  hr_admin: "HR Admin",
  manager: "Manager",
  employee: "Employee",
};

export const STATUS_LABELS: Record<EmployeeStatus, string> = {
  onboarding: "Onboarding",
  active: "Active",
  exited: "Exited",
};

/** Why someone left, in the HR team's words, in the order the exit form shows them (006 Story 11 check 36). */
export const EXIT_REASON_LABELS: Record<ExitReason, string> = {
  resigned: "Resigned",
  let_go: "Let go",
  retired: "Retired",
  contract_ended: "Contract ended",
  other: "Other",
};

/** "Fri 4 Dec · Let go": the last working day and why. An exit saved before the reason was asked has the day only. */
export function exitWhen(exitDate: string, reason: ExitReason | null, today: string): string {
  const day = formatShortDate(exitDate, today);
  return reason === null ? day : `${day} \u00b7 ${EXIT_REASON_LABELS[reason] ?? reason}`;
}

/** "Left on Fri 4 Dec · Let go", for an Exited person on People (006 Story 11 check 36). */
export function exitLine(exitDate: string, reason: ExitReason | null, today: string): string {
  return `Left on ${exitWhen(exitDate, reason, today)}`;
}

/**
 * The People list's short form (006 Story 12 check 26, T204): "Left 4 Dec" (the year when it is not
 * this year, no weekday) and why on its own, so Status fits on two lines beside the badge.
 */
export function exitListParts(exitDate: string, reason: ExitReason | null, today: string): { left: string; why: string | null } {
  return { left: `Left ${formatDayMonth(exitDate, today)}`, why: reason === null ? null : (EXIT_REASON_LABELS[reason] ?? reason) };
}

/** "Left 4 Dec · Let go": the People list's line on a phone. */
export function exitListLine(exitDate: string, reason: ExitReason | null, today: string): string {
  const { left, why } = exitListParts(exitDate, reason, today);
  return why === null ? left : `${left} \u00b7 ${why}`;
}

/** The first word of the full name. */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

export function peopleCount(n: number): string {
  return n === 1 ? "1 person" : `${n} people`;
}

/** The line on the directory's opening view: `n` people are Onboarding or Active (B12). */
export function worksHere(n: number): string {
  return n === 1 ? "1 person works here" : `${n} people work here`;
}

/** The line under People's title: how many people match, whether or not a filter is on. */
export function directoryHelp(total: number, isFiltered: boolean): string {
  if (isFiltered) return total === 1 ? "1 person matches" : `${total} people match`;
  return worksHere(total);
}

export const COMMON_TEXT = {
  noManager: "No manager",
  notAdded: "Not added",
  working: "Working",
  onLeave: "On leave",
  backToPeople: "Back to People",
  backToProfile: (first: string) => `Back to ${first}'s profile`,
  cancel: "Cancel",
  saveChanges: "Save changes",
  tryAgain: "Try again",
  pageNotFound: "Page not found",
};

/** Rows per page in the directory table. */
export const PAGE_SIZES = [10, 25, 50];

/** Directory: /people */
export const DIRECTORY_TEXT = {
  title: "People",
  addButton: "Add employee",
  downloadCsv: "Download CSV",
  csvOffReason: "No one matches, so there's nothing to download",
  searchLabel: "Search by name or email",
  departmentLabel: "Department",
  allDepartments: "All departments",
  statusLabel: "Status",
  /** The status filter's first choice: Onboarding and Active people, no status in the address. */
  statusCurrent: "Current",
  clearSearchAndFilters: "Clear search and filters",
  clearFilters: "Clear filters",
  filtersButton: "Filters",
  filtersDone: "Show results",
  filtersSheet: "Filter people",
  /** Names the department chips for a screen reader. */
  departmentsLabel: "Department",
  allPeople: "Everyone",
  pagesLabel: "Pages of people",
  
  caption: "People",
  columns: {
    name: "Name",
    jobTitle: "Job title",
    department: "Department",
    manager: "Manager",
    joined: "Joined",
    status: "Status",
    // In the CSV only, for Exited people (006 Story 11 check 36); the screen shows one "Left on" line.
    leftOn: "Left on",
    why: "Why",
  },
  /** The message when a search finds nobody: it repeats what was typed. */
  noMatch: (searched: string) => `No one matches \u201c${searched}\u201d`,
  noMatchFilters: "No one matches these filters",
  empty: "No people yet. Add the first employee.",
  loadError: "We can't load the directory.",
};

/** Profile: /people/[id] */
export const PROFILE_TEXT = {
  editButton: "Edit details",
  exitButton: "Record exit",
  editContactButton: "Edit my contact details",
  // A person's tabs (006 Story 12 check 41): the History tab is the Activity log about them.
  tabs: { label: "About this person", profile: "Profile", leave: "Leave", history: "History" },
  historyCrumb: "History",
  historyTitle: (fullName: string) => `${fullName}'s history`,
  historyEmpty: "No changes yet",
  jobDetails: "Details",
  workEmail: "Work email",
  role: "Access",
  // An Exited person (006 Story 11 check 36): "Left on" Fri 4 Dec · Resigned, and HR's note.
  leftOn: "Left on",
  exitNote: "Exit note (only HR sees it)",
  manager: "Manager",
  phone: "Phone",
  emergencyContact: "Emergency contact",
  directReports: "Direct reports",
  noReports: "None",
  reportingLine: "Reporting line",
  noReportsLine: "Nobody reports to them.",
};

export const NOTICES = ["added", "saved", "exited", "contact_saved", "contact_task_done", "contact_all_done", "contact_unchanged"] as const;

export type Notice = (typeof NOTICES)[number];

/** The notice at the top of a profile. `first` is the person's first name. */
export function noticeText(notice: Notice, first: string): string {
  const texts: Record<Notice, string> = {
    added: "Employee added.",
    saved: "Changes saved.",
    exited: `${first} has exited.`,
    contact_saved: "Contact details saved.",
    // The save also did the new hire's own contact-details task (006 Story 10 check 15).
    contact_task_done: "Contact details saved. That onboarding task is done too.",
    contact_all_done: "Contact details saved. All your onboarding tasks are done, so your status is now Active.",
    // A save with nothing changed still says what happened (006 Story 2 check 1; QA T081).
    contact_unchanged: "Nothing changed, so there was nothing to save.",
  };
  return texts[notice];
}

/** The fields shared by the add, edit and contact forms. */
export const FIELD_TEXT = {
  /** The form's short groups (check 39). */
  groupPerson: "Person",
  groupRole: "Role and team",
  groupStart: "Start",
  groupContact: "Contact",
  fullName: "Full name",
  workEmail: "Work email",
  jobTitle: "Job title",
  department: "Department",
  chooseDepartment: VOCAB.choose("a department"),
  manager: "Manager",
  chooseManager: VOCAB.choose("a manager"),
  noManagerOption: "No manager",
  managerOption: (fullName: string, jobTitle: string) => `${fullName}, ${jobTitle}`,
  promotionNote: (fullName: string) => `${fullName} will also become a Manager.`,
  role: "Role",
  chooseRole: VOCAB.choose("a role"),
  /** In the order the Role list shows them. */
  roleOptions: [
    { value: "employee", label: ROLE_LABELS.employee },
    { value: "manager", label: ROLE_LABELS.manager },
    { value: "hr_admin", label: ROLE_LABELS.hr_admin },
  ],
  joinDate: "Join date",
  phone: "Phone (optional)",
  emergencyContact: "Emergency contact (optional)",
  emergencyContactHelp: "Name and phone number",
  /** The optional fields' names in the line of problems under the buttons. */
  phoneName: "Phone",
  emergencyContactName: "Emergency contact",
};

/** Add employee: /people/new */
export const ADD_TEXT = {
  title: "Add employee",
  
  submit: "Add employee",
  // A join date more than 30 days ago (006 Story 10 check 8; OB-1 red line of 5 Dec 2026).
  startAs: {
    label: "New hire, or already working here?",
    help: "Join date is over 30 days ago",
    newHire: "New hire",
    newHireHelp: "Gets a checklist",
    working: "Already working here",
    workingHelp: "No checklist",
  },
};

/** Edit employee: /people/[id]/edit */
export const EDIT_TEXT = {
  title: (fullName: string) => `Edit ${fullName}`,
};

/**
 * "Software Engineer · Engineering", or the title alone when it already names the department
 * ("Head of People", not "Head of People · People") (006 Story 12 check 32).
 */
export function titleWithDepartment(jobTitle: string, departmentName: string): string {
  const words = jobTitle.toLowerCase().split(/[^a-z0-9]+/);
  return words.includes(departmentName.toLowerCase()) ? jobTitle : `${jobTitle} · ${departmentName}`;
}

/** "Aarav Bose, Isha Rao and Kabir Das". */
function listNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Confirm exit: /people/[id]/exit */
export const EXIT_TEXT = {
  title: (fullName: string) => `Record exit for ${fullName}`,
  /** Beside the Exit button. What stays is said once, in the "What happens" card above (check 39). */
  explanation: (first: string) => `You can't undo ${first}'s exit.`,
  // What the app does today, from people-decisions.ts (decideExit), leave.ts (the approval list leaves
  // out Exited people), leave-decisions.ts (requester_exited) and onboarding.ts (hire_exited).
  happensHeading: () => `What happens`,
  happens: (first: string) => [
    `${first} becomes Exited, with the last working day you choose as the exit date.`,
    `${first} can no longer sign in.`,
    `Waiting leave requests leave the approval lists.`,
    `Approved leave stays on the record.`,
    `The exit goes in the Activity log.`,
  ],
  submit: "Exit employee",
  // The confirm before the exit is saved (006 Story 12 check 24).
  confirmTitle: (fullName: string, day: string) => `Exit ${fullName} on ${day}?`,
  confirmWhat: (first: string) =>
    `${first} becomes Exited and can no longer sign in. Waiting leave requests leave the approval lists; approved leave stays on the record. You can't undo an exit.`,
  confirmAction: (first: string) => `Exit ${first}`,
  // Why and when (006 Story 11 check 36; ER-1 red line of 5 Dec 2026).
  reasonLabel: "Why are they leaving?",
  lastDayLabel: "Last working day",
  lastDayHelp: "Today or an earlier day",
  noteLabel: "Note (optional; only HR sees it)",
  noteName: "Note",
  // Direct reports move first (006 Story 10 check 7; ER-4 red line of 5 Dec 2026).
  reportsIntro: (first: string, count: number) =>
    `${count === 1 ? "1 person reports" : `${count} people report`} to ${first}. Move them first.`,
  reportsHeading: (first: string) => `Who reports to ${first}`,
  reportsColumns: { name: "Name", jobTitle: "Job title" },
  moveLabel: "New manager",
  moveHelp: "Everyone listed moves to this person",
  moveSubmit: (count: number) => (count === 1 ? "Move 1 person" : `Move all ${count} people`),
  moved: (first: string) => `${first}'s team has a new manager. You can now exit ${first}.`,
  // Move all asks first, and its notice offers Undo (006 Story 12 check 23).
  moveConfirmTitle: (count: number, manager: string) => `Move ${count === 1 ? "1 person" : `${count} people`} to ${manager}?`,
  moveConfirmWhat: (names: string[], manager: string) =>
    `${listNames(names)} will report to ${firstName(manager)}. You can undo this straight after.`,
  moveConfirmAction: (count: number) => (count === 1 ? "Move 1 person" : `Move ${count} people`),
  movedTo: (count: number, manager: string, first: string) =>
    `${count === 1 ? "1 person now reports" : `${count} people now report`} to ${manager}. You can now exit ${first}.`,
  undo: "Undo",
  moveUndone: (undone: number, kept: number, first: string) => {
    const back = undone === 1 ? "1 person reports" : `${undone} people report`;
    const stay = kept === 1 ? "1 person stays where they are" : `${kept} people stay where they are`;
    if (kept === 0) return `Moved back. ${back} to ${first} again.`;
    if (undone === 0) return `No one moved back: their records changed since the move.`;
    return `${back} to ${first} again. ${stay}: their records changed since the move.`;
  },
};

/** The contact form when the new hire's own task is to add these (006 Story 12 check 31). */
export const CONTACT_TASK_TEXT = {
  intro: "Add both to finish your task \u201cAdd your phone number and emergency contact\u201d.",
  phoneNeeded: "Add your phone number to finish your task",
  emergencyNeeded: "Add an emergency contact to finish your task",
};

/** My profile: /my-profile (006 Story 10 check 17; ER-3). The menu's My profile link opens it. */
export const MY_PROFILE_TEXT = {
  detailsHeading: "Details",
  title: "My profile",
  notFound: "We can't find that person.",
  name: "Name",
  editContact: "Edit contact details",
  save: "Save contact details",
};

function hasReports({ first = "", count = 0 }: MessageNames): string {
  const reports = count === 1 ? "1 person reports to" : `${count} people report to`;
  return `${reports} ${firstName(first)}. Give them a new manager first.`;
}

// `names` is one message's entry, and every name in it is a full name (contracts/changes.md §3):
// `manager_loop`: `first` is the chosen manager, `last` the employee. `role_has_reports`,
// `exit_has_reports`: `first` is the person, `count` how many report to them. `already_exited`,
// `exited_read_only`: `first` is the person.
const MESSAGES: Record<MessageKey, (names: MessageNames) => string> = {
  name_required: () => "Enter a full name",
  name_too_long: () => "Full name must be 120 characters or fewer",
  email_required: () => "Enter a work email",
  email_invalid: () => "Enter a work email in the right format, like name@company.com",
  email_taken: () => "Someone already has this work email",
  job_title_required: () => "Enter a job title",
  job_title_too_long: () => "Job title must be 120 characters or fewer",
  department_required: () => "Choose a department",
  manager_required: () => 'Choose a manager, or "No manager"',
  manager_self: () => "A person can't be their own manager",
  manager_loop: ({ first = "", last = "" }) =>
    `This would create a reporting loop: ${first} already reports up to ${last}`,
  manager_not_allowed: () => "Choose someone who has not exited",
  role_required: () => "Choose a role",
  role_has_reports: hasReports,
  join_date_required: () => "Enter a join date",
  join_date_invalid: () => "Enter a real date",
  phone_too_long: () => "Phone must be 30 characters or fewer",
  emergency_contact_too_long: () => "Emergency contact must be 200 characters or fewer",
  exit_has_reports: hasReports,
  already_exited: ({ first = "" }) => `${firstName(first)} has already exited.`,
  exited_read_only: ({ first = "" }) => `${first} has exited. Their record can't be changed.`,
  not_found: () => "We can't find this person.",
  no_access: () => "You don't have access to this",
  // Move all reports before an exit (006 Story 10 check 7): `first` is the person leaving, or for
  // `move_to_report` the person chosen, with `last` the person leaving.
  move_manager_required: () => "Choose the new manager",
  move_same_manager: ({ first = "" }) => `Choose someone other than ${firstName(first)}`,
  move_to_report: ({ first = "", last = "" }) =>
    `${first} reports to ${firstName(last)} now. Choose someone outside ${firstName(last)}'s team, or give ${firstName(first)} a new manager first.`,
  move_no_reports: ({ first = "" }) => `Nobody reports to ${firstName(first)} now.`,
  move_back_changed: ({ first = "" }) => `${firstName(first)} has a different manager now, so stays there.`,
  start_as_required: () => "Choose new hire or already working here",
  // The exit form (006 Story 11 check 36).
  exit_reason_required: () => "Choose why they are leaving",
  exit_note_required: () => "Add a note to say why",
  exit_note_too_long: () => "Note must be 500 characters or fewer",
  last_day_invalid: () => "Enter a real date",
  last_day_future: () => "Choose today or an earlier day",
  last_day_before_join: () => "Choose a day on or after their join date",
};

export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

export function messageText(key: MessageKey, names: MessageNames = {}): string {
  return MESSAGES[key](names);
}

// My team (006 Story 8): a manager's direct reports and who is working today.
export const MY_TEAM_TEXT = {
  caption: "Team today",
  columns: { name: "Name", jobTitle: "Job title", today: "Status", nextLeave: "Next leave" },
  offNow: "Off now",
  /** A report whose join date is still ahead: "Starts Mon 14 Dec". */
  starts: (date: string) => `Starts ${date}`,
  /** Marks a next leave that still waits for a decision (Story 11 check 4). */
  waiting: "waiting",
  halfDay: "half day",
  sectionTitle: "Team",
  /** No approved leave ahead (006 Story 10 check 1). */
  noNextLeave: "None planned",
  empty: "No one reports to you yet",
};

/** The People view switch and the org chart (006 Story 11 check 39). */
export const ORG_TEXT = {
  switchLabel: "People view",
  list: "List",
  orgChart: "Org chart",
  help: "Everyone who has not left, under their manager.",
  treeLabel: "Organisation chart",
  inTeam: (count: number) => `${count} in team`,
  empty: "No one to show yet.",
};
