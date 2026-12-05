"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useSettingsErrors } from "@/components/leave/settings-errors";
import { PENDING_TEXT } from "@/components/leave/text";
import { FormActions, useAnswerCount } from "@/components/ui/form";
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
  const attempt = useAnswerCount(state);
  const { onSubmit, onChange, edit, status, problems, answer } = useSettingsErrors(state, { holidayDate: "holiday_date_required", name: "holiday_name_required" }, { holidayDate: HOLIDAY_FORM_TEXT.date, name: HOLIDAY_FORM_TEXT.name });

  return (
    <form action={formAction} onSubmit={onSubmit} onChange={onChange} noValidate>
      <VStack gap={4} maxWidth={560}>
        <Fields key={attempt} state={state} thisYear={thisYear} status={status} edit={edit} />
        {mode === "edit" ? (
          <Text as="p">{HOLIDAY_FORM_TEXT.editNote}</Text>
        ) : null}
        <FormActions
          submitLabel={mode === "add" ? HOLIDAY_FORM_TEXT.addSubmit : HOLIDAY_FORM_TEXT.editSubmit}
          pendingLabel={PENDING_TEXT.save}
          cancelLabel={HOLIDAY_FORM_TEXT.cancel}
          closesDialog
          problems={problems}
          answer={answer}
        />
      </VStack>
    </form>
  );
}

function Fields({
  state,
  thisYear,
  status,
  edit,
}: {
  state: SettingsFormState;
  thisYear: number;
  status: (field: SettingsField) => { type: "error"; message: string } | undefined;
  edit: (field: string, value: string) => void;
}) {
  const [values, setValues] = useState(state.values);

  const set = (field: SettingsField) => (next: string) => {
    setValues((current) => ({ ...current, [field]: next }));
    edit(field, next);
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
