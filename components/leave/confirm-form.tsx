"use client";

import { useActionState } from "react";
import type { ConfirmState } from "@/app/(app)/my-leave/actions";
import { VStack } from "@astryxdesign/core/VStack";
import { ErrorSummary, FormActions } from "@/components/ui/form";
import { messageText } from "@/components/leave/text";

type Props = {
  action: (previous: ConfirmState, formData: FormData) => Promise<ConfirmState>;
  submitLabel: string;
  /** The page the dialog opened on (home, my_leave or person); the action sends the person back there. */
  from: string;
  /** The button label while the action runs. */
  pendingLabel?: string;
  /** The Cancel button's words, for its context ("Keep request"). It closes the dialog. */
  cancelLabel: string;
  /** What the person is told before they confirm. */
  children: React.ReactNode;
  /** `destructive` when the step removes or ends something (Cancel request, End leave): a solid danger button (Story 12 check 24). */
  variant?: "primary" | "destructive";
};

/** The "are you sure" step with one button. The server decides again whether the change may happen. */
export function ConfirmForm({ action, submitLabel, from, pendingLabel = "Working…", cancelLabel, children, variant = "primary" }: Props) {
  const [state, formAction] = useActionState(action, {});

  // Pressing the button again would only repeat the refusal, so the message is all that is left. The
  // dialog's close button is the way back.
  if (state.formError) {
    return (
      <ErrorSummary message={messageText(state.formError, state.details)} answer={state} />
    );
  }

  return (
    <form action={formAction}>
      <VStack gap={4}>
        <input type="hidden" name="from" value={from} />
        {children}
        <FormActions
          submitLabel={submitLabel}
          pendingLabel={pendingLabel}
          cancelLabel={cancelLabel}
          variant={variant}
          closesDialog
        />
      </VStack>
    </form>
  );
}
