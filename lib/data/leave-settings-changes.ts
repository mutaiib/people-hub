import "server-only";
import { assertGrant, type Grant } from "@/lib/auth/guard";
import {
  checkAllocationInput,
  decideAddHoliday,
  decideAddLeaveType,
  decideEditHoliday,
  decideEditLeaveType,
  decideRemoveHoliday,
  decideRestoreHoliday,
  decideSetAllocation,
  type HolidayRemoval,
  type HolidayRow,
  type LeaveTypeRow,
  type SettingsRefusal,
} from "@/lib/domain/leave-settings";
import { UUID_PATTERN } from "@/lib/domain/sign-in";
import { saveChange, type WorkResult, type WriteTx } from "./write";

// The leave settings changes: add and edit a leave type, "set days for everyone", and add, change
// and remove a holiday (003 contracts/changes.md §2 "lib/data/leave-settings-changes.ts";
// research.md 6 and 9; data-model.md "leave_types: what each change sets", "leave_allocations: set
// days for everyone", "holidays: what each change sets" and "activity_log"; FR-032 to FR-039,
// FR-052). Each one checks its grant, then runs inside one saveChange call: it takes the leave lock, loads what the rules
// need through `tx`, hands it to a pure decide function in lib/domain/leave-settings.ts, and writes
// what that returns. Every query uses `tx`, never the shared client, and each one is awaited
// before the next starts: queries sent together inside a transaction can hang on the database
// pooler (research.md 6). A leave type id or holiday id is an ordinary argument: these are
// settings, not one person's data.

/** What every settings change returns (contracts/changes.md §2). */
export type SettingsChangeResult = { ok: true; id: string; changed: boolean } | SettingsRefusal;

type RawInput = Record<string, string | undefined>;

/** The database's unique rule on leave_types.name: the backstop for a taken name. */
const TYPE_NAME_KEY = "leave_types_name_key";
/** The database's unique rule on holidays.holiday_date: the backstop for a taken date. */
const HOLIDAY_DATE_KEY = "holidays_holiday_date_key";
const UNIQUE_VIOLATION = "23505";

const TYPE_NAME_TAKEN: SettingsRefusal = { ok: false, fieldErrors: { name: "type_name_taken" } };
const TYPE_NOT_FOUND: SettingsRefusal = { ok: false, fieldErrors: {}, formError: "type_not_found" };
const HOLIDAY_DATE_TAKEN: SettingsRefusal = { ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } };
const HOLIDAY_NOT_FOUND: SettingsRefusal = { ok: false, fieldErrors: {}, formError: "holiday_not_found" };

/**
 * The same lock as the leave changes (research.md 6): settings changes and approvals happen one at
 * a time, so an approval never checks a balance against an allocation being changed. Released when
 * the transaction ends, so it is safe with the pooler in transaction mode.
 */
async function lockLeave(tx: WriteTx): Promise<void> {
  await tx`select pg_advisory_xact_lock(7003)`;
}

/**
 * Every leave type, inactive ones too, by sort order. numeric columns come back as text and are
 * turned into numbers here (data-model.md "Worked-out values").
 */
async function loadLeaveTypes(tx: WriteTx): Promise<LeaveTypeRow[]> {
  const rows = await tx<(Omit<LeaveTypeRow, "daysPerYear"> & { daysPerYear: string | null })[]>`
    select
      id,
      code,
      name,
      days_per_year as "daysPerYear",
      is_paid as "isPaid",
      is_active as "isActive",
      sort_order as "sortOrder"
    from leave_types
    order by sort_order, name
  `;
  return rows.map((row) => ({ ...row, daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear) }));
}

/**
 * Every person who is not Exited, with their present allocation of this leave type for this year:
 * null when they have no row.
 */
async function loadPresentDays(
  tx: WriteTx,
  leaveTypeId: string,
  year: number,
): Promise<{ employeeId: string; days: number | null }[]> {
  const rows = await tx<{ employeeId: string; days: string | null }[]>`
    select
      e.id as "employeeId",
      a.days
    from employees e
    left join leave_allocations a
      on a.employee_id = e.id and a.leave_type_id = ${leaveTypeId} and a.year = ${year}
    where e.status <> 'exited'
  `;
  return rows.map((row) => ({ employeeId: row.employeeId, days: row.days === null ? null : Number(row.days) }));
}

