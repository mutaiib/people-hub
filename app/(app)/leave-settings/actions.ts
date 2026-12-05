"use server";

// The Leave settings actions (003 contracts/routes.md "Actions" and "Form field names"). A server
// action is an address anyone can post to, so each one asks the guard again.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { withNonce } from "@/components/ui/one-time";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getHoliday } from "@/lib/data/leave";
import {
  addHoliday,
  addLeaveType,
  editHoliday,
  editLeaveType,
  removeHoliday,
  restoreHoliday,
  setAllocationForEveryone,
} from "@/lib/data/leave-settings-changes";
import { isCalendarDate, todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";
import { parseYear, type LeaveMessageKey } from "@/lib/domain/leave-input";
import type { SettingsField, SettingsFieldErrors, SettingsRefusal } from "@/lib/domain/leave-settings";

type FieldKey = SettingsField | "isActive";

/** What a settings form shows after a post: the typed values, and the messages if it was refused. */
export type SettingsFormState = {
  values: Partial<Record<FieldKey, string>>;
  fieldErrors: SettingsFieldErrors;
  formError?: LeaveMessageKey;
  details?: { thisYear?: number; nextYear?: number };
};

const TYPE_FIELDS = ["name", "daysPerYear", "isPaid", "isActive"] as const satisfies readonly FieldKey[];
const ALLOCATION_FIELDS = ["leaveTypeId", "year", "days"] as const satisfies readonly FieldKey[];

const HOLIDAY_FIELDS = ["holidayDate", "name"] as const satisfies readonly FieldKey[];

/** What the confirm form of "Remove holiday" shows when the action refuses. */
export type RemoveHolidayState = { formError?: LeaveMessageKey };

/** The named fields as plain text, as typed. A field counts only when it came exactly once and as text. */
function readFields(formData: unknown, fields: readonly FieldKey[]): SettingsFormState["values"] {
  const values: SettingsFormState["values"] = {};
  if (!(formData instanceof FormData)) return values;
  for (const field of fields) {
    const entries = formData.getAll(field);
    if (entries.length === 1 && typeof entries[0] === "string") values[field] = entries[0];
  }
  return values;
}

/** The company's date now. */
function companyToday(): string {
  return todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
}

/** The form's answer to a refusal, with this year and next for the messages that name them. */
function refused(values: SettingsFormState["values"], result: SettingsRefusal): SettingsFormState {
  const { thisYear, nextYear } = parseYear(undefined, companyToday());
  return {
    values,
    fieldErrors: result.fieldErrors,
    ...(result.formError !== undefined && { formError: result.formError }),
    details: { thisYear, nextYear },
  };
}

/** A posted id that is not text matches nothing. */
function postedId(id: unknown): string {
  return typeof id === "string" ? id : "";
}

/** HR adds a leave type. */
export async function addLeaveTypeAction(_previous: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const gate = await authorize("leave.configure", { kind: "none" });
  const values = readFields(formData, TYPE_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const result = await addLeaveType(gate.grant, values);
  if (!result.ok) return refused(values, result);

  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/", "layout");
  redirect("/leave-settings?notice=type_added");
}

/** HR edits a leave type. The page binds `leaveTypeId`; a leave type is a setting, not a person. */
export async function editLeaveTypeAction(
  leaveTypeId: string,
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const gate = await authorize("leave.configure", { kind: "none" });
  const values = readFields(formData, TYPE_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const result = await editLeaveType(gate.grant, postedId(leaveTypeId), values);
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  redirect(result.changed ? "/leave-settings?notice=type_saved" : "/leave-settings");
}

/** HR sets the days of one leave type for one year, for everyone. */
export async function setAllocationAction(_previous: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const gate = await authorize("leave.configure", { kind: "none" });
  const values = readFields(formData, ALLOCATION_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const result = await setAllocationForEveryone(gate.grant, values, companyToday());
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  // Back to the Allocations tab it was sent from (006 check 35). The form stays on the page, so the
  // nonce lets the same notice show again after a second save.
  redirect(withNonce("/leave-settings?tab=allocations&notice=days_set"));
}

/**
 * The settings page showing the year of this holiday date, with a notice if there is one. A dialog's
 * save adds a one-time nonce (withNonce), so a second save of the same kind still closes the dialog
 * and shows its message (code review, 5 Dec 2026).
 */
function holidaysAddress(holidayDate: string, notice?: "holiday_added" | "holiday_saved" | "holiday_removed"): string {
  const year = `/leave-settings?tab=holidays&year=${yearOf(holidayDate.trim())}`;
  return notice ? `${year}&notice=${notice}` : year;
}

/** HR adds a holiday. */
export async function addHolidayAction(_previous: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const gate = await authorize("leave.configure", { kind: "none" });
  const values = readFields(formData, HOLIDAY_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const result = await addHoliday(gate.grant, values, companyToday());
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  // The holiday was saved, so the posted date is a real date.
  redirect(withNonce(holidaysAddress(values.holidayDate ?? "", "holiday_added")));
}

/** HR changes a holiday. The page binds `holidayId`; a holiday is a setting, not a person. */
export async function editHolidayAction(
  holidayId: string,
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const gate = await authorize("leave.configure", { kind: "none" });
  const values = readFields(formData, HOLIDAY_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const result = await editHoliday(gate.grant, postedId(holidayId), values, companyToday());
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  redirect(withNonce(holidaysAddress(values.holidayDate ?? "", result.changed ? "holiday_saved" : undefined)));
}

/**
 * HR removes a holiday. The form has no fields, so neither it nor the previous state is read.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function removeHolidayAction(holidayId: string, _previous: RemoveHolidayState, _formData: FormData): Promise<RemoveHolidayState> {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return { formError: "no_access" };

  // removeHoliday returns no date, so the year for the redirect is read first (amendment C1).
  const holiday = await getHoliday(gate.grant, postedId(holidayId));
  if (!holiday) return { formError: "holiday_not_found" };

  const result = await removeHoliday(gate.grant, holiday.id);
  if (!result.ok) return { formError: result.formError };

  revalidatePath("/", "layout");
  // The removed date goes with the notice, so the page can look up the removal and offer Undo
  // (006 spec R-2). The name is not sent: Undo takes it from the removal's log row.
  redirect(withNonce(`${holidaysAddress(holiday.holidayDate, "holiday_removed")}&date=${holiday.holidayDate}`));
}

/**
 * Undo after removing a holiday (006 spec R-2, Story 2 check 3), through the guard and
 * restoreHoliday. Only the posted date is read: restoreHoliday adds back the holiday this person
 * removed on that date, as its log row holds it, and refuses when there is no such recent removal.
 */
export async function undoRemoveHolidayAction(formData: FormData): Promise<void> {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return redirect("/leave-settings?tab=holidays&notice=holiday_restore_refused");
  const { holidayDate } = readFields(formData, ["holidayDate"]);
  const date = holidayDate?.trim() ?? "";
  const result = await restoreHoliday(gate.grant, date, companyToday(), new Date().toISOString());
  // A refused undo may hold a date that is not real: then the page shows this year.
  const address = isCalendarDate(date) ? `${holidaysAddress(date)}&` : "/leave-settings?tab=holidays&";
  if (!result.ok) return redirect(`${address}notice=holiday_restore_refused`);

  revalidatePath("/", "layout");
  redirect(`${address}notice=holiday_restored`);
}
