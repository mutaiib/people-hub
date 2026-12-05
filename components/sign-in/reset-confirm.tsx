"use client";

import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { resetDemoData, type ResetState } from "@/app/sign-in/actions";
import { RESET_TEXT } from "@/components/sign-in/text";
import { ConfirmStep } from "@/components/ui/confirm-step";

function errorText(state: ResetState): string {
  return state.formError === "too_soon" ? RESET_TEXT.tooSoon(state.waitSeconds ?? 60) : RESET_TEXT.failed;
}

/** The one confirm step of Reset demo data. The server decides again whether it may run. */
export function ResetConfirm() {
  return (
    <ConfirmStep<ResetState>
      action={resetDemoData}
      initialState={{}}
      submitLabel={RESET_TEXT.submit}
      cancelLabel={RESET_TEXT.cancel}
      cancelHref="/sign-in"
      errorText={errorText}
    >
      <VStack gap={1}>
        <Text as="p" weight="semibold">
          {RESET_TEXT.confirm}
        </Text>
        <Text as="p">{RESET_TEXT.what}</Text>
        <Text as="p">{RESET_TEXT.removed}</Text>
      </VStack>
    </ConfirmStep>
  );
}
