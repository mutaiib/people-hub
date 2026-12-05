// Checks the text a person typed into the apply and reject forms, and the year a page was asked for
// (contracts/changes.md §1 "leave-input.ts", data-model.md "Field rules for apply"; FR-005, FR-011,
// FR-014, FR-019, FR-054). Pure: `today` is passed in, the clock is never read. Trims every value
// and returns every field error at once. Whether the leave type exists and is active is checked
// later, by decideApply.

import { isCalendarDate } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

/** Every message key the leave changes can return; the words are in contracts/routes.md "Messages". */
export type LeaveMessageKey =
  | "leave_type_required"
  | "leave_type_not_available"
  | "start_date_required"
  | "start_date_invalid"
  | "end_date_required"
  | "end_date_invalid"
  | "end_before_start"
  | "year_not_allowed"
  | "half_day_two_dates"
  | "reason_too_long"
  | "overlap"
  | "no_working_days"
  | "over_balance"
  | "comment_required"
  | "comment_too_long"
  | "note_too_long"
  | "end_not_approved"
  | "end_not_started"
  | "end_leave_over"
  | "not_pending"
  | "requester_exited"
  | "approve_over_balance"
  | "leave_started"
  | "not_cancellable"
  | "not_approved"
  | "not_your_approval"
  | "undo_leave_started"
  | "undo_recorded_leave"
  | "record_reason_required"
  | "record_overlap"
  | "record_over_balance"
  | "record_person_exited"
  | "not_found"
  | "no_access"
  | "type_name_required"
  | "type_name_too_long"
  | "type_name_taken"
  | "days_invalid"
  | "paid_required"
  | "type_not_found"
  | "alloc_type_required"
  | "alloc_year_invalid"
  | "alloc_days_required"
  | "alloc_days_invalid"
  | "holiday_date_required"
  | "holiday_date_invalid"
  | "holiday_year_not_allowed"
  | "holiday_date_taken"
  | "holiday_name_required"
  | "holiday_name_too_long"
  | "holiday_not_found";

/** The apply form's fields, named as the form sends them and as field errors are keyed. */
export type LeaveField = "leaveTypeId" | "startDate" | "endDate" | "halfDay" | "reason";

/** A checked apply form. `reason` null means none was given. */
export type LeaveInput = {
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string | null;
};

type RawInput = Record<string, string | undefined>;

type LeaveFieldErrors = Partial<Record<LeaveField, LeaveMessageKey>>;

const MAX_TEXT = 500;

/** Characters as the database's char_length counts them (code points, not UTF-16 units). */
function length(text: string): number {
  return [...text].length;
}

function trimmed(raw: RawInput, field: string): string {
  return (raw[field] ?? "").trim();
}

/** Checks the apply form. Keys of `raw` that are not form fields are ignored. */
export function checkLeaveInput(
  raw: RawInput,
  today: string,
): { ok: true; value: LeaveInput } | { ok: false; fieldErrors: LeaveFieldErrors } {
  const fieldErrors: LeaveFieldErrors = {};

  const leaveTypeId = trimmed(raw, "leaveTypeId");
  if (!leaveTypeId) {
    fieldErrors.leaveTypeId = "leave_type_required";
  }

  const startDate = trimmed(raw, "startDate");
  if (!startDate) {
    fieldErrors.startDate = "start_date_required";
  } else if (!isCalendarDate(startDate)) {
    fieldErrors.startDate = "start_date_invalid";
  }

  const endDate = trimmed(raw, "endDate");
  if (!endDate) {
    fieldErrors.endDate = "end_date_required";
  } else if (!isCalendarDate(endDate)) {
    fieldErrors.endDate = "end_date_invalid";
  }

  const halfDay = trimmed(raw, "halfDay") === "on";

  // Cross-field rules, only when both dates are real dates. YYYY-MM-DD text sorts as dates do.
  if (!fieldErrors.startDate && !fieldErrors.endDate) {
    if (endDate < startDate) {
      fieldErrors.endDate = "end_before_start";
    }

    // Leave may run across New Year: it is saved as one request per year (006 Story 10 check 18,
    // LV-2). Both years must be this year or next.
    const thisYear = yearOf(today);
    const startYear = yearOf(startDate);
    if (startYear !== thisYear && startYear !== thisYear + 1) {
      fieldErrors.startDate = "year_not_allowed";
    } else if (!fieldErrors.endDate && yearOf(endDate) > thisYear + 1) {
      fieldErrors.endDate = "year_not_allowed";
    }

    if (halfDay && startDate !== endDate) {
      fieldErrors.halfDay = "half_day_two_dates";
    }
  }

  const reasonText = trimmed(raw, "reason");
  if (length(reasonText) > MAX_TEXT) {
    fieldErrors.reason = "reason_too_long";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  return {
    ok: true,
    value: { leaveTypeId, startDate, endDate, halfDay, reason: reasonText || null },
  };
}

/** Checks the reject form's comment: required after trimming, at most 500 characters. */
export function checkRejectInput(
  raw: RawInput,
): { ok: true; comment: string } | { ok: false; fieldErrors: { comment: LeaveMessageKey } } {
  const comment = trimmed(raw, "comment");
  if (!comment) {
    return { ok: false, fieldErrors: { comment: "comment_required" } };
  }
  if (length(comment) > MAX_TEXT) {
    return { ok: false, fieldErrors: { comment: "comment_too_long" } };
  }
  return { ok: true, comment };
}

/**
 * The year a page shows, from its `year` search value: next year only when the value is exactly
 * next year's number; anything else gives this year. An array uses its first item.
 */
export function parseYear(
  value: string | string[] | undefined,
  today: string,
): { year: number; thisYear: number; nextYear: number } {
  const thisYear = yearOf(today);
  const nextYear = thisYear + 1;
  const text = Array.isArray(value) ? value[0] : value;
  const year = text === String(nextYear) ? nextYear : thisYear;
  return { year, thisYear, nextYear };
}