/**
 * Every holiday, by date, with the date as YYYY-MM-DD text. All of them, not one year's: a taken
 * date is a taken date in any year.
 */
async function loadHolidays(tx: WriteTx): Promise<HolidayRow[]> {
  return tx<HolidayRow[]>`
    select
      id,
      holiday_date::text as "holidayDate",
      name
    from holidays
    order by holiday_date
  `;
}

/** Whether a database error is the unique rule `constraint` refusing a second copy. */
function isUniqueViolationOn(error: unknown, constraint: string): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, constraint_name } = error as { code?: unknown; constraint_name?: unknown };
  return code === UNIQUE_VIOLATION && constraint_name === constraint;
}

/** Whether a database error is the unique rule on leave_types.name refusing a second copy. */
function isTypeNameTaken(error: unknown): boolean {
  return isUniqueViolationOn(error, TYPE_NAME_KEY);
}

/** Whether a database error is the unique rule on holidays.holiday_date refusing a second copy. */
function isHolidayDateTaken(error: unknown): boolean {
  return isUniqueViolationOn(error, HOLIDAY_DATE_KEY);
}

/**
 * The column each field of a leave type edit is written to. The update names its columns from
 * this list, never from whatever keys reach it, so `code` and `sort_order` are never written.
 */
const EDIT_COLUMNS = {
  name: "name",
  daysPerYear: "days_per_year",
  isPaid: "is_paid",
  isActive: "is_active",
} as const satisfies Partial<Record<keyof LeaveTypeRow, string>>;

/** The column each field of a holiday edit is written to, as EDIT_COLUMNS is for a leave type. */
const HOLIDAY_EDIT_COLUMNS = {
  holidayDate: "holiday_date",
  name: "name",
} as const satisfies Partial<Record<keyof HolidayRow, string>>;

/**
 * HR adds a leave type (FR-032, FR-035). One `insert into leave_types`, active, last in the
 * order, with its code, and one `leave_type.create` log row, together or not at all. A refusal
 * writes nothing. `input` is the form's fields as plain text, keyed by the field names.
 */
export async function addLeaveType(grant: Grant, input: RawInput): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    // 1. Lock, then load every leave type.
    await lockLeave(tx);
    const existing = await loadLeaveTypes(tx);

    // 2. The rules decide: a refusal, or exactly the row to insert and its log entry.
    const decision = decideAddLeaveType(input, existing, crypto.randomUUID());
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. The new type.
    const { row, log } = decision;
    try {
      await tx`
        insert into leave_types (id, code, name, days_per_year, is_paid, is_active, sort_order)
        values (
          ${row.id},
          ${row.code},
          ${row.name},
          ${row.daysPerYear},
          ${row.isPaid},
          ${row.isActive},
          ${row.sortOrder}
        )
      `;
    } catch (error) {
      // Someone took the name after the rules looked. The failed insert ends the transaction;
      // saveChange rolls it back.
      if (isTypeNameTaken(error)) return { outcome: "refused", result: TYPE_NAME_TAKEN };
      throw error;
    }

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, id: row.id, changed: true }, log };
  });
}

/**
 * HR edits a leave type (FR-033, FR-034). Only the changed columns among `name`, `days_per_year`,
 * `is_paid` and `is_active` are written, with one `leave_type.edit` log row, together or not at
 * all. An id that is not a UUID is "not found", with no query after the lock. A refusal or a save
 * that changes nothing writes nothing.
 */
export async function editLeaveType(grant: Grant, leaveTypeId: string, input: RawInput): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    // 1. Lock, then load every leave type and find this one.
    await lockLeave(tx);
    if (!UUID_PATTERN.test(leaveTypeId)) return { outcome: "refused", result: TYPE_NOT_FOUND };
    const existing = await loadLeaveTypes(tx);
    const current = existing.find((type) => type.id === leaveTypeId) ?? null;

    // 2. The rules decide: a refusal, nothing changed, or exactly which fields to set.
    const decision = decideEditLeaveType(current, input, existing);
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (!decision.changed) {
      return { outcome: "no_change", result: { ok: true, id: leaveTypeId, changed: false } };
    }

    // 3. Only the changed columns, named from EDIT_COLUMNS.
    const { set, log } = decision;
    const columns: Record<string, unknown> = {};
    for (const [key, column] of Object.entries(EDIT_COLUMNS)) {
      if (Object.hasOwn(set, key)) columns[column] = set[key as keyof typeof EDIT_COLUMNS];
    }
    try {
      await tx`
        update leave_types
        set ${tx(columns, Object.keys(columns))}
        where id = ${leaveTypeId}
      `;
    } catch (error) {
      if (isTypeNameTaken(error)) return { outcome: "refused", result: TYPE_NAME_TAKEN };
      throw error;
    }

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, id: leaveTypeId, changed: true }, log };
  });
}

