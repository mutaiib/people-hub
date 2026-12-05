"use client";

import { useActionState } from "react";
import type { ConfirmState } from "@/app/(app)/my-leave/actions";
import { VStack } from "@astryxdesign/core/VStack";
import { LeaveErrorSummary } from "@/components/leave/apply-form";
import { FormActions } from "@/components/ui/form";

type Props = {
  action: (previous: ConfirmState, formData: FormData) => Promise<ConfirmState>;
  submitLabel: string;
  cancelLabel: string;
  cancelHref: string;
  /** The button label while the action runs. */
  pendingLabel?: string;
  /** What the person is told before they confirm. */
  children: React.ReactNode;
};

/** The "are you sure" step with one button. The server decides again whether the change may happen. */
export function ConfirmForm({ action, submitLabel, cancelLabel, cancelHref, pendingLabel = "Working…", children }: Props) {
  const [state, formAction] = useActionState(action, {});

  // Pressing the button again would only repeat the refusal, so the message is all that is left. The
  // page already has the way back at the top.
  if (state.formError) {
    return (
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
      </VStack>
    );
  }

  return (
    <form action={formAction}>
      <VStack gap={4} maxWidth={560}>
        {children}
        <FormActions
          submitLabel={submitLabel}
          pendingLabel={pendingLabel}
          variant="destructive"
          cancelLabel={cancelLabel}
          cancelHref={cancelHref}
        />
      </VStack>
    </form>
  );
}
