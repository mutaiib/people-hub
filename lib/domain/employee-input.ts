// Checks the text a person typed into the employee and contact forms
// (contracts/changes.md §3 "employee-input.ts", data-model.md "Field rules"; FR-012, FR-013, FR-038).
// Pure. Trims every value, turns empty optional text into null and lower-cases nothing. It returns
// every field error at once. Whether an email is taken, a department exists or a manager may be
// chosen is checked later, by the change function and checkManager.

import { isCalendarDate } from "@/lib/domain/dates";
import type { Role } from "@/lib/types";

/** Every message key the people changes can return; the words are in contracts/routes.md "Messages". */
export type MessageKey =
  | "name_required"
  | "name_too_long"
  | "email_required"
  | "email_invalid"
  | "email_taken"
  | "job_title_required"
  | "job_title_too_long"
  | "department_required"
  | "manager_required"
  | "manager_self"
  | "manager_loop"
  | "manager_not_allowed"
  | "role_required"
  | "role_has_reports"
  | "join_date_required"
  | "join_date_invalid"
  | "phone_too_long"
  | "emergency_contact_too_long"
  | "exit_has_reports"
  | "already_exited"
  | "exited_read_only"
  | "not_found"
  | "no_access"
  // Move all reports before an exit (006 Story 10 check 7, ER-4).
  | "move_manager_required"
  | "move_same_manager"
  | "move_to_report"
  | "move_no_reports"
  // The Undo after Move all, for someone moved again since (006 Story 12 check 14).
  | "move_back_changed"
  // New hire or already working here, for a join date more than 30 days ago (006 Story 10, OB-1).
  | "start_as_required"
  // Why and when someone leaves, on the exit page (006 Story 11 check 36; ER-1 red line of 5 Dec 2026).
  | "exit_reason_required"
  | "exit_note_required"
  | "exit_note_too_long"
  | "last_day_invalid"
  | "last_day_future"
  | "last_day_before_join";

/** The form fields, named as the form sends them and as field errors are keyed. */
export type FieldName =
  | "fullName"
  | "workEmail"
  | "jobTitle"
  | "departmentId"
  | "managerId"
  | "role"
  | "joinDate"
  | "phone"
  | "emergencyContact"
  /** Add only, for a join date more than 30 days ago: "new_hire" or "working" (006 Story 10, OB-1). */
  | "startAs"
  /** Exit only (006 Story 11 check 36): why they are leaving, the note, and the last working day. */
  | "exitReason"
  | "exitNote"
  | "lastDay";

export type FieldErrors = Partial<Record<FieldName, MessageKey>>;

/** A checked employee form. `managerId` null means "No manager". */
export type EmployeeInput = {
  fullName: string;
  workEmail: string;
  jobTitle: string;
  departmentId: string;
  managerId: string | null;
  role: Role;
  joinDate: string;
  phone: string | null;
  emergencyContact: string | null;
};

export type ContactInput = Pick<EmployeeInput, "phone" | "emergencyContact">;

export type RawInput = Record<string, string | undefined>;

export type InputCheck<T> = { ok: true; value: T } | { ok: false; fieldErrors: FieldErrors };

const ROLES: readonly Role[] = ["hr_admin", "manager", "employee"];

/** The form value for "No manager". */
export const NO_MANAGER = "none";

/**
 * The one reading of the manager value (amendment B5): `none` becomes null; any other text, already
 * trimmed, is the manager's id. people-decisions.ts imports this instead of repeating it.
 */
export function readManagerId(managerText: string): string | null {
  return managerText === NO_MANAGER ? null : managerText;
}

const MAX = {
  fullName: 120,
  workEmail: 254,
  jobTitle: 120,
  phone: 30,
  emergencyContact: 200,
} as const;

/**
 * The join date's year limit (amendment B4, data-model.md "Field rules"): a mistyped year such as
 * 9999 gets a field message, and due dates can't run past what a date can hold. It lives here, not
 * in isCalendarDate, which keeps meaning only "a real date written YYYY-MM-DD".
 */
