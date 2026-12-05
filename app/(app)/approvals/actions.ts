"use server";

// The Approvals actions (003 contracts/routes.md "Actions"). A server action is an address anyone
// can post to, so each one asks the guard again. The pages bind `requestId`, but anyone can post
// any value in its place, so it is used only to ask leaveRequestTarget() which request it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { approveLeave, rejectLeave, undoApproval } from "@/lib/data/leave-changes";
import { todayInZone } from "@/lib/domain/dates";
import type { LeaveRefusal } from "@/lib/domain/leave-decisions";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";

/** What approve and reject answer when they refuse. */
export type DecisionState = {
  /** The typed comment, to refill the reject form. */
  values: { comment?: string };
  fieldErrors: { comment?: LeaveMessageKey };
  formError?: LeaveMessageKey;
  details?: LeaveRefusal["details"];
};

/** The comment as plain text, as typed. It counts only when it came exactly once and as text. */
function readComment(formData: unknown): DecisionState["values"] {
  if (!(formData instanceof FormData)) return {};
  const entries = formData.getAll("comment");
  return entries.length === 1 && typeof entries[0] === "string" ? { comment: entries[0] } : {};
}

function refused(values: DecisionState["values"], result: LeaveRefusal): DecisionState {
  return {
    values,
    fieldErrors: result.fieldErrors,
    ...(result.formError !== undefined && { formError: result.formError }),
    ...(result.details !== undefined && { details: result.details }),
  };
}

/**
 * A manager or HR approves one request. The form has no fields, so neither it nor the previous state
 * is read; both stay in the signature that useActionState calls.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function approveLeaveAction(requestId: string, _previous: DecisionState, _formData: FormData): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  if (!target) return { values: {}, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return { values: {}, fieldErrors: {}, formError: "no_access" };

  // No id goes in: approveLeave acts on the request in the grant.
  const result = await approveLeave(gate.grant, new Date().toISOString());
  if (!result.ok) return refused({}, result);

  // redirect() works by throwing, so it stays outside any try block. The request goes in the address
  // so the notice can name the dates and offer Undo; the page asks the guard before it reads it.
  revalidatePath("/", "layout");
  redirect(`/approvals?notice=approved&request=${target.requestId}`);
}

/**
 * Approve from a person's leave page (006 Story 10 check 5; LV-5). The same guard and change as on
 * Approvals; it lands back on the person's leave, with the same notice and Undo.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function approveFromPersonLeaveAction(requestId: string, _previous: DecisionState, _formData: FormData): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  if (!target) return { values: {}, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return { values: {}, fieldErrors: {}, formError: "no_access" };

  const result = await approveLeave(gate.grant, new Date().toISOString());
  if (!result.ok) return refused({}, result);

  revalidatePath("/", "layout");
  redirect(`/people/${target.employeeId}/leave?notice=approved&request=${target.requestId}`);
}

/**
 * Approve with an optional note (006 Story 10 check 14; LV-5 red line of 5 Dec 2026), from the
 * "Add a note" page. The page binds `requestId` and `from` (approvals or person). The note is the
 * `comment` field; blank is no note. Approve without a note stays one click on the lists.
 */
export async function approveWithNoteAction(
  requestId: string,
  from: string,
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  const values = readComment(formData);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // No id goes in: approveLeave acts on the request in the grant. The note is saved with it.
  const result = await approveLeave(gate.grant, new Date().toISOString(), { note: values.comment });
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  redirect(`${undoBase(from, target.employeeId)}?notice=approved&request=${target.requestId}`);
}

/** Where Undo goes back to: the page whose notice offered it. Anything else counts as Approvals. */
function undoBase(from: unknown, employeeId: string | null): string {
  if (from === "home") return "/";
  if (from === "person" && employeeId !== null) return `/people/${employeeId}/leave`;
  return "/approvals";
}

/**
 * Undo an approval, from the "Approved" notice on Approvals, Home or a person's leave page (006
 * Story 10 check 1; LV-5 red line of 5 Dec 2026). The form posts the request id in `request`; it is
 * used only to ask leaveRequestTarget() which request it is. The page binds `from`. The guard asks
 * can() for leave.undo_approve; the rule then lets only the one who approved it, before the leave
 * starts. A refusal lands back on the page with the reason's key, which the page turns into words.
 */
export async function undoApprovalAction(from: string, formData: FormData): Promise<void> {
  const entries = formData instanceof FormData ? formData.getAll("request") : [];
  const requestId = entries.length === 1 && typeof entries[0] === "string" ? entries[0] : "";
  const target = await leaveRequestTarget(requestId);
  if (!target) return redirect(`${undoBase(from, null)}?notice=undo_refused&why=not_found`);

  const base = undoBase(from, target.employeeId);
  const gate = await authorize("leave.undo_approve", target);
  if (!gate.ok) return redirect(`${base}?notice=undo_refused&why=no_access`);

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // No id goes in: undoApproval acts on the request in the grant.
  const result = await undoApproval(gate.grant, today);
  if (!result.ok) return redirect(`${base}?notice=undo_refused&why=${result.formError ?? "not_found"}`);

  revalidatePath("/", "layout");
  redirect(`${base}?notice=approval_undone`);
}

/** A manager or HR rejects one request, with a comment. */
export async function rejectLeaveAction(
  requestId: string,
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  const values = readComment(formData);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.reject", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // No id goes in: rejectLeave acts on the request in the grant.
  const result = await rejectLeave(gate.grant, { comment: values.comment }, new Date().toISOString());
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  redirect("/approvals?notice=rejected");
}

/**
 * Reject from a person's leave page (006 Story 10 check 5): the reject page opened with
 * `?from=person`. The same guard and change as on Approvals; it lands back on the person's leave.
 */
export async function rejectFromPersonLeaveAction(
  requestId: string,
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  const values = readComment(formData);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.reject", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const result = await rejectLeave(gate.grant, { comment: values.comment }, new Date().toISOString());
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  redirect(`/people/${target.employeeId}/leave?notice=rejected`);
}
