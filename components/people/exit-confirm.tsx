"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { ErrorSummary, FormActions } from "@/components/ui/form";
import { COMMON_TEXT, EXIT_TEXT, messageText } from "@/components/people/text";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** The person's first name, for the confirmation text. */
  first: string;
  cancelHref: string;
};

/** The "are you sure" step before an exit. The server decides again whether the exit may happen. */
export function ExitConfirm({ action, first, cancelHref }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });

  // The action refused because of how the person's record stands now. Pressing the button again would
  // only repeat that, so the message is all that is left (amendment B7). The page already has the way
  // back at the top (amendment B8).
  if (state.formError === "exit_has_reports" || state.formError === "already_exited") {
    return (
      <VStack gap={3} maxWidth={560}>
        <ErrorSummary message={messageText(state.formError, state.names?.[state.formError])} answer={state} />
      </VStack>
    );
  }

  return (
    <form action={formAction}>
      <VStack gap={3} maxWidth={560}>
        <Text as="p">{EXIT_TEXT.explanation(first)}</Text>
        <FormActions
          submitLabel={EXIT_TEXT.submit}
          pendingLabel="Exiting…"
          cancelLabel={COMMON_TEXT.cancel}
          cancelHref={cancelHref}
          variant="destructive"
          problems={formProblems(state)}
          answer={state}
        />
      </VStack>
    </form>
  );
}
