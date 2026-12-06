"use client";

import { useActionState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { RemoveHolidayState } from "@/app/(app)/leave-settings/actions";
import { REMOVE_HOLIDAY_TEXT } from "@/components/leave/settings-text";
import { messageText, PENDING_TEXT } from "@/components/leave/text";
import { rememberScroll } from "@/components/leave/keep-scroll";
import { FormActions } from "@/components/ui/form";

type Props = {
  action: (previous: RemoveHolidayState, formData: FormData) => Promise<RemoveHolidayState>;
  /** The holiday's date as YYYY-MM-DD. */
  holidayDate: string;
};

/** The one-step confirm inside the "Remove holiday" dialog. A refusal shows in the dialog. */
export function RemoveHolidayForm({ action, holidayDate }: Props) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} onSubmit={rememberScroll}>
      <VStack gap={4}>
        <Text as="p">{REMOVE_HOLIDAY_TEXT.text(holidayDate)}</Text>
        <FormActions
          submitLabel={REMOVE_HOLIDAY_TEXT.submit}
          pendingLabel={PENDING_TEXT.remove}
          cancelLabel={REMOVE_HOLIDAY_TEXT.cancel}
          // Removing is the last step: the solid danger button (Story 12 check 24). Undo follows.
          variant="destructive"
          closesDialog
          problems={state.formError ? [messageText(state.formError)] : []}
          answer={state}
        />
      </VStack>
    </form>
  );
}
