"use client";

import { useActionState } from "react";
import { VStack } from "@astryxdesign/core/VStack";
import { ErrorSummary, FormActions } from "@/components/ui/form";

type Props<S extends { formError?: unknown }> = {
  action: (previous: S, formData: FormData) => Promise<S>;
  /** The state before anything is posted. */
  initialState: S;
  submitLabel: string;
  cancelLabel: string;
  cancelHref: string;
  /** The words for a refusal. */
  errorText: (state: S) => string;
  /** What will happen when the person confirms. */
  children: React.ReactNode;
};

/**
 * The one-step confirm for an action that can't be undone: what will happen, one confirm button, one
 * way back. After a refusal only the message is left. The server decides again whether it may happen.
 */
export function ConfirmStep<S extends { formError?: unknown }>({
  action,
  initialState,
  submitLabel,
  cancelLabel,
  cancelHref,
  errorText,
  children,
}: Props<S>) {
  const [state, formAction] = useActionState(
    action as unknown as (previous: Awaited<S>, formData: FormData) => Promise<Awaited<S>>,
    initialState as Awaited<S>,
  );

  // Pressing the button again would only repeat the refusal.
  if (state.formError) {
    return <ErrorSummary messages={[errorText(state as S)]} answer={state} />;
  }

  return (
    <form action={formAction}>
      <VStack gap={4}>
        {children}
        <FormActions submitLabel={submitLabel} variant="destructive" cancelLabel={cancelLabel} cancelHref={cancelHref} />
      </VStack>
    </form>
  );
}
