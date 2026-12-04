// Screen text for the Leave screens, word for word from specs/003-leave/contracts/routes.md.
// "Page not found" and "Try again" are COMMON_TEXT in components/people/text.ts. "Something went
// wrong" is written by app/(app)/error.tsx, which the leave form pages render.

import { COMMON_TEXT, firstName, formatDate } from "@/components/people/text";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";
import type { LeaveRequestStatus } from "@/lib/types";

export { firstName, formatDate };

export const REQUEST_STATUS_LABELS: Record<LeaveRequestStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

/** The date with its weekday: "Tuesday, 26 January 2027". `isoDate` is a real YYYY-MM-DD date. */
export function formatDateWithWeekday(isoDate: string): string {
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
  return `${weekday}, ${formatDate(isoDate)}`;
}

export function formatRequestDates(start: string, end: string, halfDay: boolean): string {
  if (halfDay) return `${formatDate(start)} (half day)`;
  if (start === end) return formatDate(start);
  return `${formatDate(start)} to ${formatDate(end)}`;
}

/** A number of days without the word: "18", "0.5". */
export function formatNumber(n: number): string {
  return String(n);
}

export function formatDays(n: number): string {
  return n === 1 ? "1 day" : `${formatNumber(n)} days`;
}

/** The working-day count under the dates of the apply form. */
export function workingDaysLine(n: number): string {
  if (n === 0) return "These dates have no working days. Choose other dates.";
  if (n === 1) return "This request uses 1 working day";
  return `This request uses ${formatNumber(n)} working days`;
}

export function waitingCount(n: number): string {
  return n === 1 ? "1 request is waiting for you" : `${n} requests are waiting for you`;
}

export const LABELS = {
  noLimit: "No limit",
  noReason: "No reason given",
  noManager: COMMON_TEXT.noManager,
  paid: "Paid",
  unpaid: "Unpaid",
  active: "Active",
  off: "Off",
  actions: "Actions",
};

/** Browser tab titles (the root layout adds " · PeopleHub"). */
export const TAB_TITLES = {
  myLeave: "My leave",
  approvals: "Approvals",
  leaveSettings: "Leave settings",
  apply: "Apply for leave",
  cancel: "Cancel this request?",
  reject: (first: string) => `Reject ${first}'s request?`,
  personLeave: (fullName: string) => `${fullName}'s leave`,
  addType: "Add leave type",
  editType: (name: string) => `Edit ${name}`,
  allocations: "Set days for everyone",
  addHoliday: "Add holiday",
  editHoliday: (name: string) => `Edit ${name}`,
  removeHoliday: (name: string) => `Remove ${name}?`,
};

/** Balances, the year switch and the cards: My leave and a person's leave. */
export const BALANCE_TEXT = {
  heading: (year: number) => `Balances for ${year}`,
  allocated: "Allocated",
  used: "Used",
  pending: "Pending",
  available: "Available",
  noTypes: "There are no leave types yet.",
};

export const REQUEST_TABLE_TEXT = {
  columns: {
    leaveType: "Leave type",
    dates: "Dates",
    days: "Days",
    reason: "Reason",
    status: "Status",
    decision: "Decision",
  },
  approvedBy: (fullName: string) => `Approved by ${fullName}`,
  rejectedBy: (fullName: string, comment: string) => `Rejected by ${fullName}: ${comment}`,
  cancelLink: "Cancel request",
};

/** /my-leave */
export const MY_LEAVE_TEXT = {
  title: "My leave",
  applyButton: "Apply for leave",
  requestsHeading: "My requests",
  caption: "My requests",
  noRequests: "You have no leave requests yet.",
  loadError: "We can't load your leave.",
};

export const MY_LEAVE_NOTICES = {
  applied: "Request sent.",
  cancelled: "Request cancelled.",
};

/** /my-leave/apply */
export const APPLY_TEXT = {
  back: "Back to My leave",
  title: "Apply for leave",
  leaveType: "Leave type",
  chooseType: "Choose a leave type",
  typeOption: (name: string, available: number | null) =>
    available === null ? `${name} (no limit)` : `${name} (${formatDays(available)} available)`,
  startDate: "Start date",
  endDate: "End date",
  endDateHelp: "For one day, use the same date as the start date.",
  halfDay: "Half day",
  halfDayHelp: "Tick this for half of one day. The start and end date must be the same.",
  reason: "Reason (optional)",
  countHelp: "Weekends and company holidays are not counted.",
  submit: "Send request",
  cancel: COMMON_TEXT.cancel,
  noTypes: "There are no leave types to choose from. Ask HR.",
};

