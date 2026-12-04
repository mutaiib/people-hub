// Screen text for Activity log, word for word from specs/004-onboarding/contracts/routes.md,
// "Activity log". "Try again" is COMMON_TEXT in components/people/text.ts. Words phases 2 and 3
// already hold are imported from them.

import { APPROVALS_TEXT, LABELS } from "@/components/leave/text";
import { COMMON_TEXT, formatDate, peopleCount } from "@/components/people/text";
import { todayInZone } from "@/lib/domain/dates";

const KIND_LABELS: Record<string, string> = {
  "employee.create": "Added an employee",
  "employee.edit": "Edited an employee",
  "employee.exit": "Exited an employee",
  "employee.edit_own_contact": "Changed own contact details",
  "leave.apply": "Applied for leave",
  "leave.approve": "Approved leave",
  "leave.reject": "Rejected leave",
  "leave.cancel": "Cancelled leave",
  "leave_type.create": "Added a leave type",
  "leave_type.edit": "Edited a leave type",
  "leave_allocation.set": "Set days for everyone",
  "holiday.create": "Added a holiday",
  "holiday.edit": "Changed a holiday",
  "holiday.delete": "Removed a holiday",
  "onboarding.complete_task": "Completed an onboarding task",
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
  role: "Role",
  status: "Status",
  employee_status: "Status",
  join_date: "Join date",
  exit_date: "Exit date",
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
};

/** "4 December 2026, 14:05": the moment in `timeZone`, on a 24-hour clock. */
export function formatDateTime(iso: string, timeZone: string): string {
  const moment = new Date(iso);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(moment);
  // The date and the time are joined here: Intl puts "at" or "," between them by version.
  return `${formatDate(todayInZone(timeZone, moment))}, ${time}`;
}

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
  intro: "Every change made in PeopleHub, newest first.",
  filterLegend: "Filter the log",
  actor: "Who did it",
  anyone: "Anyone",
  kind: "Kind of change",
  anyChange: "Any change",
  from: "From",
  to: "To",
  apply: "Apply filters",
  clear: "Clear filters",
  caption: "Activity",
  columns: { when: "When", who: "Who", what: "What", about: "About", changes: "Changes" },
  changedTo: "changed to",
  newer: "Newer",
  older: "Older",
  page: (n: number) => `Page ${n}`,
  empty: "No activity yet. Changes will show here as people make them.",
  noMatch: "No activity matches these filters",
  loadError: "We can't load the activity log.",
};
