"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useSettingsErrors } from "@/components/leave/settings-errors";
import { PENDING_TEXT } from "@/components/leave/text";
import { FormActions, useAnswerCount } from "@/components/ui/form";
import { TYPE_FORM_TEXT } from "@/components/leave/settings-text";
import type { SettingsField } from "@/lib/domain/leave-settings";

type Props = {
  mode: "add" | "edit";
  action: (previous: SettingsFormState, formData: FormData) => Promise<SettingsFormState>;
  initial?: SettingsFormState["values"];
  cancelHref: string;
};

/** The add and edit leave type form. The server checks every value. */
export function LeaveTypeForm({ mode, action, initial = {}, cancelHref }: Props) {
  const [state, formAction] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAnswerCount(state);
  const { onSubmit, onChange, status, problems, answer } = useSettingsErrors(state, { name: "type_name_required", isPaid: "paid_required" }, { name: TYPE_FORM_TEXT.name, daysPerYear: TYPE_FORM_TEXT.daysPerYearName, isPaid: TYPE_FORM_TEXT.paidLegend });

  return (
    <form action={formAction} onSubmit={onSubmit} onChange={onChange} noValidate>
      <VStack gap={4} maxWidth={560}>
        <Fields key={attempt} mode={mode} state={state} status={status} />
        {mode === "edit" ? <Text as="p">{TYPE_FORM_TEXT.editNote}</Text> : null}
        <FormActions
          submitLabel={mode === "add" ? TYPE_FORM_TEXT.addSubmit : TYPE_FORM_TEXT.editSubmit}
          pendingLabel={PENDING_TEXT.save}
          cancelLabel={TYPE_FORM_TEXT.cancel}
          problems={problems}
          answer={answer}
          cancelHref={cancelHref}
        />
      </VStack>
    </form>
  );
}

function Fields({ mode, state, status }: { mode: Props["mode"]; state: SettingsFormState; status: (field: SettingsField) => { type: "error"; message: string } | undefined }) {
  const [values, setValues] = useState(state.values);

  const value = (field: SettingsField | "isActive") => values[field] ?? "";
  const set = (field: SettingsField | "isActive") => (next: string) =>
    setValues((current) => ({ ...current, [field]: next }));
  return (
    <VStack gap={4}>
      <FormLayout defaultOptionality="required">
        <TextInput
          label={TYPE_FORM_TEXT.name}
          htmlName="name"
          value={value("name")}
          onChange={set("name")}
          status={status("name")}
        />
      </FormLayout>
      <FormLayout>
        <TextInput
          label={TYPE_FORM_TEXT.daysPerYear}
          description={TYPE_FORM_TEXT.daysPerYearHelp}
          htmlName="daysPerYear"
          inputMode="decimal"
          value={value("daysPerYear")}
          onChange={set("daysPerYear")}
          status={status("daysPerYear")}
        />
      </FormLayout>
      <FormLayout defaultOptionality="required">
        <RadioList
          label={TYPE_FORM_TEXT.paidLegend}
          htmlName="isPaid"
          value={value("isPaid")}
          onChange={set("isPaid")}
          status={status("isPaid")}
        >
          <RadioListItem label={TYPE_FORM_TEXT.paid} value="paid" />
          <RadioListItem label={TYPE_FORM_TEXT.unpaid} value="unpaid" />
        </RadioList>
      </FormLayout>
      {mode === "edit" ? (
        <CheckboxInput
          label={TYPE_FORM_TEXT.active}
          description={TYPE_FORM_TEXT.activeHelp}
          htmlName="isActive"
          value={value("isActive") === "on"}
          onChange={(checked) => set("isActive")(checked ? "on" : "")}
        />
      ) : null}
    </VStack>
  );
}