/** /my-leave/requests/[id]/cancel */
export const CANCEL_TEXT = {
  back: "Back to My leave",
  title: "Cancel this request?",
  summary: (typeName: string, dates: string, days: number) => `${typeName}, ${dates}, ${formatDays(days)}`,
  text: "The days go back to your balance. You can't undo this, but you can apply again.",
  submit: "Cancel request",
  keep: "Keep request",
};

/** /approvals */
export const APPROVALS_TEXT = {
  title: "Approvals",
  columns: {
    employee: "Employee",
    manager: "Manager",
    leaveType: "Leave type",
    dates: "Dates",
    days: "Days",
    available: "Available",
    reason: "Reason",
  },
  approve: "Approve",
  reject: "Reject",
  approveLabel: (fullName: string) => `Approve ${fullName}'s request`,
  rejectLabel: (fullName: string) => `Reject ${fullName}'s request`,
  caption: "Requests waiting for you",
  empty: "No requests are waiting for you.",
  loadError: "We can't load the requests.",
};

export const APPROVALS_NOTICES = {
  approved: "Request approved.",
  rejected: "Request rejected.",
};

/** /approvals/[id]/reject */
export const REJECT_TEXT = {
  back: "Back to Approvals",
  title: (first: string) => `Reject ${first}'s request?`,
  summary: (typeName: string, dates: string, days: number) => `${typeName}, ${dates}, ${formatDays(days)}`,
  reason: (reason: string | null) => `Reason: ${reason ?? LABELS.noReason}`,
  comment: (first: string) => `Comment for ${first}`,
  commentHelp: (first: string) => `Say why. ${first} will see this.`,
  submit: "Reject request",
  cancel: COMMON_TEXT.cancel,
};

/** /people/[id]/leave */
export const PERSON_LEAVE_TEXT = {
  back: COMMON_TEXT.backToProfile,
  title: (fullName: string) => `${fullName}'s leave`,
  requestsHeading: "Requests",
  caption: "Requests",
  noRequests: (first: string) => `${first} has no leave requests yet.`,
  loadError: "We can't load this person's leave.",
};

/** The one addition to /people/[id]. */
export const PROFILE_LINK_TEXT = {
  viewLeave: "View leave",
};

/** /leave-settings */
export const SETTINGS_TEXT = {
  title: "Leave settings",
  typesHeading: "Leave types",
  addTypeButton: "Add leave type",
  setDaysButton: "Set days for everyone",
  typeColumns: { name: "Name", daysPerYear: "Days per year", paid: "Paid", status: "Status" },
  edit: "Edit",
  editLabel: (name: string) => `Edit ${name}`,
  typesCaption: "Leave types",
  noTypes: "There are no leave types yet.",
  typesNote: "Days per year is what a person gets when they have no days set for that year, for example a new joiner.",
  holidaysHeading: (year: number) => `Holidays in ${year}`,
  addHolidayButton: "Add holiday",
  holidayColumns: { date: "Date", name: "Name" },
  remove: "Remove",
  removeLabel: (name: string) => `Remove ${name}`,
  holidaysCaption: (year: number) => `Holidays in ${year}`,
  noHolidays: (year: number) => `There are no holidays in ${year} yet.`,
  loadError: "We can't load the leave settings.",
};

export const SETTINGS_NOTICES = {
  type_added: "Leave type added.",
  type_saved: "Changes saved.",
  days_set: "Days set for everyone.",
  holiday_added: "Holiday added.",
  holiday_saved: "Changes saved.",
  holiday_removed: "Holiday removed.",
};

/** /leave-settings/types/new and /leave-settings/types/[id]/edit */
export const TYPE_FORM_TEXT = {
  back: "Back to Leave settings",
  addTitle: "Add leave type",
  editTitle: (name: string) => `Edit ${name}`,
  name: "Name",
  daysPerYear: "Days per year (optional)",
  daysPerYearHelp: "Leave this empty for no limit. Half days are allowed, like 7.5.",
  paidLegend: "Paid or unpaid",
  paid: LABELS.paid,
  unpaid: LABELS.unpaid,
  active: "Active",
  activeHelp: "People can choose only active leave types. Switching a type off changes no request already made.",
  editNote: 'Changing days per year changes the balance of everyone who has no days set for the year. To change everyone, use "Set days for everyone".',
  addSubmit: "Add leave type",
  editSubmit: COMMON_TEXT.saveChanges,
  cancel: COMMON_TEXT.cancel,
};

/** /leave-settings/allocations */
export const ALLOCATION_TEXT = {
  back: "Back to Leave settings",
  title: "Set days for everyone",
  intro: "This gives every current employee the same number of days of one leave type for one year. It replaces what they have now. It changes no request.",
  leaveType: "Leave type",
  chooseType: "Choose a leave type",
  year: "Year",
  days: "Days",
  daysHelp: "Half days are allowed, like 7.5.",
  note: "People added later get the leave type's days per year. Change that too if it should match.",
  submit: "Set days",
  cancel: COMMON_TEXT.cancel,
};

