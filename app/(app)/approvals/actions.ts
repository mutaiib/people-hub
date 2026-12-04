"use server";

// The Approvals actions (003 contracts/routes.md "Actions"). A server action is an address anyone
// can post to, so each one asks the guard again. The pages bind `requestId`, but anyone can post
// any value in its place, so it is used only to ask leaveRequestTarget() which request it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { approveLeave, rejectLeave } from "@/lib/data/leave-changes";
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

  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/", "layout");
  redirect("/approvals?notice=approved");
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
