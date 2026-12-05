"use server";

// The Onboarding action (004 contracts/routes.md "Actions"). A server action is an address anyone
// can post to, so it asks the guard again. The pages bind `taskId`, but anyone can post any value
// in its place, so it is used only to ask onboardingTaskTarget() which task it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, onboardingTaskTarget } from "@/lib/auth/guard";
import { completeTask, reopenTask, undoReopen, undoTask } from "@/lib/data/onboarding-changes";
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
  // The task id lets the notice offer Undo (006 Story 10 check 16). It is the id as stored.
  // A new hire marking their own task stays on their own page, /onboarding (check 39 QA). Once the
  // last task makes them Active, /onboarding no longer shows them a checklist, so that one goes to
  // the checklist page as before.
  const page = gate.user.id === target.employeeId && !result.becameActive ? "/onboarding" : `/onboarding/${target.employeeId}`;
  redirect(`${page}?notice=${result.becameActive ? "all_done" : "done"}&task=${target.taskId}`);
}

/**
 * Undo, from the "marked done" notice (006 Story 10 check 16; OB-3 red line of 5 Dec 2026). The
 * posted task id is used only to ask onboardingTaskTarget() which task it is; the guard then asks
 * can() as for Mark as done, and undoTask lets only the person who marked it, while it is the
 * latest change to the checklist. Every answer is a notice on the checklist.
 */
export async function undoTaskAction(formData: FormData): Promise<void> {
  const entries = formData instanceof FormData ? formData.getAll("task") : [];
  const taskId = entries.length === 1 && typeof entries[0] === "string" ? entries[0] : "";
  const target = await onboardingTaskTarget(taskId);
  if (!target) return redirect("/");

  const gate = await authorize("onboarding.complete_task", target);
  // Their own list lives at /onboarding, refused or not (code review, 5 Dec 2026).
  const checklist = gate.user.id === target.employeeId ? "/onboarding" : `/onboarding/${target.employeeId}`;
  if (!gate.ok) return redirect(`${checklist}?notice=undo_refused&why=no_access`);

  // No id goes in: undoTask acts on the task in the grant.
  const result = await undoTask(gate.grant);
  if (!result.ok) return redirect(`${checklist}?notice=undo_refused&why=${result.formError}`);

  revalidatePath("/", "layout");
  redirect(`${checklist}?notice=${result.backToOnboarding ? "undone_onboarding" : "undone"}`);
}

/** The one task id a form posted, or "" when there is none or more than one. */
function postedTaskId(formData: FormData): string {
  const entries = formData instanceof FormData ? formData.getAll("task") : [];
  return entries.length === 1 && typeof entries[0] === "string" ? entries[0] : "";
}

/**
 * Reopen a done task (006 Story 12 check 17; owner, 5 Dec 2026). The posted id only names the task
 * for onboardingTaskTarget(); the guard asks can() for onboarding.reopen_task, and reopenTask lets
 * the person who marked it, or HR, while the checklist is in progress. It asks nothing first: the
 * notice offers Undo. Every answer is a notice on the checklist.
 */
export async function reopenTaskAction(formData: FormData): Promise<void> {
  const target = await onboardingTaskTarget(postedTaskId(formData));
  if (!target) return redirect("/");

  const gate = await authorize("onboarding.reopen_task", target);
  // Their own list lives at /onboarding, refused or not (code review, 5 Dec 2026).
  const checklist = gate.user.id === target.employeeId ? "/onboarding" : `/onboarding/${target.employeeId}`;
  if (!gate.ok) return redirect(`${checklist}?notice=reopen_refused&why=no_access`);

  // No id goes in: reopenTask acts on the task in the grant.
  const result = await reopenTask(gate.grant);
  if (!result.ok) return redirect(`${checklist}?notice=reopen_refused&why=${result.formError}`);

  revalidatePath("/", "layout");
  redirect(`${checklist}?notice=reopened&task=${target.taskId}`);
}

/** Undo, from the "Reopened" notice: the mark goes back as it was (006 Story 12 check 17). */
export async function undoReopenAction(formData: FormData): Promise<void> {
  const target = await onboardingTaskTarget(postedTaskId(formData));
  if (!target) return redirect("/");

  const gate = await authorize("onboarding.reopen_task", target);
  // Their own list lives at /onboarding, refused or not (code review, 5 Dec 2026).
  const checklist = gate.user.id === target.employeeId ? "/onboarding" : `/onboarding/${target.employeeId}`;
  if (!gate.ok) return redirect(`${checklist}?notice=undo_refused&why=no_access`);

  const result = await undoReopen(gate.grant);
  if (!result.ok) return redirect(`${checklist}?notice=undo_refused&why=${result.formError}`);

  revalidatePath("/", "layout");
  redirect(`${checklist}?notice=reopen_undone`);
}
