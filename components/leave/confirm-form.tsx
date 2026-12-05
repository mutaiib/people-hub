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
  /** The page the dialog opened on (home, my_leave or person); the action sends the person back there. */
  from?: string;
  /** A full page that still uses this form passes its way back; a dialog leaves it out. */
  cancelHref?: string;
  /** The button label while the action runs. */
  pendingLabel?: string;
  /** What the person is told before they confirm. */
  children: React.ReactNode;
};

/** The "are you sure" step with one button. The server decides again whether the change may happen. */
export function ConfirmForm({ action, submitLabel, cancelLabel, from, cancelHref, pendingLabel = "Working…", children }: Props) {
  const [state, formAction] = useActionState(action, {});

  // Pressing the button again would only repeat the refusal, so the message is all that is left. The
  // page already has the way back at the top.
  if (state.formError) {
    return (
      <VStack gap={4}>
        <LeaveErrorSummary state={state} />
      </VStack>
    );
  }

  return (
    <form action={formAction}>
      <VStack gap={4}>
        {from ? <input type="hidden" name="from" value={from} /> : null}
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
