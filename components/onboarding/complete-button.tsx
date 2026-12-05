"use client";

import { useActionState, useEffect } from "react";
import type { CompleteState } from "@/app/(app)/onboarding/actions";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { CHECKLIST_TEXT, messageText } from "@/components/onboarding/text";

type Props = {
  action: (previous: CompleteState, formData: FormData) => Promise<CompleteState>;
  /** The task's title, for the screen reader label. */
  title: string;
};

/**
 * "Mark as done" for one task. It posts at once and keeps its label and width while it sends. A
 * refusal shows as a toast, so nothing in the row moves.
 */
export function CompleteButton({ action, title }: Props) {
  const [state, formAction, isPending] = useActionState(action, {});
  const showToast = useToast();

  useEffect(() => {
    if (!state.formError) return;
    return showToast({ body: messageText(state.formError, state.details), uniqueID: `complete-${title}-${state.formError}` });
    // One toast for each answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction}>
      <Button label={CHECKLIST_TEXT.markDoneLabel(title)} type="submit" size="sm" isLoading={isPending}>
        {CHECKLIST_TEXT.markDone}
      </Button>
    </form>
  );
}