/** /leave-settings/holidays/new and /leave-settings/holidays/[id]/edit */
export const HOLIDAY_FORM_TEXT = {
  back: "Back to Leave settings",
  addTitle: "Add holiday",
  editTitle: (name: string) => `Edit ${name}`,
  date: "Date",
  name: "Name",
  editNote: "Leave requests across this date are counted again with the new list.",
  addSubmit: "Add holiday",
  editSubmit: COMMON_TEXT.saveChanges,
  cancel: COMMON_TEXT.cancel,
};

/** /leave-settings/holidays/[id]/remove */
export const REMOVE_HOLIDAY_TEXT = {
  back: "Back to Leave settings",
  title: (name: string) => `Remove ${name}?`,
  text: (isoDate: string) =>
    `${formatDateWithWeekday(isoDate)} will count as a working day again. Leave requests across it will use one more day.`,
  submit: "Remove holiday",
  cancel: COMMON_TEXT.cancel,
};

/** What a message needs besides its key (contracts/changes.md, `details`). */
export type MessageDetails = {
  available?: number;
  needed?: number;
  typeName?: string;
  year?: number;
  firstName?: string;
  start?: string;
  end?: string;
  thisYear?: number;
  nextYear?: number;
};

const MESSAGES: Record<LeaveMessageKey, (d: MessageDetails) => string> = {
  leave_type_required: () => "Choose a leave type",
  leave_type_not_available: () => "This leave type is no longer available. Choose another.",
  start_date_required: () => "Enter a start date",
  start_date_invalid: () => "Enter a real date",
  end_date_required: () => "Enter an end date",
  end_date_invalid: () => "Enter a real date",
  end_before_start: () => "The end date can't be before the start date.",
  crosses_year: () => "Leave can't cross into a new year. Make one request for each year.",
  year_not_allowed: (d) => `Choose dates in ${d.thisYear} or ${d.nextYear}.`,
  half_day_two_dates: () => "A half day must start and end on the same day.",
  reason_too_long: () => "Reason must be 500 characters or fewer",
  overlap: (d) =>
    `You already have leave on ${formatRequestDates(d.start ?? "", d.end ?? "", false)}. Choose other dates.`,
  no_working_days: () => "These dates have no working days. Choose other dates.",
  over_balance: (d) =>
    `You have ${formatNumber(d.available ?? 0)} ${d.typeName} ${d.available === 1 ? "day" : "days"} available. This request needs ${formatNumber(d.needed ?? 0)}.`,
  comment_required: () => "Enter a comment to say why you are rejecting this request.",
  comment_too_long: () => "Comment must be 500 characters or fewer",
  not_pending: () => "This request is no longer pending.",
  requester_exited: (d) => `${d.firstName} has exited. This request can't be decided.`,
  approve_over_balance: (d) =>
    `${d.firstName} has ${formatDays(d.available ?? 0)} of ${d.typeName} left for ${d.year}. This request needs ${formatDays(d.needed ?? 0)}.`,
  leave_started: () => "You can't cancel leave that has already started.",
  not_cancellable: () => "This request can't be cancelled.",
  not_found: () => "We can't find this request.",
  no_access: () => "You don't have access to this",
  type_name_required: () => "Enter a name",
  type_name_too_long: () => "Name must be 60 characters or fewer",
  type_name_taken: () => "There is already a leave type with this name.",
  days_invalid: () => "Enter a number from 0 to 366, like 18 or 7.5, or leave it empty",
  paid_required: () => "Choose paid or unpaid",
  type_not_found: () => "We can't find this leave type.",
  alloc_type_required: () => "Choose a leave type",
  alloc_year_invalid: () => "Choose a year",
  alloc_days_required: () => "Enter a number of days",
  alloc_days_invalid: () => "Enter a number from 0 to 366, like 18 or 7.5",
  holiday_date_required: () => "Enter a date",
  holiday_date_invalid: () => "Enter a real date",
  holiday_year_not_allowed: (d) => `Choose a date in ${d.thisYear} or ${d.nextYear}.`,
  holiday_date_taken: () => "There is already a holiday on this date.",
  holiday_name_required: () => "Enter a name",
  holiday_name_too_long: () => "Name must be 80 characters or fewer",
  holiday_not_found: () => "We can't find this holiday.",
};

export function messageText(key: LeaveMessageKey, details: MessageDetails = {}): string {
  return MESSAGES[key](details);
}

/** Every message key, for the completeness test. */
export const MESSAGE_KEYS = Object.keys(MESSAGES) as LeaveMessageKey[];