/**
 * HR sets one number of days of one leave type for one year, for everyone who is not Exited
 * (FR-036, FR-037, FR-052). One `insert … on conflict … do update` statement, however many
 * people, and one `leave_allocation.set` log row, together or not at all. Exited people's rows and
 * every request stay as they are. If everyone already has that number, nothing is written. `today`
 * is the company's date, from the caller. The result's id is the leave type's.
 */
export async function setAllocationForEveryone(
  grant: Grant,
  input: RawInput,
  today: string,
): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    // 1. Lock, then load the leave types and, for a known type and an allowed year, everyone's
    // present days. A leave type id that is not one of the loaded ones (a non-UUID included) never
    // reaches a query: decideSetAllocation refuses it.
    await lockLeave(tx);
    const leaveTypeIds = (await loadLeaveTypes(tx)).map((type) => type.id);
    const checked = checkAllocationInput(input, today);
    const current =
      checked.ok && leaveTypeIds.includes(checked.value.leaveTypeId)
        ? await loadPresentDays(tx, checked.value.leaveTypeId, checked.value.year)
        : [];

    // 2. The rules decide: a refusal, nothing changed, or the one value to set and its log entry.
    const decision = decideSetAllocation(input, leaveTypeIds, current, today);
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (!decision.changed) {
      const id = checked.ok ? checked.value.leaveTypeId : "";
      return { outcome: "no_change", result: { ok: true, id, changed: false } };
    }

    // 3. One statement for everyone who is not Exited. Each new row gets its own id.
    const { value, log } = decision;
    await tx`
      insert into leave_allocations (id, employee_id, leave_type_id, year, days)
      select gen_random_uuid(), id, ${value.leaveTypeId}::uuid, ${value.year}::smallint, ${value.days}::numeric
      from employees
      where status <> 'exited'
      on conflict (employee_id, leave_type_id, year) do update set days = excluded.days
    `;

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, id: value.leaveTypeId, changed: true }, log };
  });
}

/**
 * HR adds a holiday (FR-038). One `insert into holidays` and one `holiday.create` log row, together
 * or not at all. A refusal writes nothing. `today` is the company's date, from the caller. `input`
 * is the form's fields as plain text, keyed by the field names.
 */
export async function addHoliday(grant: Grant, input: RawInput, today: string): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    // 1. Lock, then 2.–4. the add.
    await lockLeave(tx);
    return insertHoliday(tx, input, today);
  });
}

/**
 * The add, after the lock: load every holiday, let decideAddHoliday decide, insert the row and hand
 * saveChange its `holiday.create` log entry. Used by addHoliday and restoreHoliday.
 */
async function insertHoliday(tx: WriteTx, input: RawInput, today: string): Promise<WorkResult<SettingsChangeResult>> {
  const existing = await loadHolidays(tx);

  // The rules decide: a refusal, or exactly the row to insert and its log entry.
  const decision = decideAddHoliday(input, existing, crypto.randomUUID(), today);
  if (!decision.ok) return { outcome: "refused", result: decision };

  // The new holiday.
  const { row, log } = decision;
  try {
    await tx`
      insert into holidays (id, holiday_date, name)
      values (${row.id}, ${row.holidayDate}, ${row.name})
    `;
  } catch (error) {
    // Someone took the date after the rules looked. The failed insert ends the transaction;
    // saveChange rolls it back.
    if (isHolidayDateTaken(error)) return { outcome: "refused", result: HOLIDAY_DATE_TAKEN };
    throw error;
  }

  // Saved: saveChange writes the log row with the same handle.
  return { outcome: "saved", result: { ok: true, id: row.id, changed: true }, log };
}

/**
 * The person's newest `holiday.delete` log row for one date, or null. lib/data/leave.ts
 * getHolidayRemoval runs the same read for the notice. The time is ISO, in UTC.
 */
