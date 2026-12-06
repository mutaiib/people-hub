// Screen text for the Leave screens, word for word from specs/003-leave/contracts/routes.md.
// "Page not found" and "Try again" are COMMON_TEXT in components/people/text.ts. "Something went
// wrong" is written by app/(app)/error.tsx, which the leave form pages render.

import type { SelectedNoticeText } from "@/app/(app)/approvals/approval-notice";
import { COMMON_TEXT, firstName } from "@/components/people/text";
import { VOCAB } from "@/components/ui/text";
import { formatDate, formatDays, formatNumber, formatRequestDates, wholeDates } from "@/components/ui/format";
import type { LeaveRefusal } from "@/lib/domain/leave-decisions";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";
import type { LeaveRequestStatus } from "@/lib/types";

export { firstName };

export const REQUEST_STATUS_LABELS: Record<LeaveRequestStatus, string> = {
  pending: VOCAB.waiting.full,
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
  apply: "Apply for leave",
  personLeave: (fullName: string) => `${fullName}'s leave`,
  addType: "Add leave type",
  editType: (name: string) => `Edit ${name}`,
  allocations: "Set days for everyone",
};

/** Balances, the year switch and the cards: My leave and a person's leave. */
export const BALANCE_TEXT = {
  heading: (year: number) => `Balances for ${year}`,
  daysLeft: "days left",
  ofLine: (allocated: number | null, pending: number) =>
    allocated === null
      ? pending > 0 ? `${formatNumber(pending)} waiting` : ""
      : pending > 0 ? `of ${formatNumber(allocated)} · ${formatNumber(pending)} waiting` : `of ${formatNumber(allocated)}`,
  whyLabel: "How this is worked out",
  noTypes: "There are no leave types yet.",
  // How a card's number is worked out (006 Story 9 check 6, LV-1; contracts/balances.md §2).
  givenDefault: "Days given for the year, minus each booking, equals the days left.",
  givenNoLimit: "There is no yearly limit, so no days are counted down.",
  givenJoined: (yearlyDays: string, monthsLeft: number, days: string) =>
    `Joined this year: ${yearlyDays} × ${monthsLeft} of 12 months, rounded down to a half day, gives ${days}. Days given, minus each booking, equals the days left.`,
  bookedHeading: "Details",
  nothingBooked: "Nothing booked yet.",
  /** A booking's status, in the words used for a request everywhere (006 Story 11 check 25). */
  bookingStatus: (status: "pending" | "approved", endDate: string, today: string) =>
    status === "pending" ? VOCAB.waiting.full.toLowerCase() : endDate < today ? "taken" : "approved",
};

export const PENDING_TEXT = {
  send: "Sending…",
  reject: "Rejecting…",
  approve: "Approving…",
  cancel: "Cancelling…",
  record: "Recording…",
  save: "Saving…",
  remove: "Removing…",
};

export const REQUEST_TABLE_TEXT = {
  columns: {
    leaveType: "Leave type",
    dates: "Dates",
    days: "Days",
    reason: "Reason",
    status: "Status",
  },
  by: (fullName: string) => `by ${fullName}`,
  approvedBy: (fullName: string) => `Approved by ${fullName}`,
  /** A waiting request: who decides it (006 Story 10 check 2). No manager: HR decides. */
  waitingFor: (approverName: string | null) => `for ${approverName ?? "HR"}`,
  cancelLink: "Cancel request",
};

/** /my-leave */
export const MY_LEAVE_TEXT = {
  title: "My leave",
  applyButton: "Apply for leave",
  noRequests: "No requests yet",
  /** The Calendar tab: whose leave it shows (managers and HR). */
  calendarWhoLabel: "Calendar shows",
  calendarMine: "Mine",
  calendarTeam: "Team",
  nobodyThisMonth: "Nobody is off this month.",
  loadError: "We can't load your leave.",
};

/** My leave and a person's leave: the requests in three groups (006 Story 11 check 24). */
export const REQUEST_GROUP_TEXT = {
  waiting: { heading: "Waiting", empty: "Nothing waiting for a decision." },
  coming: { heading: "Coming", empty: "No leave coming up." },
  // Leave that has ended, and cancelled or rejected requests (owner audit, 6 Dec 2026).
  closed: { heading: "Closed", empty: "No closed requests." },
};

