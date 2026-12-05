// The leave settings rules: the leave type, "set days for everyone" and holiday forms, the hidden
// code of a new leave type, and one pure decision per change, which returns a refusal or exactly
// what to write and log (contracts/changes.md §1 "leave-settings.ts"; data-model.md "leave_types:
// what each change sets", "leave_allocations: set days for everyone", "holidays: what each change
// sets" and "activity_log"; FR-032 to FR-039, FR-052, FR-054; LV-7).
// Pure: no database, clock or network. `today` and `newId` come from the caller. The change
// functions in lib/data/leave-settings-changes.ts load the rows under the leave lock, call these
// and write the answer.
//
// Form fields are keyed as the value they become: `name`, `daysPerYear`, `isPaid` (`paid` or
// `unpaid`) and `isActive` (`on`) for a leave type; `leaveTypeId`, `year` and `days` for "set days
// for everyone"; `holidayDate` and `name` for a holiday. Every value is trimmed, and every field
// error is returned at once. Other keys of the form, such as `code`, `sortOrder` or `id`, are never
// read.

import { diffFields, type LogEntry } from "@/lib/domain/change-log";
import { isCalendarDate } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";

type RawInput = Record<string, string | undefined>;

/** A `leave_types` row as the rules see it. `daysPerYear` null means no limit. */
export type LeaveTypeRow = {
  id: string;
  /** Made once by makeCode when the type is added. Never shown and never changed. */
  code: string;
  name: string;
  daysPerYear: number | null;
  isPaid: boolean;
  isActive: boolean;
  sortOrder: number;
};

/** A `holidays` row as the rules see it. `holidayDate` is YYYY-MM-DD text. */
export type HolidayRow = { id: string; holidayDate: string; name: string };

/** The settings forms' fields, named as the forms send them and as field errors are keyed. */
export type SettingsField = "name" | "daysPerYear" | "isPaid" | "leaveTypeId" | "year" | "days" | "holidayDate";

export type SettingsFieldErrors = Partial<Record<SettingsField, LeaveMessageKey>>;

/** A refused settings change. The words are in contracts/routes.md "Messages". */
export type SettingsRefusal = { ok: false; fieldErrors: SettingsFieldErrors; formError?: LeaveMessageKey };

/** A checked leave type form. */
export type LeaveTypeInput = { name: string; daysPerYear: number | null; isPaid: boolean; isActive: boolean };

/** A checked "set days for everyone" form. */
export type AllocationInput = { leaveTypeId: string; year: number; days: number };

/** A checked holiday form. */
export type HolidayInput = { holidayDate: string; name: string };

const MAX_NAME = 60;
const MAX_HOLIDAY_NAME = 80;
const MAX_DAYS = 366;

/** A number of days as typed: up to three digits, then optionally `.0` or `.5`. */
const DAYS_PATTERN = /^\d{1,3}(\.[05])?$/;

/** Characters as the database's char_length counts them (code points, not UTF-16 units). */
function length(text: string): number {
  return [...text].length;
}

function trimmed(raw: RawInput, field: string): string {
  return (raw[field] ?? "").trim();
}

/** A number of days from 0 to 366 in steps of 0.5, or null if the text is not one. */
function readDays(text: string): number | null {
  if (!DAYS_PATTERN.test(text)) return null;
  const days = Number(text);
  return days <= MAX_DAYS ? days : null;
}

/** A name compared as the rules compare names: ignoring letter case and outer spaces. */
function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Checks the add and edit leave type form. Days per year empty is null (no limit). Active is true
 * only when the box sends `on`; decideAddLeaveType ignores it.
 */
