"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { LeaveErrorSummary, useAttempt } from "@/components/leave/apply-form";
import { messageText } from "@/components/leave/text";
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
  const [state, formAction, isPending] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Fields key={attempt} mode={mode} state={state} />
        {mode === "edit" ? <Text as="p">{TYPE_FORM_TEXT.editNote}</Text> : null}
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            label={mode === "add" ? TYPE_FORM_TEXT.addSubmit : TYPE_FORM_TEXT.editSubmit}
            type="submit"
            variant="primary"
            isLoading={isPending}
          />
          <Link href={cancelHref} isStandalone hasUnderline>
            {TYPE_FORM_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}

function Fields({ mode, state }: { mode: Props["mode"]; state: SettingsFormState }) {
  const [values, setValues] = useState(state.values);

  const value = (field: SettingsField | "isActive") => values[field] ?? "";
  const set = (field: SettingsField | "isActive") => (next: string) =>
    setValues((current) => ({ ...current, [field]: next }));
  const status = (field: SettingsField) => {
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.details) } : undefined;
  };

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