/** The year switch on My leave and a person's leave. */
export const YEAR_TEXT = {
  switchLabel: "Year shown",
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
  typeOption: (name: string, left: number | null) =>
    left === null ? `${name} (no limit)` : `${name} (${VOCAB.daysLeft(left)})`,
  startDate: "Start date",
  endDate: "End date",
  endDateHelp: "One day: same as start. Can run into next year",
  /** Leave across New Year (006 Story 10 check 18; LV-2). */
  splitNote: (parts: { year: number; count: number }[]) =>
    `This will be sent as 2 requests, one for each year: ${parts
      .map(({ year, count }) => `${formatDays(count)} in ${year}`)
      .join(" and ")}.`,
  halfDay: "Half day",
  halfDayHelp: "Take the morning or the afternoon off",
  /** While the dates span more than one day, or are not chosen yet. */
  halfDayOff: "Only for one day: pick the same start and end date",
  /** The form's short groups (check 39). */
  groupDates: "Type and dates",
  groupAbout: "About the request",
  /** The summary beside the form (check 39). */
  summaryTitle: "Your request",
  summaryEmpty: "Pick a type and dates to see your days",
  summaryType: "Type",
  summaryDates: "Dates",
  summaryDays: "Working days",
  summaryLeft: (year: number) => `Left in ${year} after this`,
  /** Over the balance (006 Story 12 check 9): what they have, never a number below zero. */
  summaryHave: (year: number) => `Days left in ${year}`,
  summaryNoLimit: "No limit",
  summaryNotCounted: "Not counted",
  reason: "Reason (optional)",
  /** The field's name in the line of problems under the buttons. */
  reasonName: "Reason",
  /** The holidays inside the dates that are not counted (006 Story 10 check 3). */
  skippedHolidays: (holidays: { date: string; name: string }[]) =>
    `Not counted: ${holidays.map(({ date, name }) => `${formatDate(date)} (${name})`).join(", ")}.`,
  /**
   * What is left in the year of the dates once this request is approved. `first` is set when HR
   * records leave for that person.
   */
  leftAfter: (typeName: string, left: number, year: number, first?: string) =>
    `${first ? `${first} will` : "You'll"} have ${formatDays(left)} of ${typeName} left in ${year}.`,
  submit: "Send request",
  /** Beside Send while it is off (006 Story 11 checks 9 and 17). */
  blockedOverlap: (start: string, end: string, first?: string) =>
    `You can't send yet: ${first ? `${first} already has` : "you already have"} leave on ${formatRequestDates(start, end, false)}. Choose other dates.`,
  /** Over the balance (006 Story 12 check 9). `year` is named only when it is not the plain case. */
  blockedShort: (available: number, needed: number, first?: string, year?: number) =>
    `That's ${formatDays(needed)}${year ? ` in ${year}` : ""}. ${first ? `${first} has` : "You have"} ${formatNumber(Math.max(0, available))} left${year ? ` in ${year}` : ""}. Pick fewer days.`,
  /**
   * The line over the dates (006 Story 12 check 9): the days left of the chosen type and the last
   * end date that fits. `first` is set when HR records leave for that person.
   */
  hint: {
    noType: "Weekends and holidays are not counted.",
    noLimit: (typeName: string) => `${typeName} has no yearly limit.`,
    left: (left: number, typeName: string, year: number, first?: string) =>
      left <= 0
        ? `${first ? `${first} has` : "You have"} no ${typeName} days left in ${year}.`
        : `${formatDays(left)} of ${typeName} left in ${year}${first ? ` for ${first}` : ""}.`,
    upTo: (left: number, date: string, first?: string) => `${formatDays(left)} left${first ? ` for ${first}` : ""}: you can go up to ${formatDate(date)}.`,
    /** The cap runs into next year, which has its own days. */
    upToNextYear: (left: number, year: number, date: string, first?: string) =>
      `${formatDays(left)} left in ${year}${first ? ` for ${first}` : ""}, then ${year + 1}'s days: you can go up to ${formatDate(date)}.`,
    halfOnly: (left: number) => `${formatDays(left)} left: pick one day and tick Half day.`,
  },
  /** On a day past the cap in the end date's calendar, for a screen reader and on hover. */
  pastLimit: "past your days left",
  /** The one-line preview under the dates. The full words are in its tooltip. */
  previewLine: (days: number, parts: { year: number; count: number }[] | null, skipped: { date: string; name: string }[]) =>
    [
      days === 0 ? "No working days" : days === 1 ? "1 working day" : `${formatNumber(days)} working days`,
      parts ? "sent as 2 requests" : null,
      skipped.length > 0 ? `skips: ${skipped.map(({ name }) => name).join(", ")}` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  /** A day on the calendar that already holds the person's leave. */
  bookedMark: "Your leave",
  cancel: COMMON_TEXT.cancel,
  noTypes: "There are no leave types to choose from. Ask HR.",
};

/** The "Cancel request" dialog (CancelDialog in components/leave/request-dialogs.tsx). */
export const CANCEL_TEXT = {
  keep: "Keep request",
  textFor: (first: string) => `The days go back to ${first}'s balance. You can't undo this.`,
  title: "Cancel this request?",
  text: "The days go back to your balance. You can't undo this.",
  submit: "Cancel request",
};

/**
 * The "End early" dialog: end leave in progress early (006 Story 10 check 13; LV-6). `first` is
 * set when HR ends someone else's leave.
 */
export const END_TEXT = {
  keep: "Keep leave",
  link: "End leave early",
  linkLabel: (typeName: string, dates: string) => `End ${typeName}, ${dates}, early`,
  title: "End this leave early?",
  /** What happens, in one line. The server works out the count. */
  confirm: (first?: string) =>
    `${first ? `${first}'s` : "Your"} leave ends yesterday. The days from today on go back to ${first ? "their" : "your"} balance.`,
  undoNote: "You can't undo this.",
  submit: "End leave",
};

/** The Approve confirm: the request and an optional note (006 Story 11 check 38; LV-5). */
export const APPROVE_TEXT = {
  title: (first: string) => `Approve ${first}'s request?`,
  /** The form marks it optional: "Note for Sara (optional)". */
  note: (first: string) => `Note for ${first}`,
  noteHelp: (first: string) => `Optional. ${first} will see it on My leave.`,
  submit: "Approve",
  cancel: "Cancel",
};

/** /approvals */
export const APPROVALS_TEXT = {
  /** The default view's name beside Calendar (Story 11 check 33). */
  listView: "List",
  title: "Approvals",
  columns: {
    employee: "Employee",
    manager: "Manager",
    /** Also the Activity log's field names. */
    leaveType: "Leave type",
    days: "Days",
    request: "Request",
  },
  /** Home's row still says "16 days left after"; check 38 removes it there too (the Home builder). */
  /** One request in one line (006 Story 11 check 38): "Annual · Mon 14 – Tue 15 Dec · 2 days". */
  // A no-break space keeps "2 days" on one line on a phone (check 39).
  // Each date stays whole on its line: a range breaks only at its dash (006 Story 12 check 26).
  requestLine: (typeName: string, dates: string, days: number) =>
    `${typeName} · ${wholeDates(dates)} · ${formatDays(days).replace(" ", "\u00a0")}`,
  /** Only when approving would leave the person below zero (check 38). */
  notEnough: (short: number) => `Not enough days: ${formatDays(short)} short`,
  // The balance in the Approve and Reject dialogs (006 Story 12 check 28).
  /**
   * The Approve dialog's balance line (v1.2.1, 006 Story 12 check 28): the days left on the person's
   * own card, "Sara has 11 days of Annual left, with this request taken off." Reject's is REJECT_TEXT.balance.
   */
  balance: (first: string, typeName: string, has: number) => `${first} has ${formatDays(has)} of ${typeName} left, with this request taken off.`,
  approve: "Approve",
  reject: "Reject",
  /** The spoken name of the arrow beside the Home card title. */
  openLabel: "Open Approvals",
  /** With the dates, so two requests from one person are told apart (006 Story 12 check 12). */
  approveLabel: (fullName: string, dates: string) => `Approve ${fullName}'s leave, ${dates}`,
  rejectLabel: (fullName: string, dates: string) => `Reject ${fullName}'s leave, ${dates}`,
  caption: "Requests waiting for you",
  empty: "Nothing waiting for you",
};

/**
 * HR's two approval lists (006 Story 8 check 6; LV-5, line added 5 Dec 2026). By default HR sees
 * the requests that are hers to decide; "all" shows every waiting request, so she can step in.
 */
export const HR_APPROVALS_TEXT = {
  switchLabel: "Which requests",
  forYou: "For you",
  allWaiting: "All waiting",
  allCaption: "All waiting requests",
  allEmpty: "Nothing waiting",
};

/**
 * Approvals' line under its title (owner audit, 6 Dec 2026; 006 Story 12 check 15): it counts
 * requests and the people who sent them, so it never seems to disagree with the calendar, which
 * counts people in its month. "3 requests from 2 people".
 */
export function waitingRequestsText(requests: number, people: number): string {
  return `${requests} ${requests === 1 ? "request" : "requests"} from ${people} ${people === 1 ? "person" : "people"}`;
}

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
  undone: "Approval undone. The request is waiting again.",
};

