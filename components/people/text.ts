// Screen text for the People screens, word for word from specs/002-people/contracts/routes.md.

import { isCalendarDate } from "@/lib/domain/dates";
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

/**
 * A calendar date written YYYY-MM-DD, shown as "3 December 2026". Text that is not a real date, as
 * a refused join date can be, comes back as it is: it never throws and never shows another date.
 */
export function formatDate(isoDate: string): string {
  if (!isCalendarDate(isoDate)) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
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

export const NOTICES = ["added", "saved", "exited", "contact_saved"] as const;

export type Notice = (typeof NOTICES)[number];

/** The notice at the top of a profile. `first` is the person's first name. */
export function noticeText(notice: Notice, first: string): string {
  const texts: Record<Notice, string> = {
    added: "Employee added.",
    saved: "Changes saved.",
    exited: `${first} has exited.`,
    contact_saved: "Contact details saved.",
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
  managerHelp:
    "Only managers and HR admins are listed. To choose someone else, change their role first.",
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
  intro: "New employees start as Onboarding.",
  submit: "Add employee",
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
  submit: "Exit employee",
};

/** Edit my contact details: /people/[id]/contact */
export const CONTACT_TEXT = {
  title: "Edit my contact details",
  back: "Back to my profile",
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
  manager_not_allowed: () => "Choose someone who is a manager or an HR admin and has not exited",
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
};

export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

export function messageText(key: MessageKey, names: MessageNames = {}): string {
  return MESSAGES[key](names);
}