const JOIN_YEAR = { min: 1900, max: 2100 } as const;

/** Whether a real `YYYY-MM-DD` date has a year from 1900 to 2100. */
function isJoinYear(date: string): boolean {
  const year = Number(date.slice(0, 4));
  return year >= JOIN_YEAR.min && year <= JOIN_YEAR.max;
}

/** Characters as the database's char_length counts them (code points, not UTF-16 units). */
function length(text: string): number {
  return [...text].length;
}

function trimmed(raw: RawInput, field: FieldName): string {
  return (raw[field] ?? "").trim();
}

/** One `@`, no whitespace, a dot in the part after `@`, at most 254 characters. */
function isEmailShape(email: string): boolean {
  if (length(email) > MAX.workEmail || /\s/.test(email)) {
    return false;
  }
  const parts = email.split("@");
  return parts.length === 2 && parts[1].includes(".");
}

function checkContactFields(raw: RawInput, fieldErrors: FieldErrors): ContactInput {
  const phone = trimmed(raw, "phone");
  const emergencyContact = trimmed(raw, "emergencyContact");
  if (length(phone) > MAX.phone) {
    fieldErrors.phone = "phone_too_long";
  }
  if (length(emergencyContact) > MAX.emergencyContact) {
    fieldErrors.emergencyContact = "emergency_contact_too_long";
  }
  return { phone: phone || null, emergencyContact: emergencyContact || null };
}

function hasErrors(fieldErrors: FieldErrors): boolean {
  return Object.keys(fieldErrors).length > 0;
}

/** Checks the add and edit form. Keys of `raw` that are not form fields are ignored. */
export function checkEmployeeInput(raw: RawInput): InputCheck<EmployeeInput> {
  const fieldErrors: FieldErrors = {};

  const fullName = trimmed(raw, "fullName");
  if (!fullName) {
    fieldErrors.fullName = "name_required";
  } else if (length(fullName) > MAX.fullName) {
    fieldErrors.fullName = "name_too_long";
  }

  const workEmail = trimmed(raw, "workEmail");
  if (!workEmail) {
    fieldErrors.workEmail = "email_required";
  } else if (!isEmailShape(workEmail)) {
    fieldErrors.workEmail = "email_invalid";
  }

  const jobTitle = trimmed(raw, "jobTitle");
  if (!jobTitle) {
    fieldErrors.jobTitle = "job_title_required";
  } else if (length(jobTitle) > MAX.jobTitle) {
    fieldErrors.jobTitle = "job_title_too_long";
  }

  const departmentId = trimmed(raw, "departmentId");
  if (!departmentId) {
    fieldErrors.departmentId = "department_required";
  }

  const managerText = trimmed(raw, "managerId");
  if (!managerText) {
    fieldErrors.managerId = "manager_required";
  }
  const managerId = readManagerId(managerText);

  const roleText = trimmed(raw, "role");
  const role = ROLES.find((r) => r === roleText);
  if (!role) {
    fieldErrors.role = "role_required";
  }

  const joinDate = trimmed(raw, "joinDate");
  if (!joinDate) {
    fieldErrors.joinDate = "join_date_required";
  } else if (!isCalendarDate(joinDate) || !isJoinYear(joinDate)) {
    fieldErrors.joinDate = "join_date_invalid";
  }

  const contact = checkContactFields(raw, fieldErrors);

  if (hasErrors(fieldErrors) || !role) {
    return { ok: false, fieldErrors };
  }
  return {
    ok: true,
    value: { fullName, workEmail, jobTitle, departmentId, managerId, role, joinDate, ...contact },
  };
}

/** Checks the contact form: phone and emergency contact only. Every other key is ignored. */
export function checkContactInput(raw: RawInput): InputCheck<ContactInput> {
  const fieldErrors: FieldErrors = {};
  const value = checkContactFields(raw, fieldErrors);
  return hasErrors(fieldErrors) ? { ok: false, fieldErrors } : { ok: true, value };
}