/** The notice after Approve selected (006 Story 11 check 3). A request left waiting is named with its reason. */
export const SELECTED_NOTICE_TEXT: SelectedNoticeText = {
  approved: (n) => (n === 1 ? "1 request approved." : `${n} requests approved.`),
  notApproved: (fullName, dates, reason) => `Not approved: ${fullName}, ${dates}. ${reason}`,
  reasons: {
    approve_over_balance: "Not enough days left.",
    not_pending: "It was already decided.",
    requester_exited: "They no longer work here.",
    failed: "Something went wrong. Try again.",
  },
  tooMany: (max) => `Too many ticked. Tick up to ${max} at a time.`,
  noneChosen: "Tick the requests you want to approve.",
  /** After the batch Undo (006 Story 12 check 8). */
  undone: (n) => (n === 1 ? "Approval undone. 1 request is waiting again." : `Approvals undone. ${n} requests are waiting again.`),
  notUndone: (fullName, dates, reason) => `Still approved: ${fullName}, ${dates}. ${reason}`,
};

/** The tick column and its header, and the batch button in the action column's header (check 38). */
export const SELECT_TEXT = {
  approveSelected: (n: number) => `Approve selected (${n})`,
  /** Why the batch button is off, for a screen reader. */
  offReason: "Tick one or more requests first.",
  selectAll: "Select all waiting requests",
  tickLabel: (fullName: string, dates: string) => `Tick ${fullName}'s request, ${dates}`,
  /** The confirm that Approve selected opens for two or more (006 Story 12 check 8). */
  confirmTitle: (n: number) => `Approve ${n} requests?`,
  confirmSubmit: (n: number) => `Approve ${n}`,
  confirmCancel: "Cancel",
  /** Under the list, before anything is saved. */
  confirmNote: "Each one is checked on its own. You can undo them from the message that follows.",
  /** The list in the confirm, for a screen reader. */
  confirmListLabel: "Requests to approve",
};

