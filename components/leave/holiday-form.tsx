"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { Button } from "@astryxdesign/core/Button";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { LeaveErrorSummary, useAttempt } from "@/components/leave/apply-form";
import { HOLIDAY_FORM_TEXT, messageText } from "@/components/leave/text";
import { formatDate } from "@/components/ui/format";
import type { SettingsField } from "@/lib/domain/leave-settings";

// DateInput passes `name` on to its input, but its props type leaves form attributes out.
const DATE_NAME = { name: "holidayDate" satisfies SettingsField };

type Props = {
  mode: "add" | "edit";
  action: (previous: SettingsFormState, formData: FormData) => Promise<SettingsFormState>;
  initial?: SettingsFormState["values"];
  cancelHref: string;
};

/** The add and edit holiday form. The server checks every value. */
export function HolidayForm({ mode, action, initial = {}, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Fields key={attempt} state={state} />
        {mode === "edit" ? <Text as="p">{HOLIDAY_FORM_TEXT.editNote}</Text> : null}
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            label={mode === "add" ? HOLIDAY_FORM_TEXT.addSubmit : HOLIDAY_FORM_TEXT.editSubmit}
            type="submit"
            variant="primary"
            isLoading={isPending}
          />
          <Link href={cancelHref} isStandalone hasUnderline>
            {HOLIDAY_FORM_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}

function Fields({ state }: { state: SettingsFormState }) {
  const [values, setValues] = useState(state.values);

  const set = (field: SettingsField) => (next: string) => setValues((current) => ({ ...current, [field]: next }));
  const status = (field: SettingsField) => {
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.details) } : undefined;
  };

  return (
    <FormLayout defaultOptionality="required">
      {/* The browser's own date field, so no wording but ours shows. */}
      <DateInput
        label={HOLIDAY_FORM_TEXT.date}
        {...DATE_NAME}
        presentation="native"
        format={formatDate}
        placeholder=""
        value={(values.holidayDate || undefined) as ISODateString | undefined}
        onChange={(next) => set("holidayDate")(next ?? "")}
        status={status("holidayDate")}
      />
      <TextInput
        label={HOLIDAY_FORM_TEXT.name}
        htmlName="name"
        value={values.name ?? ""}
        onChange={set("name")}
        status={status("name")}
      />
    </FormLayout>
  );
}
