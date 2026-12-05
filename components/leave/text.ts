// Screen text for the Leave screens, word for word from specs/003-leave/contracts/routes.md.
// "Page not found" and "Try again" are COMMON_TEXT in components/people/text.ts. "Something went
// wrong" is written by app/(app)/error.tsx, which the leave form pages render.

import { COMMON_TEXT, firstName } from "@/components/people/text";
import { formatDate, formatDateWithWeekday, formatDays, formatNumber, formatRequestDates } from "@/components/ui/format";
import type { LeaveRefusal } from "@/lib/domain/leave-decisions";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";
import type { LeaveRequestStatus } from "@/lib/types";

export { firstName };

export const REQUEST_STATUS_LABELS: Record<LeaveRequestStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

/** The working-day count under the dates of the apply form. */
export function workingDaysLine(n: number): string {
  if (n === 0) return "These dates have no working days. Choose other dates.";
  if (n === 1) return "This request uses 1 working day";
  return `This request uses ${formatNumber(n)} working days`;
}

export function waitingCount(n: number): string {
  return `${n} waiting`;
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
  endEarly: "End this leave early?",
  approve: (first: string) => `Approve ${first}'s request`,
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
  daysLeft: "days left",
  usedLine: (used: number, pending: number) => (pending > 0 ? `${formatNumber(used)} used · ${formatNumber(pending)} pending` : `${formatNumber(used)} used`),
  ofLine: (allocated: number | null, pending: number) =>
    allocated === null
      ? pending > 0 ? `${formatNumber(pending)} pending` : "No yearly limit"
      : pending > 0 ? `of ${formatNumber(allocated)} · ${formatNumber(pending)} pending` : `of ${formatNumber(allocated)}`,
  whyLabel: "How this is worked out",
  allocated: "Allocated",
  used: "Used",
  pending: "Pending",
  available: "Available",
  noTypes: "There are no leave types yet.",
  // How a card's number is worked out (006 Story 9 check 6, LV-1; contracts/balances.md §2).
  givenDefault: "Company days for the year.",
  givenNoLimit: "No yearly limit.",
  givenJoined: (yearlyDays: string, monthsLeft: number, days: string) =>
    `Joined this year: ${yearlyDays} × ${monthsLeft} of 12 months, rounded down to a half day = ${days}.`,
  requestsUsing: (count: number) => (count === 1 ? "1 request uses days" : `${count} requests use days`),
  noRequestsUsing: "No request uses days yet.",
};

export const PENDING_TEXT = {
  send: "Sending…",
  reject: "Rejecting…",
  approve: "Approving…",
  cancel: "Cancelling…",
  record: "Recording…",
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
  approvedBy: (fullName: string, note?: string | null) =>
    note ? `Approved by ${fullName}: ${note}` : `Approved by ${fullName}`,
  /** A waiting request: who decides it (006 Story 10 check 2). No manager: HR decides. */
  waitingFor: (approverName: string | null) => `Waiting for ${approverName ?? "HR"}`,
  rejectedBy: (fullName: string, comment: string) => `Rejected by ${fullName}: ${comment}`,
  cancelLink: "Cancel request",
};

/** /my-leave */
export const MY_LEAVE_TEXT = {
  title: "My leave",
  applyButton: "Apply for leave",
  requestsHeading: "My requests",
  caption: "My requests",
  noRequests: "No requests yet",
  loadError: "We can't load your leave.",
};

export const MY_LEAVE_NOTICES = {
  /** Says who will decide (006 Story 10 check 2). No manager: HR decides. */
  applied: (approverName: string | null) => `Request sent to ${approverName ?? "HR"}.`,
  cancelled: "Request cancelled.",
  /** 006 Story 10 check 13. */
  ended: "Leave ended early. The days from today on are back in the balance.",
};

