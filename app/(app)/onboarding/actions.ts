"use server";

// The Onboarding action (004 contracts/routes.md "Actions"). A server action is an address anyone
// can post to, so it asks the guard again. The pages bind `taskId`, but anyone can post any value
// in its place, so it is used only to ask onboardingTaskTarget() which task it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, onboardingTaskTarget } from "@/lib/auth/guard";
import { completeTask } from "@/lib/data/onboarding-changes";
import type { OnboardingMessageKey } from "@/lib/domain/onboarding";

/** What "Mark as done" answers when it refuses. */
export type CompleteState = {
  formError?: OnboardingMessageKey;
  details?: { fullName?: string };
};

/**
 * A task's owner marks it done. The form has no fields, so neither it nor the previous state is
 * read; both stay in the signature that useActionState calls.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function completeTaskAction(taskId: string, _previous: CompleteState, _formData: FormData): Promise<CompleteState> {
  const target = await onboardingTaskTarget(typeof taskId === "string" ? taskId : "");
  if (!target) return { formError: "task_not_found" };
  const gate = await authorize("onboarding.complete_task", target);
  if (!gate.ok) return { formError: "no_access" };

  // No id goes in: completeTask acts on the task in the grant.
  const result = await completeTask(gate.grant, new Date().toISOString());
  if (!result.ok) {
    return { formError: result.formError, ...(result.details !== undefined && { details: result.details }) };
  }

  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/", "layout");
  redirect(`/onboarding/${target.employeeId}?notice=${result.becameActive ? "all_done" : "done"}`);
}
