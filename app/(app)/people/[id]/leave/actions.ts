"use server";

// The actions of a person's leave page, /people/[id]/leave (006 Story 10 check 6; PRD LV-6 and §5
// red lines of 5 Dec 2026; task T072). A server action is an address anyone can post to, so each
// one asks the guard again; the person comes from employeeTarget(), never from the form.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { ApplyFormState } from "@/app/(app)/my-leave/actions";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { recordLeave } from "@/lib/data/leave-changes";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";
import { parseYear, type LeaveField } from "@/lib/domain/leave-input";

const FIELDS = ["leaveTypeId", "startDate", "endDate", "halfDay", "reason"] as const satisfies readonly LeaveField[];

/** The form's fields as plain text, as typed. A field counts only when it came exactly once and as text. */
function readFields(formData: unknown): ApplyFormState["values"] {
  const values: ApplyFormState["values"] = {};
  if (!(formData instanceof FormData)) return values;
  for (const field of FIELDS) {
    const entries = formData.getAll(field);
    if (entries.length === 1 && typeof entries[0] === "string") values[field] = entries[0];
  }
  return values;
}

/**
 * HR records leave for the person, approved at once, with a reason. The page binds `employeeId`,
 * but anyone can post any value in its place, so it is used only to ask employeeTarget() who it is.
 * On success, lands on the person's leave for the year of the dates, with the "recorded" notice.
 */
export async function recordLeaveAction(
  employeeId: string,
  _previous: ApplyFormState,
  formData: FormData,
): Promise<ApplyFormState> {
  const values = readFields(formData);
  const target = await employeeTarget(typeof employeeId === "string" ? employeeId : "");
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.record", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const { thisYear, nextYear } = parseYear(undefined, today);
  // No person's id goes in: recordLeave acts on the person in the grant.
  const result = await recordLeave(gate.grant, values, today, new Date().toISOString());
  if (!result.ok) {
    return {
      values,
      fieldErrors: result.fieldErrors,
      ...(result.formError !== undefined && { formError: result.formError }),
      details: { thisYear, nextYear, ...result.details },
    };
  }

  revalidatePath("/", "layout");
  // Saved, so the posted start date is a real date.
  const year = yearOf((values.startDate ?? "").trim());
  redirect(`/people/${target.employeeId}/leave?year=${year}&notice=recorded`);
}
