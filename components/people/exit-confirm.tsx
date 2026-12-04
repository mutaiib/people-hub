"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ErrorSummary } from "@/components/people/employee-form";
import { COMMON_TEXT, EXIT_TEXT } from "@/components/people/text";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** The person's first name, for the confirmation text. */
  first: string;
  cancelHref: string;
};

/** The "are you sure" step before an exit. The server decides again whether the exit may happen. */
export function ExitConfirm({ action, first, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: {}, fieldErrors: {} });

  // The action refused because of how the person's record stands now. Pressing the button again would
  // only repeat that, so the message and the way back are all that is left (amendment B7).
  if (state.formError === "exit_has_reports" || state.formError === "already_exited") {
    return (
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary state={state} />
        <Link href={cancelHref} isStandalone hasUnderline>
          {COMMON_TEXT.backToProfile(first)}
        </Link>
      </VStack>
    );
  }

  return (
    <form action={formAction}>
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary state={state} />
        <Text as="p">{EXIT_TEXT.explanation(first)}</Text>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={EXIT_TEXT.submit} type="submit" variant="destructive" isLoading={isPending} />
          <Link href={cancelHref} isStandalone hasUnderline>
            {COMMON_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}
