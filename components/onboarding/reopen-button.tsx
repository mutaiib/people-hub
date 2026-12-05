"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { CHECKLIST_TEXT } from "@/components/onboarding/text";

/**
 * "Reopen" on a done task (006 Story 12 check 17). A quiet text button that posts at once, with no
 * question: the notice after it offers Undo. Its label names the task for a screen reader.
 */
export function ReopenButton({ action, taskId, title }: { action: (formData: FormData) => Promise<void>; taskId: string; title: string }) {
  return (
    <form action={action}>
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
