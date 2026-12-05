// Screen text for Activity log, word for word from specs/004-onboarding/contracts/routes.md,
// "Activity log". "Try again" is COMMON_TEXT in components/people/text.ts. Words phases 2 and 3
// already hold are imported from them.

import { APPROVALS_TEXT, LABELS } from "@/components/leave/text";
import { VOCAB } from "@/components/ui/text";
import { COMMON_TEXT, peopleCount } from "@/components/people/text";

const KIND_LABELS: Record<string, string> = {
  "employee.create": "Added an employee",
  "employee.edit": "Edited an employee",
  "employee.exit": "Exited an employee",
  "employee.edit_own_contact": "Changed own contact details",
  "leave.apply": "Applied for leave",
  "leave.approve": "Approved leave",
  "leave.reject": "Rejected leave",
  "leave.cancel": "Cancelled leave",
  "leave.undo_approve": "Undid an approval",
  "leave.end_early": "Ended leave early",
  "leave.record": "Recorded leave for someone",
  "leave_type.create": "Added a leave type",
  "leave_type.edit": "Edited a leave type",
  "leave_allocation.set": "Set days for everyone",
  "holiday.create": "Added a holiday",
  "holiday.edit": "Changed a holiday",
  "holiday.delete": "Removed a holiday",
  "onboarding.complete_task": "Completed an onboarding task",
  "onboarding.undo_task": "Undid an onboarding task",
  "onboarding.reopen_task": "Reopened an onboarding task",
  "onboarding.undo_reopen": "Undid reopening an onboarding task",
  "demo.reset": "Reset the demo data (sign-in page)",
};

export function logKindLabel(action: string): string {
  return Object.hasOwn(KIND_LABELS, action) ? KIND_LABELS[action] : "Other change";
}

const FIELD_LABELS: Record<string, string> = {
  full_name: "Full name",
  work_email: "Work email",
  job_title: "Job title",
  department_id: "Department",
  manager_id: "Manager",
  role: "Access",
  status: "Status",
  employee_status: "Status",
  join_date: "Join date",
  exit_date: "Exit date",
  exit_reason: "Why they left",
  phone: "Phone",
  emergency_contact: "Emergency contact",
  checklist_tasks: "Checklist tasks",
  employee_id: APPROVALS_TEXT.columns.employee,
  leave_type_id: APPROVALS_TEXT.columns.leaveType,
  start_date: "Start date",
  end_date: "End date",
  half_day: "Half day",
  reason: "Reason",
  decided_by: "Decided by",
  decided_at: "Decided at",
  decision_comment: "Comment",
  name: "Name",
  days_per_year: "Days per year",
  is_paid: "Paid or unpaid",
  is_active: "Active or off",
  year: "Year",
  days: APPROVALS_TEXT.columns.days,
  people_changed: "People changed",
  previous: "Before",
  holiday_date: "Date",
  done_by: "Done by",
  done_at: "Done at",
};

/** Keys of a log entry that mean nothing to the reader. */
export const HIDDEN_KEYS: ReadonlySet<string> = new Set([
  "id",
  "code",
  "sort_order",
  "demo_login_order",
  "demo_login_note",
  // Only HR sees an exit note, and the log never records it (006 Story 11 check 36). Hidden all the same.
  "exit_note",
  // The system fills these in when someone decides or completes: the sentence already says who.
  "decided_by",
  "decided_at",
  "done_by",
  "done_at",
]);

/** An unknown key reads as itself: "some_new_key" → "Some new key". */
export function fieldLabel(key: string): string {
  if (Object.hasOwn(FIELD_LABELS, key)) return FIELD_LABELS[key];
  const words = key.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const VALUE_TEXT = {
  noManager: COMMON_TEXT.noManager,
  unknownPerson: "Unknown person",
  unknownDepartment: "Unknown department",
  unknownLeaveType: "Unknown leave type",
  noLimit: LABELS.noLimit,
  empty: "Empty",
  yes: "Yes",
  no: "No",
  paid: LABELS.paid,
  unpaid: LABELS.unpaid,
  active: LABELS.active,
  off: LABELS.off,
};

/** The "About" column, with the texts for a record that can't be found. */
export const ABOUT_TEXT = {
  leaveOf: (fullName: string, dates: string) => `${fullName}'s leave, ${dates}`,
  allocation: (typeName: string, year: string) => `${typeName}, ${year}`,
  task: (title: string, fullName: string) => `${title}, for ${fullName}`,
  noRequest: "A leave request",
  noType: "A leave type",
  noAllocation: "Days for everyone",
  noHoliday: "A holiday",
  noTask: "An onboarding task",
  other: "Another record",
  sampleData: "All sample data",
};

/** The old values of "Set days for everyone": how many people had each. `none` is no row. */
export function previousText(previous: Record<string, unknown>): string {
  return Object.entries(previous)
    .map(([value, count]) => {
      const had = value === "none" ? "no days set" : `${value} days`;
      return `${peopleCount(Number(count))} had ${had}`;
    })
    .join("; ");
}

export const ACTIVITY_TEXT = {
  title: "Activity log",
  help: "Every change made in PeopleHub, newest first.",
  filterLegend: "Filter the log",
  changes: "Changes",
  actorLabel: "Who did it",
  aboutLabel: "About this person",
  anyone: VOCAB.choose("a person"),
  // Who a change is about (006 Story 10 check 11; DA-2).
  anybody: VOCAB.choose("a person"),
  kind: "Kind of change",
  anyChange: VOCAB.choose("a kind"),
  filtersButton: "Filters",
  filtersDone: "Show results",
  filtersSheet: "Filter the log",
  details: "Show details",
  aboutDetail: "About",
  detailsFor: (sentence: string) => `Details: ${sentence}`,
  from: "From",
  to: "To",
  apply: "Apply filters",
  clear: "Clear filters",
  caption: "Activity",
  columns: { when: "When", what: "What happened" },
  changedTo: "changed to",
  pagesLabel: "Activity log pages",
  page: (n: number) => `Page ${n}`,
  empty: "No activity yet.",
  noMatch: "No matching activity",
  loadError: "We can't load the activity log.",
};
