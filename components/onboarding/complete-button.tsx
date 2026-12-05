"use client";

import { useActionState } from "react";
import type { CompleteState } from "@/app/(app)/onboarding/actions";
import { InlineBanner } from "@/components/ui/banner";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/VStack";
import { CHECKLIST_TEXT, messageText } from "@/components/onboarding/text";

type Props = {
  action: (previous: CompleteState, formData: FormData) => Promise<CompleteState>;
  /** The task's title, for the screen reader label. */
  title: string;
};

/** "Mark as done" for one task. It posts at once; a refusal shows under the button. */
export function CompleteButton({ action, title }: Props) {
  const [state, formAction, isPending] = useActionState(action, {});

  return (
    <form action={formAction}>
      <VStack gap={2}>
        <Button label={CHECKLIST_TEXT.markDoneLabel(title)} type="submit" size="sm" isLoading={isPending}>
          {isPending ? CHECKLIST_TEXT.saving : CHECKLIST_TEXT.markDone}
        </Button>
        {state.formError ? (
          <InlineBanner status="error" role="alert" title={messageText(state.formError, state.details)} />
        ) : null}
      </VStack>
    </form>
  );
}