/** /my-leave/apply */
export const APPLY_TEXT = {
  back: "Back to My leave",
  title: "Apply for leave",
  leaveType: "Leave type",
  chooseType: "Choose a leave type",
  typeOption: (name: string, available: number | null) =>
    available === null ? `${name} (no limit)` : `${name} (${formatDays(available)} available)`,
  typeHelp: (year: number) => `Days left in ${year}`,
  startDate: "Start date",
  endDate: "End date",
  endDateHelp: "One day: same as start. Can run into next year",
  /** Leave across New Year (006 Story 10 check 18; LV-2). */
  splitNote: (parts: { year: number; count: number }[]) =>
    `This will be sent as 2 requests, one for each year: ${parts
      .map(({ year, count }) => `${formatDays(count)} in ${year}`)
      .join(" and ")}.`,
  halfDay: "Half day",
  halfDayHelp: "Start and end on the same day",
  reason: "Reason (optional)",
  countHelp: "Weekends and holidays not counted",
  /** The holidays inside the dates that are not counted (006 Story 10 check 3). */
  skippedHolidays: (holidays: { date: string; name: string }[]) =>
    `Not counted: ${holidays.map(({ date, name }) => `${formatDate(date)} (${name})`).join(", ")}.`,
  /**
   * What is left in the year of the dates once this request is approved. `first` is set when HR
   * records leave for that person.
   */
  leftAfter: (typeName: string, left: number, year: number, first?: string) =>
    `${first ? `${first} will` : "You'll"} have ${formatDays(left)} of ${typeName} left in ${year}.`,
  /** Warnings before Send. The server still makes the final check. */
  shortWarning: (typeName: string, available: number, year: number, needed: number, first?: string) =>
    `Not enough days: ${first ? `${first} has` : "you have"} ${formatDays(available)} of ${typeName} left in ${year}, and this needs ${formatDays(needed)}.`,
  overlapWarning: (start: string, end: string, first?: string) =>
    `${first ? `${first} already has` : "You already have"} leave on ${formatRequestDates(start, end, false)}. Choose other dates.`,
  submit: "Send request",
  cancel: COMMON_TEXT.cancel,
  noTypes: "There are no leave types to choose from. Ask HR.",
};

/** /my-leave/requests/[id]/cancel */
export const CANCEL_TEXT = {
  /** HR cancels someone's leave (006 Story 10 check 6). */
  backToPerson: (first: string) => `Back to ${first}'s leave`,
  textFor: (first: string) => `The days go back to ${first}'s balance. You can't undo this.`,
  back: "Back to My leave",
  title: "Cancel this request?",
  summary: (typeName: string, dates: string, days: number) => `${typeName}, ${dates}, ${formatDays(days)}`,
  text: "The days go back to your balance. You can't undo this.",
  submit: "Cancel request",
  keep: "Keep request",
};

/**
 * /my-leave/requests/[id]/end: end leave in progress early (006 Story 10 check 13; LV-6). `first` is
 * set when HR ends someone else's leave.
 */
export const END_TEXT = {
  link: "End early",
  linkLabel: (typeName: string, dates: string) => `End ${typeName}, ${dates}, early`,
  title: "End this leave early?",
  shortened: (lastDay: string, days: number, first?: string) =>
    `${first ? `${first}'s` : "Your"} leave will end on ${formatDate(lastDay)}. ${formatDays(days)} from today on go back to ${first ? "their" : "your"} balance.`,
  cancelled: (days: number, first?: string) =>
    `No working day has been taken yet, so the whole request is cancelled. ${formatDays(days)} go back to ${first ? `${first}'s` : "your"} balance.`,
  undoNote: "You can't undo this.",
  submit: "End leave",
  keep: "Keep leave",
};