async function loadHolidayRemoval(tx: WriteTx, actorId: string, holidayDate: string): Promise<HolidayRemoval | null> {
  const rows = await tx<HolidayRemoval[]>`
    select
      actor_id as "actorId",
      to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "at",
      before
    from activity_log
    where action = 'holiday.delete' and entity_type = 'holiday'
      and actor_id = ${actorId} and before ->> 'holiday_date' = ${holidayDate}
    order by created_at desc, id desc
    limit 1
  `;
  return rows[0] ?? null;
}

/**
 * Undo after removing a holiday (006 spec R-2, Story 2 check 3). Only `holidayDate` comes from the
 * caller: the date and name to add back come from this person's own recent `holiday.delete` log
 * row (decideRestoreHoliday), read under the lock. Then the same add as addHoliday, with its
 * `holiday.create` log row, together or not at all. No such removal: holiday_not_found, nothing
 * written. `today` is the company's date and `now` the moment, from the caller.
 */
export async function restoreHoliday(
  grant: Grant,
  holidayDate: string,
  today: string,
  now: string,
): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    await lockLeave(tx);
    const removal = await loadHolidayRemoval(tx, grant.user.id, holidayDate);
    const restore = decideRestoreHoliday(removal, { actorId: grant.user.id, holidayDate, now });
    if (restore === null) return { outcome: "refused", result: HOLIDAY_NOT_FOUND };
    return insertHoliday(tx, restore, today);
  });
}

/**
 * HR changes a holiday's date or name (FR-038). Only the changed columns among `holiday_date` and
 * `name` are written, with one `holiday.edit` log row, together or not at all. An id that is not a
 * UUID is "not found", with no query after the lock. A refusal or a save that changes nothing
 * writes nothing.
 */
export async function editHoliday(
  grant: Grant,
  holidayId: string,
  input: RawInput,
  today: string,
): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    // 1. Lock, then load every holiday and find this one.
    await lockLeave(tx);
    if (!UUID_PATTERN.test(holidayId)) return { outcome: "refused", result: HOLIDAY_NOT_FOUND };
    const existing = await loadHolidays(tx);
    const current = existing.find((holiday) => holiday.id === holidayId) ?? null;

    // 2. The rules decide: a refusal, nothing changed, or exactly which fields to set.
    const decision = decideEditHoliday(current, input, existing, today);
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (!decision.changed) {
      return { outcome: "no_change", result: { ok: true, id: holidayId, changed: false } };
    }

    // 3. Only the changed columns, named from HOLIDAY_EDIT_COLUMNS.
    const { set, log } = decision;
    const columns: Record<string, unknown> = {};
    for (const [key, column] of Object.entries(HOLIDAY_EDIT_COLUMNS)) {
      if (Object.hasOwn(set, key)) columns[column] = set[key as keyof typeof HOLIDAY_EDIT_COLUMNS];
    }
    try {
      await tx`
        update holidays
        set ${tx(columns, Object.keys(columns))}
        where id = ${holidayId}
      `;
    } catch (error) {
      if (isHolidayDateTaken(error)) return { outcome: "refused", result: HOLIDAY_DATE_TAKEN };
      throw error;
    }

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, id: holidayId, changed: true }, log };
  });
}

/**
 * HR removes a holiday after a confirmation (FR-038). One `delete from holidays` of that row and
 * one `holiday.delete` log row with its date and name, together or not at all (research.md 9). An
 * id that is not a UUID is "not found", with no query after the lock. A refusal writes nothing.
 */
export async function removeHoliday(grant: Grant, holidayId: string): Promise<SettingsChangeResult> {
  assertGrant(grant, "leave.configure");

  return saveChange<SettingsChangeResult>(grant, async (tx) => {
    // 1. Lock, then load every holiday and find this one.
    await lockLeave(tx);
    if (!UUID_PATTERN.test(holidayId)) return { outcome: "refused", result: HOLIDAY_NOT_FOUND };
    const existing = await loadHolidays(tx);
    const current = existing.find((holiday) => holiday.id === holidayId) ?? null;

    // 2. The rules decide: a refusal, or the log entry with the row as it was.
    const decision = decideRemoveHoliday(current);
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. The one delete in the app, through the write handle.
    await tx`delete from holidays where id = ${holidayId}`;

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, id: holidayId, changed: true }, log: decision.log };
  });
}
