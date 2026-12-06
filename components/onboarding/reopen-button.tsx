"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { CompleteState } from "@/app/(app)/onboarding/actions";
import { useTaskNotice } from "@/components/onboarding/task-notice";
import { Button } from "@astryxdesign/core/Button";
import { CHECKLIST_TEXT } from "@/components/onboarding/text";

/**
 * "Reopen" on a done task (006 Story 12 check 17). A quiet text button that posts at once, with no
 * question: the notice after it offers Undo. Its label names the task for a screen reader.
 */
export function ReopenButton({ action, taskId, title }: { action: (formData: FormData) => Promise<CompleteState>; taskId: string; title: string }) {
  const show = useTaskNotice({ title });
  // In place, with Undo (006 Story 12 check 41, T205).
  const [, formAction] = useActionState(async (_previous: CompleteState, formData: FormData) => {
    const next = await action(formData);
    show(next);
    return next;
  }, {});
  return (
    <form action={formAction}>
      <input type="hidden" name="task" value={taskId} />
      <ReopenSubmit title={title} />
    </form>
  );
}

function ReopenSubmit({ title }: { title: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" label={CHECKLIST_TEXT.reopenLabel(title)} variant="ghost" size="sm" isLoading={pending}>
      {CHECKLIST_TEXT.reopen}
    </Button>
  );
}
