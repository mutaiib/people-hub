"use server";

// The Home action (004 contracts/routes.md "Actions"). A server action is an address anyone can
// post to, so it asks the guard again. The page binds `requestId`, but anyone can post any value
// in its place, so it is used only to ask leaveRequestTarget() which request it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { approveLeave } from "@/lib/data/leave-changes";

/**
 * A manager or HR approves one request without leaving Home. The form has no fields, so neither it
 * nor the previous state is read; both stay in the signature that useActionState calls.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function approveFromHomeAction(requestId: string, _previous: DecisionState, _formData: FormData): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  if (!target) return { values: {}, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return { values: {}, fieldErrors: {}, formError: "no_access" };

  // No id goes in: approveLeave acts on the request in the grant.
  const result = await approveLeave(gate.grant, new Date().toISOString());
  if (!result.ok) {
    return {
      values: {},
      fieldErrors: result.fieldErrors,
      ...(result.formError !== undefined && { formError: result.formError }),
      ...(result.details !== undefined && { details: result.details }),
    };
  }

  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/", "layout");
  redirect(`/?notice=approved&request=${target.requestId}`);
}