/** /approvals/[id]/approve: approve with an optional note (006 Story 10 check 14; LV-5). */
export const APPROVE_NOTE_TEXT = {
  link: "Add a note",
  linkLabel: (fullName: string) => `Approve ${fullName}'s request with a note`,
  title: (first: string) => `Approve ${first}'s request`,
  note: (first: string) => `Note for ${first}`,
  noteHelp: (first: string) => `Optional. ${first} will see it on My leave.`,
  submit: "Approve request",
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
  empty: "Nothing waiting for you",
  emptyWhy: "When someone asks for leave, the request shows here.",
  loadError: "We can't load the requests.",
};

/**
 * HR's two approval lists (006 Story 8 check 6; LV-5, line added 5 Dec 2026). By default HR sees
 * the requests that are hers to decide; "all" shows every waiting request, so she can step in.
 */
export const HR_APPROVALS_TEXT = {
  switchLabel: "Which requests",
  forYou: "For you",
  allWaiting: "All waiting",
  allTitle: "Approvals",
  allCaption: "All waiting requests",
  allEmpty: "Nothing waiting",
  // Still read by Home.
  mineEmptyWhy: "",
  seeAll: "See all waiting requests",
};

/** The count over HR's "all" list. */
export function allWaitingCount(n: number): string {
  return `${n} waiting`;
}

export const APPROVALS_NOTICES = {
  approved: "Request approved.",
  rejected: "Request rejected.",
  /** The approval notice names the person and the dates (006 Story 10 check 1). */
  approvedFor: (fullName: string, dates: string) => `Approved. ${fullName} is off ${dates}.`,
  undo: "Undo",
  undoLabel: (fullName: string) => `Undo approving ${fullName}'s request`,
  undone: "Approval undone. The request is waiting again.",
};

/** "Also off then" under an approval row (006 Story 10 check 4). */
export function alsoOffText(people: { fullName: string; startDate: string; endDate: string; halfDay: boolean; status: "pending" | "approved" }[]): string {
  const each = people.map(
    (p) => `${p.fullName} (${formatRequestDates(p.startDate, p.endDate, p.halfDay)}${p.status === "pending" ? ", waiting" : ""})`,
  );
  return `Also off then: ${each.join("; ")}`;
}

/** /approvals/[id]/reject */
export const REJECT_TEXT = {
  back: "Back to Approvals",
  title: (first: string) => `Reject ${first}'s request?`,
  summary: (typeName: string, dates: string, days: number) => `${typeName}, ${dates}, ${formatDays(days)}`,
  reason: (reason: string | null) => `Reason: ${reason ?? LABELS.noReason}`,
  comment: (first: string) => `Comment for ${first}`,
  commentHelp: (first: string) => `${first} will see this`,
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
  // 006 Story 10 checks 5 and 6.
  recordButton: (first: string) => `Record leave for ${first}`,
  cancelLabel: (typeName: string, dates: string) => `Cancel ${typeName}, ${dates}`,
  recorded: "Leave recorded and approved.",
  cancelled: "Request cancelled.",
  ended: "Leave ended early. The days from today on are back in the balance.",
};

/** /people/[id]/leave/record: HR records leave for someone (006 Story 10 check 6, LV-6). */
export const RECORD_TEXT = {
  title: (first: string) => `Record leave for ${first}`,
  tabTitle: (fullName: string) => `Record leave for ${fullName}`,
  back: (first: string) => `Back to ${first}'s leave`,
  help: (first: string) =>
    `It is approved at once and uses ${first}'s days, with the same checks as applying. It shows in the Activity log.`,
  reason: "Reason",
  reasonHelp: (first: string) => `Required. ${first} will see it with the request.`,
  submit: "Record leave",
};

/** The one addition to /people/[id]. */
export const PROFILE_LINK_TEXT = {
  viewLeave: "View leave",
};

