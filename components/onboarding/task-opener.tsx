import type { ReactNode } from "react";
import { completeTaskAction } from "@/app/(app)/onboarding/actions";
import type { FormState } from "@/app/(app)/people/actions";
import { PolicyDialog, type PolicyDocument } from "@/components/onboarding/policy-dialog";
import { ContactDialog } from "@/components/people/contact-dialog";
import { MY_PROFILE_TEXT } from "@/components/people/text";
import { templateTaskKey } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";

// The new hire's own tasks that open in place (006 Story 12 check 40): "Read the leave policy" opens
// the policy dialog, and "Add your phone number and emergency contact" the contact dialog, on the
// page the task shows on. Every other task is ticked in place, or opens the checklist it is on.

/** What the opening tasks need, read by the page (app/(app)/onboarding/task-places.ts). */
export type TaskPlaces = {
  policy: PolicyDocument[] | null;
  contact: { action: (previous: FormState, formData: FormData) => Promise<FormState>; initial: FormState["values"] } | null;
};

type Task = { taskId: string; title: string; owner: OnboardingOwner; sortOrder: number };

/**
 * The button (`primary`) or title link (`link`) that opens the task in place, or null when the task
 * has no dialog or its data could not be read. `canComplete`: the viewer may tick it (the page's
 * guard answer); without it the policy shows with no "I've read it".
 */
export function taskOpener(task: Task, places: TaskPlaces | null, options: { variant: "primary" | "link"; label: string; canComplete: boolean }): ReactNode | null {
  const key = templateTaskKey(task);
  if (key === "leave_policy" && places?.policy) {
    return (
      <PolicyDialog
        documents={places.policy}
        complete={options.canComplete ? completeTaskAction.bind(null, task.taskId) : undefined}
        taskTitle={task.title}
        trigger={{ label: options.label, variant: options.variant }}
      />
    );
  }
  if (key === "contact_details" && places?.contact) {
    // Saving the form does the task, as on My profile (Story 10 check 15), and stays on this page (T204).
    return (
      <ContactDialog
        title={MY_PROFILE_TEXT.editContact}
        triggerLabel={options.label}
        triggerVariant={options.variant}
        action={places.contact.action}
        initial={places.contact.initial}
        submitLabel={MY_PROFILE_TEXT.save}
        forTask
      />
    );
  }
  return null;
}
