// Screen text for the People screens, word for word from specs/002-people/contracts/routes.md.

import type { MessageKey } from "@/lib/domain/employee-input";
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

/** The directory's count line: `shown` rows in the table, `total` people who match (B12). */
export function directoryCount(shown: number, total: number): string {
  if (total <= shown) return peopleCount(shown);
  return `Showing the first ${shown} of ${total} people. Add more to your search to narrow it down.`;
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

/** Directory: /people */
export const DIRECTORY_TEXT = {
  title: "People",
  addButton: "Add employee",
  downloadCsv: "Download CSV",
  searchLabel: "Search by name or work email",
  departmentLabel: "Department",
  allDepartments: "All departments",
  statusLabel: "Status",
  defaultStatus: "Onboarding and Active",
  searchButton: "Search",
  clearSearch: "Clear search",
  browseHeading: "Browse by department",
  caption: "People",
  columns: {
    name: "Name",
    jobTitle: "Job title",
    department: "Department",
    manager: "Manager",
    status: "Status",
  },
  noResults: "No people match your search",
  empty: "There are no people yet.",
  loadError: "We can't load the directory.",
};

/** Profile: /people/[id] */
export const PROFILE_TEXT = {
  editButton: "Edit",
  exitButton: "Exit employee",
  editContactButton: "Edit my contact details",
  // The Activity log about this person (006 Story 10 check 11; DA-2).
  historyButton: "See history",
  jobDetails: "Job details",
  workEmail: "Work email",
  department: "Department",
  role: "Role",
  status: "Status",
  joinDate: "Join date",
  exitDate: "Exit date",
  manager: "Manager",
  contactDetails: "Contact details",
  phone: "Phone",
  emergencyContact: "Emergency contact",
  directReports: "Direct reports",
  noReports: (first: string) => `Nobody reports to ${first}.`,
  loadError: "We can't load this profile.",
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
    contact_task_done: "Contact details saved. Your onboarding task for them is done.",
    contact_all_done: "Contact details saved. All your onboarding tasks are done, so your status is now Active.",
    // A save with nothing changed still says what happened (006 Story 2 check 1; QA T081).
    contact_unchanged: "Nothing changed, so there was nothing to save.",
  };
  return texts[notice];
}

/** The fields shared by the add, edit and contact forms. */
export const FIELD_TEXT = {
  fullName: "Full name",
  workEmail: "Work email",
  jobTitle: "Job title",
  department: "Department",
  chooseDepartment: "Choose a department",
  manager: "Manager",
  chooseManager: "Choose a manager",
  noManagerOption: "No manager",
  managerOption: (fullName: string, jobTitle: string) => `${fullName}, ${jobTitle}`,
  managerHelp: "Anyone who works here. If you choose an Employee, they become a Manager when you save.",
  promotionNote: (fullName: string) => `${fullName} will also become a Manager.`,
  role: "Role",
  chooseRole: "Choose a role",
  /** In the order the Role list shows them. */
  roleOptions: [
    { value: "employee", label: ROLE_LABELS.employee },
    { value: "manager", label: ROLE_LABELS.manager },
    { value: "hr_admin", label: ROLE_LABELS.hr_admin },
  ],
  joinDate: "Join date",
  phone: "Phone (optional)",
  emergencyContact: "Emergency contact (optional)",
  emergencyContactHelp: "The name and phone number of someone to call in an emergency.",
};

export const FORM_TEXT = {
  checkFields: "Check the fields below and try again.",
};

/** Add employee: /people/new */
export const ADD_TEXT = {
  title: "Add employee",
  intro: "New hires start as Onboarding, with a checklist of first tasks.",
  submit: "Add employee",
  // A join date more than 30 days ago (006 Story 10 check 8; OB-1 red line of 5 Dec 2026).
  startAs: {
    label: "New hire, or already working here?",
    help: "The join date is more than 30 days ago.",
    newHire: "New hire",
    newHireHelp: "Starts as Onboarding, with a checklist of first tasks.",
    working: "Already working here",
    workingHelp: "Added as Active, with no checklist.",
  },
};

/** Edit employee: /people/[id]/edit */
export const EDIT_TEXT = {
  title: (fullName: string) => `Edit ${fullName}`,
};

/** Confirm exit: /people/[id]/exit */
export const EXIT_TEXT = {
  title: (fullName: string) => `Exit ${fullName}?`,
  explanation: (first: string) =>
    `${first} will no longer be able to sign in. Their record stays, and you can find it with the Exited filter. You can't undo this.`,
  // What the app does today, from people-decisions.ts (decideExit), leave.ts (the approval list leaves
  // out Exited people), leave-decisions.ts (requester_exited) and onboarding.ts (hire_exited).
  happensHeading: (first: string) => `What happens when you exit ${first}`,
  happens: (first: string) => [
    `${first}'s status changes to Exited, and today is saved as their exit date.`,
    `${first} is taken off the sign-in list.`,
    `${first}'s requests that are waiting stop showing on approval lists, and nobody can approve them.`,
    `Leave already approved stays on ${first}'s record.`,
    `Open onboarding tasks stay as they are. Nobody can change them after the exit.`,
    `Nothing is deleted. The exit goes in the Activity log.`,
  ],
  submit: "Exit employee",
  // Direct reports move first (006 Story 10 check 7; ER-4 red line of 5 Dec 2026).
  reportsIntro: (first: string, count: number) =>
    `${count === 1 ? "1 person reports" : `${count} people report`} to ${first}. Move them to a new manager first. Then you can exit ${first}.`,
  reportsHeading: (first: string) => `Who reports to ${first}`,
  reportsColumns: { name: "Name", jobTitle: "Job title" },
  moveLabel: "New manager",
  moveHelp: "Everyone in the list moves to this person. Each move goes in the Activity log.",
  moveSubmit: (count: number) => (count === 1 ? "Move 1 person" : `Move all ${count} people`),
  moved: (first: string) => `${first}'s team has a new manager. You can now exit ${first}.`,
};

/** Edit my contact details: /people/[id]/contact */
export const CONTACT_TEXT = {
  title: "Edit my contact details",
  back: "Back to my profile",
};

/** My profile: /my-profile (006 Story 10 check 17; ER-3). The menu's My profile link opens it. */
export const MY_PROFILE_TEXT = {
  title: "My profile",
  name: "Name",
  jobTitle: "Job title",
  contactHeading: "Your contact details",
  save: "Save",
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
  manager_required: () => 'Choose a manager, or choose "No manager"',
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
  start_as_required: () => "Choose new hire or already working here",
};

export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

export function messageText(key: MessageKey, names: MessageNames = {}): string {
  return MESSAGES[key](names);
}

/** "N people report to you" for My team. */
export function teamCount(n: number): string {
  return n === 1 ? "1 person reports to you" : `${n} people report to you`;
}

// My team (006 Story 8): a manager's direct reports and who is working today.
export const MY_TEAM_TEXT = {
  help: "The people who report to you, who is on leave today, and when each is next off.",
  caption: "Your team today",
  columns: { name: "Name", jobTitle: "Job title", today: "Today", nextLeave: "Next leave" },
  /** No approved leave ahead (006 Story 10 check 1). */
  noNextLeave: "None planned",
  empty: "No one reports to you now",
  emptyWhy: "When HR makes you someone's manager, they show up here.",
};
