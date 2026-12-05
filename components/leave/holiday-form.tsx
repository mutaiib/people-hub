"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { LeaveErrorSummary, useAttempt } from "@/components/leave/apply-form";
import { messageText } from "@/components/leave/text";
import { HOLIDAY_FORM_TEXT } from "@/components/leave/settings-text";
import { DateField } from "@/components/ui/date-field";
import type { SettingsField } from "@/lib/domain/leave-settings";

type Props = {
  mode: "add" | "edit";
  action: (
    previous: SettingsFormState,
    formData: FormData,
  ) => Promise<SettingsFormState>;
  initial?: SettingsFormState["values"];
  /** This year: a holiday falls in this year or next. */
  thisYear: number;
  cancelHref: string;
};

/** The add and edit holiday form. The server checks every value. */
export function HolidayForm({
  mode,
  action,
  initial = {},
  thisYear,
  cancelHref,
}: Props) {
  const [state, formAction, isPending] = useActionState(action, {
    values: initial,
    fieldErrors: {},
  });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Fields key={attempt} state={state} thisYear={thisYear} />
        {mode === "edit" ? (
          <Text as="p">{HOLIDAY_FORM_TEXT.editNote}</Text>
        ) : null}
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            label={
              mode === "add"
                ? HOLIDAY_FORM_TEXT.addSubmit
                : HOLIDAY_FORM_TEXT.editSubmit
            }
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

function Fields({
  state,
  thisYear,
}: {
  state: SettingsFormState;
  thisYear: number;
}) {
  const [values, setValues] = useState(state.values);

  const set = (field: SettingsField) => (next: string) =>
    setValues((current) => ({ ...current, [field]: next }));
  const status = (field: SettingsField) => {
    const key = state.fieldErrors[field];
    return key
      ? { type: "error" as const, message: messageText(key, state.details) }
      : undefined;
  };

  return (
    <FormLayout defaultOptionality="required">
      <DateField
        label={HOLIDAY_FORM_TEXT.date}
        name={"holidayDate" satisfies SettingsField}
        value={values.holidayDate ?? ""}
        onChange={set("holidayDate")}
        min={`${thisYear}-01-01`}
        max={`${thisYear + 1}-12-31`}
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
