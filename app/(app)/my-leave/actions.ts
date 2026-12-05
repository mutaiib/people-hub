"use server";

// The My leave form actions (003 contracts/routes.md "Actions"). A server action is an address
// anyone can post to, so each one asks the guard again. Who is acting comes only from the guard,
// never from the form or the previous state.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, employeeTarget, leaveRequestTarget, requireUser } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getRequestSummary } from "@/lib/data/leave";
import { applyForLeave, cancelLeave, endLeaveEarly } from "@/lib/data/leave-changes";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";
import type { LeaveRefusal } from "@/lib/domain/leave-decisions";
import { parseYear, type LeaveField, type LeaveMessageKey } from "@/lib/domain/leave-input";

/** What the apply form shows after a post: the typed values, and the messages if it was refused. */
export type ApplyFormState = {
  values: Partial<Record<LeaveField, string>>;
  fieldErrors: Partial<Record<LeaveField, LeaveMessageKey>>;
  formError?: LeaveMessageKey;
  details?: LeaveRefusal["details"];
};

/** What a one-button confirm form shows when its action refuses. */
export type ConfirmState = { formError?: LeaveMessageKey; details?: LeaveRefusal["details"] };

const APPLY_FIELDS = ["leaveTypeId", "startDate", "endDate", "halfDay", "reason"] as const satisfies readonly LeaveField[];

/** The apply fields as plain text, as typed. A field counts only when it came exactly once and as text. */
function readFields(formData: unknown): ApplyFormState["values"] {
  const values: ApplyFormState["values"] = {};
  if (!(formData instanceof FormData)) return values;
  for (const field of APPLY_FIELDS) {
    const entries = formData.getAll(field);
    if (entries.length === 1 && typeof entries[0] === "string") values[field] = entries[0];
  }
  return values;
}

/** The signed-in person applies for leave. On success, goes to My leave with the "applied" notice. */
export async function applyLeaveAction(_previous: ApplyFormState, formData: FormData): Promise<ApplyFormState> {
  const user = await requireUser();
  const target = await employeeTarget(user.id);
  const values = readFields(formData);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.apply", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const { thisYear, nextYear } = parseYear(undefined, today);
  // No person's id goes in: applyForLeave acts on the person in the grant.
  const result = await applyForLeave(gate.grant, values, today);
  if (!result.ok) {
    return {
      values,
      fieldErrors: result.fieldErrors,
      ...(result.formError !== undefined && { formError: result.formError }),
      details: { thisYear, nextYear, ...result.details },
    };
  }

  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/", "layout");
  // The request was saved, so the posted start date is a real date.
  const year = yearOf((values.startDate ?? "").trim());
  redirect(year === nextYear ? `/my-leave?year=${nextYear}&notice=applied` : "/my-leave?notice=applied");
}

/**
 * A person cancels their own request, or HR cancels someone's (006 Story 10 check 6, LV-6): the guard
 * (leave.cancel) and the rule are the same for both. The page binds `requestId`, but anyone can post any value in
 * its place, so it is used only to ask leaveRequestTarget() which request it is. The form has no
 * fields, so neither it nor the previous state is read.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function cancelLeaveAction(requestId: string, _previous: ConfirmState, _formData: FormData): Promise<ConfirmState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  if (!target) return { formError: "not_found" };
  const gate = await authorize("leave.cancel", target);
  if (!gate.ok) return { formError: "no_access" };

  // cancelLeave returns no date, so the year for the redirect is read first (amendment C1).
  const request = await getRequestSummary(gate.grant);
  if (!request) return { formError: "not_found" };

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // No id goes in: cancelLeave acts on the request in the grant.
  const result = await cancelLeave(gate.grant, today);
  if (!result.ok) {
    return { formError: result.formError, ...(result.details !== undefined && { details: result.details }) };
  }

  revalidatePath("/", "layout");
  const { nextYear } = parseYear(undefined, today);
  const yearPart = yearOf(request.startDate) === nextYear ? `year=${nextYear}&` : "";
  // HR cancelling someone else's leave lands back on that person's leave (006 Story 10 check 6).
  if (target.employeeId !== gate.user.id) {
    redirect(`/people/${target.employeeId}/leave?${yearPart}notice=cancelled`);
  }
  redirect(`/my-leave?${yearPart}notice=cancelled`);
}

/**
 * End leave in progress early (006 Story 10 check 13; LV-6 red line of 5 Dec 2026): the person, or HR
 * for someone, as for cancel. The page binds `requestId`; it is used only to ask leaveRequestTarget()
 * which request it is. The rule decides again what happens (the end becomes yesterday, or the
 * request is cancelled on its first day). The form has no fields.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function endLeaveEarlyAction(requestId: string, _previous: ConfirmState, _formData: FormData): Promise<ConfirmState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  if (!target) return { formError: "not_found" };
  const gate = await authorize("leave.end_early", target);
  if (!gate.ok) return { formError: "no_access" };

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // No id goes in: endLeaveEarly acts on the request in the grant.
  const result = await endLeaveEarly(gate.grant, today);
  if (!result.ok) {
    return { formError: result.formError, ...(result.details !== undefined && { details: result.details }) };
  }

  revalidatePath("/", "layout");
  // Ended on its first day, the whole request is cancelled, and the notice says so.
  const notice = result.outcome === "cancelled" ? "cancelled" : "ended";
  if (target.employeeId !== gate.user.id) {
    redirect(`/people/${target.employeeId}/leave?notice=${notice}`);
  }
  redirect(`/my-leave?notice=${notice}`);
}
