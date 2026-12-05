"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useAttempt } from "@/components/leave/apply-form";
import { useSettingsErrors } from "@/components/leave/settings-errors";
import { FORM_TEXT } from "@/components/people/text";
import { ErrorSummary, FormActions } from "@/components/ui/form";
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
};

/** The add and edit holiday form. The server checks every value. */
export function HolidayForm({
  mode,
  action,
  initial = {},
  thisYear,
}: Props) {
  const [state, formAction] = useActionState(action, {
    values: initial,
    fieldErrors: {},
  });
  const attempt = useAttempt(state);
  const { onSubmit, status, problems } = useSettingsErrors(state, { holidayDate: "holiday_date_required", name: "holiday_name_required" });

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate>
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary messages={problems} title={problems.length > 1 ? FORM_TEXT.checkFields : undefined} answer={state} />
        <Fields key={attempt} state={state} thisYear={thisYear} status={status} />
        {mode === "edit" ? (
          <Text as="p">{HOLIDAY_FORM_TEXT.editNote}</Text>
        ) : null}
        <FormActions
          submitLabel={mode === "add" ? HOLIDAY_FORM_TEXT.addSubmit : HOLIDAY_FORM_TEXT.editSubmit}
          pendingLabel="Saving…"
          cancelLabel={HOLIDAY_FORM_TEXT.cancel}
        />
      </VStack>
    </form>
  );
}

function Fields({
  state,
  thisYear,
  status,
}: {
  state: SettingsFormState;
  thisYear: number;
  status: (field: SettingsField) => { type: "error"; message: string } | undefined;
}) {
  const [values, setValues] = useState(state.values);

  const set = (field: SettingsField) => (next: string) =>
    setValues((current) => ({ ...current, [field]: next }));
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