export function checkLeaveTypeInput(
  raw: RawInput,
): { ok: true; value: LeaveTypeInput } | { ok: false; fieldErrors: SettingsFieldErrors } {
  const fieldErrors: SettingsFieldErrors = {};

  const name = trimmed(raw, "name");
  if (!name) {
    fieldErrors.name = "type_name_required";
  } else if (length(name) > MAX_NAME) {
    fieldErrors.name = "type_name_too_long";
  }

  const daysText = trimmed(raw, "daysPerYear");
  const daysPerYear = daysText ? readDays(daysText) : null;
  if (daysText && daysPerYear === null) {
    fieldErrors.daysPerYear = "days_invalid";
  }

  const paidText = trimmed(raw, "isPaid");
  if (paidText !== "paid" && paidText !== "unpaid") {
    fieldErrors.isPaid = "paid_required";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  return {
    ok: true,
    value: { name, daysPerYear, isPaid: paidText === "paid", isActive: trimmed(raw, "isActive") === "on" },
  };
}

/**
 * Checks the "set days for everyone" form. The year must be this year or next year, from `today`,
 * written exactly as that number. Days are required. Whether the leave type exists is checked by
 * decideSetAllocation.
 */
export function checkAllocationInput(
  raw: RawInput,
  today: string,
): { ok: true; value: AllocationInput } | { ok: false; fieldErrors: SettingsFieldErrors } {
  const fieldErrors: SettingsFieldErrors = {};

  const leaveTypeId = trimmed(raw, "leaveTypeId");
  if (!leaveTypeId) {
    fieldErrors.leaveTypeId = "alloc_type_required";
  }

  const thisYear = yearOf(today);
  const yearText = trimmed(raw, "year");
  const year = [thisYear, thisYear + 1].find((y) => String(y) === yearText);
  if (year === undefined) {
    fieldErrors.year = "alloc_year_invalid";
  }

  const daysText = trimmed(raw, "days");
  const days = daysText ? readDays(daysText) : null;
  if (!daysText) {
    fieldErrors.days = "alloc_days_required";
  } else if (days === null) {
    fieldErrors.days = "alloc_days_invalid";
  }

  if (year === undefined || days === null || Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  return { ok: true, value: { leaveTypeId, year, days } };
}

/**
 * The hidden code of a new leave type: the name in lower case, each run of characters that are not
 * a–z or 0–9 made one `_`, with `_` trimmed from both ends; `type` if nothing is left. If the code
 * is taken, `_2`, `_3`… is added until it is free.
 */
export function makeCode(name: string, existingCodes: string[]): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "type";
  const taken = new Set(existingCodes);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}_${n}`)) n += 1;
  return `${base}_${n}`;
}

/** The columns a leave type edit may change, keyed by column name, as the log records them. */
function editableColumns(type: Pick<LeaveTypeRow, "name" | "daysPerYear" | "isPaid" | "isActive">) {
  return {
    name: type.name,
    days_per_year: type.daysPerYear,
    is_paid: type.isPaid,
    is_active: type.isActive,
  };
}

/** Each column name of editableColumns, and the LeaveTypeRow key it comes from. */
const COLUMN_TO_KEY = {
  name: "name",
  days_per_year: "daysPerYear",
  is_paid: "isPaid",
  is_active: "isActive",
} as const satisfies Record<keyof ReturnType<typeof editableColumns>, keyof LeaveTypeRow>;

/**
 * HR adds a leave type. A name another type has, ignoring letter case and outer spaces, is
 * refused. The new type is always active, whatever the form says; its code comes from makeCode
 * and its sort order is the highest + 1 (1 when there are none), so it goes last. The
 * `leave_type.create` log has `before` null.
 */
export function decideAddLeaveType(
  raw: RawInput,
  existing: LeaveTypeRow[],
  newId: string,
): SettingsRefusal | { ok: true; row: LeaveTypeRow; log: LogEntry } {
  const checked = checkLeaveTypeInput(raw);
  if (!checked.ok) return { ok: false, fieldErrors: checked.fieldErrors };
  const input = checked.value;

  if (existing.some((type) => sameName(type.name, input.name))) {
    return { ok: false, fieldErrors: { name: "type_name_taken" } };
  }

  const row: LeaveTypeRow = {
    id: newId,
    code: makeCode(
      input.name,
      existing.map((type) => type.code),
    ),
    name: input.name,
    daysPerYear: input.daysPerYear,
    isPaid: input.isPaid,
    isActive: true,
    sortOrder: existing.reduce((highest, type) => Math.max(highest, type.sortOrder), 0) + 1,
  };
  return {
    ok: true,
    row,
    log: {
      action: "leave_type.create",
      entityType: "leave_type",
      entityId: row.id,
      before: null,
      after: { code: row.code, ...editableColumns(row), sort_order: row.sortOrder },
    },
  };
}

/**
 * HR edits a leave type: its name, days per year, paid or unpaid, and whether it is active. Never
 * its code or sort order. `current` null → `type_not_found`. A name another type has is refused;
 * its own name, in any letter case, is not. Only the changed fields go in `set` and in the
 * `leave_type.edit` log; nothing changed → `changed: false`.
 */
export function decideEditLeaveType(
  current: LeaveTypeRow | null,
  raw: RawInput,
  existing: LeaveTypeRow[],
):
  | SettingsRefusal
  | { ok: true; changed: false }
  | { ok: true; changed: true; set: Partial<LeaveTypeRow>; log: LogEntry } {
  if (current === null) return { ok: false, fieldErrors: {}, formError: "type_not_found" };

  const checked = checkLeaveTypeInput(raw);
  if (!checked.ok) return { ok: false, fieldErrors: checked.fieldErrors };
  const input = checked.value;

  if (existing.some((type) => type.id !== current.id && sameName(type.name, input.name))) {
    return { ok: false, fieldErrors: { name: "type_name_taken" } };
  }

  const diff = diffFields(editableColumns(current), editableColumns(input));
  if (diff === null) return { ok: true, changed: false };

  const set: Partial<LeaveTypeRow> = {};
  for (const column of Object.keys(diff.after) as (keyof typeof COLUMN_TO_KEY)[]) {
    const key = COLUMN_TO_KEY[column];
    Object.assign(set, { [key]: input[key] });
  }
  return {
    ok: true,
    changed: true,
    set,
    log: { action: "leave_type.edit", entityType: "leave_type", entityId: current.id, ...diff },
  };
}

/**
 * HR sets one number of days of one leave type for one year, for everyone who is not Exited.
 * `current` has one item per such person, with their present allocation for that type and year
 * (null when they have no row). A leave type not in `leaveTypeIds` → `alloc_type_required`. If
 * everyone already has exactly that number, or there is nobody, → `changed: false`. The one
 * `leave_allocation.set` log counts people per old value (`none` for no row) and how many change;
 * it names no person (data-model.md "activity_log"; FR-052).
 */
export function decideSetAllocation(
  raw: RawInput,
  leaveTypeIds: string[],
  current: { employeeId: string; days: number | null }[],
  today: string,
):
  | SettingsRefusal
  | { ok: true; changed: false }
  | { ok: true; changed: true; value: AllocationInput; log: LogEntry } {
  const checked = checkAllocationInput(raw, today);
  if (!checked.ok) return { ok: false, fieldErrors: checked.fieldErrors };
  const value = checked.value;

  if (!leaveTypeIds.includes(value.leaveTypeId)) {
    return { ok: false, fieldErrors: { leaveTypeId: "alloc_type_required" } };
  }

  const previous: Record<string, number> = {};
  let peopleChanged = 0;
  for (const person of current) {
    const key = person.days === null ? "none" : String(person.days);
    previous[key] = (previous[key] ?? 0) + 1;
    if (person.days !== value.days) peopleChanged += 1;
  }
  if (peopleChanged === 0) return { ok: true, changed: false };

  return {
    ok: true,
    changed: true,
    value,
    log: {
      action: "leave_allocation.set",
      entityType: "leave_allocation",
      entityId: `${value.leaveTypeId}:${value.year}`,
      before: { leave_type_id: value.leaveTypeId, year: value.year, previous },
      after: { leave_type_id: value.leaveTypeId, year: value.year, days: value.days, people_changed: peopleChanged },
    },
  };
}


/**
 * Checks the add and edit holiday form. The date must be a real date written YYYY-MM-DD, in this
 * year or next year, from `today`. The name is 1 to 80 characters. Whether another holiday has the
 * date is checked by decideAddHoliday and decideEditHoliday.
 */
export function checkHolidayInput(
  raw: RawInput,
  today: string,
): { ok: true; value: HolidayInput } | { ok: false; fieldErrors: SettingsFieldErrors } {
  const fieldErrors: SettingsFieldErrors = {};

  const holidayDate = trimmed(raw, "holidayDate");
  const thisYear = yearOf(today);
  if (!holidayDate) {
    fieldErrors.holidayDate = "holiday_date_required";
  } else if (!isCalendarDate(holidayDate)) {
    fieldErrors.holidayDate = "holiday_date_invalid";
  } else if (yearOf(holidayDate) !== thisYear && yearOf(holidayDate) !== thisYear + 1) {
    fieldErrors.holidayDate = "holiday_year_not_allowed";
  }

  const name = trimmed(raw, "name");
  if (!name) {
    fieldErrors.name = "holiday_name_required";
  } else if (length(name) > MAX_HOLIDAY_NAME) {
    fieldErrors.name = "holiday_name_too_long";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  return { ok: true, value: { holidayDate, name } };
}

/** A holiday's columns, keyed by column name, as the log records them. */
function holidayColumns(holiday: HolidayInput) {
  return { holiday_date: holiday.holidayDate, name: holiday.name };
}

/** Each column name of holidayColumns, and the HolidayRow key it comes from. */
const HOLIDAY_COLUMN_TO_KEY = {
  holiday_date: "holidayDate",
  name: "name",
} as const satisfies Record<keyof ReturnType<typeof holidayColumns>, keyof HolidayRow>;

/** A new refusal each time, so no caller can change another's. */
function holidayDateTaken(): SettingsRefusal {
  return { ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } };
}
function holidayNotFound(): SettingsRefusal {
  return { ok: false, fieldErrors: {}, formError: "holiday_not_found" };
}

/**
 * HR adds a holiday (FR-038). A date another holiday has is refused. The `holiday.create` log has
 * `before` null.
 */
export function decideAddHoliday(
  raw: RawInput,
  existing: HolidayRow[],
  newId: string,
  today: string,
): SettingsRefusal | { ok: true; row: HolidayRow; log: LogEntry } {
  const checked = checkHolidayInput(raw, today);
  if (!checked.ok) return { ok: false, fieldErrors: checked.fieldErrors };
  const input = checked.value;

  if (existing.some((holiday) => holiday.holidayDate === input.holidayDate)) return holidayDateTaken();

  const row: HolidayRow = { id: newId, holidayDate: input.holidayDate, name: input.name };
  return {
    ok: true,
    row,
    log: { action: "holiday.create", entityType: "holiday", entityId: row.id, before: null, after: holidayColumns(row) },
  };
}

/**
 * HR changes a holiday's date or name (FR-038). `current` null → `holiday_not_found`. A date
 * another holiday has is refused; its own date is not. Only the changed fields go in `set` and in
 * the `holiday.edit` log; nothing changed → `changed: false`.
 */
export function decideEditHoliday(
  current: HolidayRow | null,
  raw: RawInput,
  existing: HolidayRow[],
  today: string,
):
  | SettingsRefusal
  | { ok: true; changed: false }
  | { ok: true; changed: true; set: Partial<HolidayRow>; log: LogEntry } {
  if (current === null) return holidayNotFound();

  const checked = checkHolidayInput(raw, today);
  if (!checked.ok) return { ok: false, fieldErrors: checked.fieldErrors };
  const input = checked.value;

  if (existing.some((holiday) => holiday.id !== current.id && holiday.holidayDate === input.holidayDate)) {
    return holidayDateTaken();
  }

  const diff = diffFields(holidayColumns(current), holidayColumns(input));
  if (diff === null) return { ok: true, changed: false };

  const set: Partial<HolidayRow> = {};
  for (const column of Object.keys(diff.after) as (keyof typeof HOLIDAY_COLUMN_TO_KEY)[]) {
    const key = HOLIDAY_COLUMN_TO_KEY[column];
    set[key] = input[key];
  }
  return {
    ok: true,
    changed: true,
    set,
    log: { action: "holiday.edit", entityType: "holiday", entityId: current.id, ...diff },
  };
}

/**
 * HR removes a holiday (FR-038). `current` null → `holiday_not_found`. The `holiday.delete` log
 * has `before` the row's date and name, and `after` null.
 */
export function decideRemoveHoliday(current: HolidayRow | null): SettingsRefusal | { ok: true; log: LogEntry } {
  if (current === null) return holidayNotFound();
  return {
    ok: true,
    log: {
      action: "holiday.delete",
      entityType: "holiday",
      entityId: current.id,
      before: holidayColumns(current),
      after: null,
    },
  };
}

/** How long after removing a holiday its Undo still works, in minutes (006 spec R-2). */
export const HOLIDAY_UNDO_MINUTES = 30;

/**
 * One `holiday.delete` log row, as read: who removed the holiday, when (an ISO time) and the row as
 * it was (`before`, as decideRemoveHoliday logged it).
 */
export type HolidayRemoval = { actorId: string; at: string; before: unknown };

/**
 * Undo after removing a holiday (006 spec R-2, Story 2 check 3): the holiday to add back, read from
 * the removal's log row, never from the address. Null (nothing to restore) unless the row is this
 * person's, for `ctx.holidayDate`, at most HOLIDAY_UNDO_MINUTES before `ctx.now`, and holds a date
 * and a name. The add itself then runs decideAddHoliday, so a date taken again is refused there.
 */
export function decideRestoreHoliday(
  removal: HolidayRemoval | null,
  ctx: { actorId: string; holidayDate: string; now: string },
): HolidayInput | null {
  if (removal === null || removal.actorId !== ctx.actorId) return null;

  const before = removal.before;
  if (typeof before !== "object" || before === null) return null;
  const { holiday_date: holidayDate, name } = before as Record<string, unknown>;
  if (holidayDate !== ctx.holidayDate || typeof name !== "string" || name.trim() === "") return null;

  const age = Date.parse(ctx.now) - Date.parse(removal.at);
  if (!Number.isFinite(age) || age > HOLIDAY_UNDO_MINUTES * 60_000) return null;

  return { holidayDate, name };
}