/** /leave-settings */
export const SETTINGS_TEXT = {
  title: "Leave settings",
  undo: "Undo",
  typesHeading: "Leave types",
  addTypeButton: "Add leave type",
  setDaysButton: "Set days for everyone",
  typeColumns: { name: "Name", daysPerYear: "Days per year", paid: "Paid", status: "Status" },
  edit: "Edit",
  editLabel: (name: string) => `Edit ${name}`,
  typesCaption: "Leave types",
  noTypes: "There are no leave types yet.",
  typesNote: "Days per year is what a person gets when they have no days set for that year. Someone who joins during the year gets it for the months left, rounded down to a half day.",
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
  // Undo after removing a holiday (006 spec R-2).
  holiday_restored: "Holiday put back.",
  holiday_restore_refused: "We couldn't put the holiday back. It may have been added again already. Check the list.",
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
  note: "Someone who joined this year gets these days for the months left. People added later get the leave type's days per year. Change that too if it should match.",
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

/** What a message needs besides its key: the rules' own `details` (contracts/changes.md §1). */
export type MessageDetails = NonNullable<LeaveRefusal["details"]>;

const MESSAGES: Record<LeaveMessageKey, (d: MessageDetails) => string> = {
  leave_type_required: () => "Choose a leave type",
  leave_type_not_available: () => "This leave type is no longer available. Choose another.",
  start_date_required: () => "Enter a start date",
  start_date_invalid: () => "Enter a real date",
  end_date_required: () => "Enter an end date",
  end_date_invalid: () => "Enter a real date",
  end_before_start: () => "The end date can't be before the start date.",
  year_not_allowed: (d) => `Choose dates in ${d.thisYear} or ${d.nextYear}.`,
  half_day_two_dates: () => "A half day must start and end on the same day.",
  reason_too_long: () => "Reason must be 500 characters or fewer",
  overlap: (d) =>
    `You already have leave on ${formatRequestDates(d.start ?? "", d.end ?? "", false)}. Choose other dates.`,
  no_working_days: (d) =>
    d.year
      ? `Your dates in ${d.year} have no working days. Each year's part needs at least one.`
      : "These dates have no working days. Choose other dates.",
  over_balance: (d) =>
    `You have ${formatNumber(d.available ?? 0)} ${d.typeName} ${d.available === 1 ? "day" : "days"} available${d.year ? ` in ${d.year}` : ""}. This ${d.year ? "part" : "request"} needs ${formatNumber(d.needed ?? 0)}.`,
  comment_required: () => "Enter a comment to say why you are rejecting this request.",
  comment_too_long: () => "Comment must be 500 characters or fewer",
  note_too_long: () => "Note must be 500 characters or fewer",
  end_not_approved: () => "Only approved leave can be ended early.",
  end_not_started: () => "This leave hasn't started. Cancel it instead.",
  end_leave_over: () => "This leave has already ended, so it can't change.",
  not_pending: () => "This request is no longer pending.",
  requester_exited: (d) => `${d.firstName} has exited. This request can't be decided.`,
  approve_over_balance: (d) =>
    `${d.firstName} has ${formatDays(d.available ?? 0)} of ${d.typeName} left for ${d.year}. This request needs ${formatDays(d.needed ?? 0)}.`,
  leave_started: () => "You can't cancel leave that has already started.",
  not_cancellable: () => "This request can't be cancelled.",
  not_approved: () => "This request is no longer approved.",
  not_your_approval: () => "Only the person who approved this request can undo it.",
  undo_leave_started: () => "This leave has started, so the approval can't be undone.",
  undo_recorded_leave: () => "HR recorded this leave, so it can't go back to waiting. Cancel it instead.",
  record_reason_required: () => "Enter a reason",
  record_overlap: (d) =>
    `${d.firstName} already has leave on ${formatRequestDates(d.start ?? "", d.end ?? "", false)}. Choose other dates.`,
  record_over_balance: (d) =>
    `${d.firstName} has ${formatNumber(d.available ?? 0)} ${d.typeName} ${d.available === 1 ? "day" : "days"} available${d.year ? ` in ${d.year}` : ""}. This needs ${formatNumber(d.needed ?? 0)}.`,
  record_person_exited: (d) => `${d.firstName} has exited. Leave can't be recorded.`,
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
