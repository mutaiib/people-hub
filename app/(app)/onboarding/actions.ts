"use server";

// The Onboarding action (004 contracts/routes.md "Actions"). A server action is an address anyone
// can post to, so it asks the guard again. The pages bind `taskId`, but anyone can post any value
// in its place, so it is used only to ask onboardingTaskTarget() which task it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, onboardingTaskTarget } from "@/lib/auth/guard";
import { completeTask, reopenTask, undoReopen, undoTask } from "@/lib/data/onboarding-changes";
import type { OnboardingMessageKey } from "@/lib/domain/onboarding";

/**
 * What a task action answers (006 Story 12 check 41, T205): a refusal, or the notice to show where
 * the person is. The page refreshes in place; nothing redirects. `taskId` is the task just marked
 * or reopened, for the notice's Undo. The words are the page's (components/onboarding/task-notice.tsx).
 */
export type CompleteState = {
  formError?: OnboardingMessageKey;
  details?: { fullName?: string };
  notice?: TaskNoticeKey;
  taskId?: string;
};

/** The notices a task action answers with. */
export type TaskNoticeKey = "done" | "all_done" | "undone" | "undone_onboarding" | "reopened" | "reopen_undone";

/** A refusal, as the answer. */
function refusal(formError: OnboardingMessageKey, details?: { fullName?: string }): CompleteState {
  return { formError, ...(details !== undefined && { details }) };
}

/**
 * A task's owner marks it done. The form has no fields, so neither it nor the previous state is
 * read; both stay in the signature that useActionState calls. It answers in place. The one landing
 * left: a new hire whose own last task makes them Active goes to their finished checklist, with
 * Undo, because My checklist no longer shows them a list (as the contact task does).
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the two form arguments, see above
export async function completeTaskAction(taskId: string, _previous: CompleteState, _formData: FormData): Promise<CompleteState> {
  const target = await onboardingTaskTarget(typeof taskId === "string" ? taskId : "");
  if (!target) return refusal("task_not_found");
  const gate = await authorize("onboarding.complete_task", target);
  if (!gate.ok) return refusal("no_access");

  // No id goes in: completeTask acts on the task in the grant.
  const result = await completeTask(gate.grant, new Date().toISOString());
  if (!result.ok) return refusal(result.formError, result.details);

  revalidatePath("/", "layout");
  // The task id lets the notice offer Undo (006 Story 10 check 16). It is the id as stored.
  // redirect() works by throwing, so it stays outside any try block.
  if (result.becameActive && gate.user.id === target.employeeId) {
    redirect(`/onboarding/${target.employeeId}?notice=all_done&task=${target.taskId}`);
  }
  return { notice: result.becameActive ? "all_done" : "done", taskId: target.taskId };
}

/** The one task id a form posted, or "" when there is none or more than one. */
function postedTaskId(formData: FormData): string {
  const entries = formData instanceof FormData ? formData.getAll("task") : [];
  return entries.length === 1 && typeof entries[0] === "string" ? entries[0] : "";
}

/**
 * Undo, from the "marked done" notice (006 Story 10 check 16; OB-3 red line of 5 Dec 2026). The
 * posted task id is used only to ask onboardingTaskTarget() which task it is; the guard then asks
 * can() as for Mark as done, and undoTask lets only the person who marked it, while it is the
 * latest change to the checklist. It answers in place.
 */
export async function undoTaskAction(formData: FormData): Promise<CompleteState> {
  const target = await onboardingTaskTarget(postedTaskId(formData));
  if (!target) return refusal("task_not_found");
  const gate = await authorize("onboarding.complete_task", target);
  if (!gate.ok) return refusal("no_access");

  // No id goes in: undoTask acts on the task in the grant.
  const result = await undoTask(gate.grant);
  if (!result.ok) return refusal(result.formError);

  revalidatePath("/", "layout");
  return { notice: result.backToOnboarding ? "undone_onboarding" : "undone" };
}

/**
 * Reopen a done task (006 Story 12 check 17; owner, 5 Dec 2026). The posted id only names the task
 * for onboardingTaskTarget(); the guard asks can() for onboarding.reopen_task, and reopenTask lets
 * the person who marked it, or HR, while the checklist is in progress. It asks nothing first: the
 * notice offers Undo. It answers in place.
 */
export async function reopenTaskAction(formData: FormData): Promise<CompleteState> {
  const target = await onboardingTaskTarget(postedTaskId(formData));
  if (!target) return refusal("task_not_found");
  const gate = await authorize("onboarding.reopen_task", target);
  if (!gate.ok) return refusal("no_access");

  // No id goes in: reopenTask acts on the task in the grant.
  const result = await reopenTask(gate.grant);
  if (!result.ok) return refusal(result.formError);

  revalidatePath("/", "layout");
  return { notice: "reopened", taskId: target.taskId };
}

/** Undo, from the "Reopened" notice: the mark goes back as it was (006 Story 12 check 17). In place. */
export async function undoReopenAction(formData: FormData): Promise<CompleteState> {
  const target = await onboardingTaskTarget(postedTaskId(formData));
  if (!target) return refusal("task_not_found");
  const gate = await authorize("onboarding.reopen_task", target);
  if (!gate.ok) return refusal("no_access");

  const result = await undoReopen(gate.grant);
  if (!result.ok) return refusal(result.formError);

  revalidatePath("/", "layout");
  return { notice: "reopen_undone" };
}