/** "Also off then" under an approval row (006 Story 10 check 4). */
export function alsoOffText(people: { fullName: string; startDate: string; endDate: string; halfDay: boolean; status: "pending" | "approved" }[]): string {
  const each = people.map(
    (p) => `${p.fullName} (${formatRequestDates(p.startDate, p.endDate, p.halfDay)}${p.status === "pending" ? ", waiting" : ""})`,
  );
  return `Also off: ${each.join("; ")}`;
}

/** The "Reject" dialog (RejectDialog in components/leave/request-dialogs.tsx). */
export const REJECT_TEXT = {
  cancel: "Cancel",
  title: (first: string) => `Reject ${first}'s request?`,
  reason: (reason: string | null) => `Reason: ${reason ?? LABELS.noReason}`,
  comment: (first: string) => `Comment for ${first}`,
  commentHelp: "Required.",
  /**
   * What happens next, naming the person once (owner audit, 6 Dec 2026): the days left on their card
   * and what they are if rejected (nothing was taken, so they keep the days), then who sees the comment.
   */
  balance: (first: string, typeName: string, has: number, after: number) =>
    `${first} has ${formatNumber(has)} ${typeName} ${has === 1 ? "day" : "days"} left, and ${formatNumber(after)} if you reject this. They'll see your comment.`,
  /** The same for a type with no yearly limit. */
  seesComment: (first: string) => `${first} will see your comment.`,
  submit: "Reject",
};

/** /people/[id]/leave */
export const PERSON_LEAVE_TEXT = {
  back: COMMON_TEXT.backToProfile,
  title: (fullName: string) => `${fullName}'s leave`,
  // 006 Story 10 checks 5 and 6. Short, so the header is the same on both tabs (check 37).
  recordButton: "Record leave",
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
  viewLeave: "Leave and days left",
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
    `You have ${formatNumber(d.available ?? 0)} ${d.typeName} ${d.available === 1 ? "day" : "days"} left${d.year ? ` in ${d.year}` : ""}. This ${d.year ? "part" : "request"} needs ${formatNumber(d.needed ?? 0)}.`,
  comment_required: () => "Enter a comment to say why you are rejecting this request.",
  comment_too_long: () => "Comment must be 500 characters or fewer",
  note_too_long: () => "Note must be 500 characters or fewer",
  end_not_approved: () => "Only approved leave can be ended early.",
  end_not_started: () => "This leave hasn't started. Cancel it instead.",
  end_leave_over: () => "This leave has already ended, so it can't change.",
  not_pending: () => "This request is no longer waiting for approval.",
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
    `${d.firstName} has ${formatNumber(d.available ?? 0)} ${d.typeName} ${d.available === 1 ? "day" : "days"} left${d.year ? ` in ${d.year}` : ""}. This needs ${formatNumber(d.needed ?? 0)}.`,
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
