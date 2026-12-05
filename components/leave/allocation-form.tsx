"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useAttempt } from "@/components/leave/apply-form";
import { useSettingsErrors } from "@/components/leave/settings-errors";
import { FORM_TEXT } from "@/components/people/text";
import { ErrorSummary, FormActions } from "@/components/ui/form";
import { ALLOCATION_TEXT } from "@/components/leave/settings-text";
import type { SettingsField } from "@/lib/domain/leave-settings";

type Props = {
  action: (previous: SettingsFormState, formData: FormData) => Promise<SettingsFormState>;
  leaveTypes: { id: string; name: string }[];
  thisYear: number;
  nextYear: number;
  /** Left out on the Allocations tab, which has no page to go back to. */
  cancelHref?: string;
};

/** "Set days for everyone". The server checks every value. */
export function AllocationForm({ action, leaveTypes, thisYear, nextYear, cancelHref }: Props) {
  const [state, formAction] = useActionState(action, {
    values: { year: String(thisYear) },
    fieldErrors: {},
  });
  const attempt = useAttempt(state);
  const { onSubmit, status, problems } = useSettingsErrors(state, { leaveTypeId: "alloc_type_required", days: "alloc_days_required" });

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate>
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary messages={problems} title={problems.length > 1 ? FORM_TEXT.checkFields : undefined} answer={state} />
        <Fields key={attempt} state={state} leaveTypes={leaveTypes} years={[thisYear, nextYear]} status={status} />
        <Text as="p">{ALLOCATION_TEXT.note}</Text>
        <FormActions submitLabel={ALLOCATION_TEXT.submit} pendingLabel="Saving…" cancelLabel={ALLOCATION_TEXT.cancel} cancelHref={cancelHref} />
      </VStack>
    </form>
  );
}

type FieldsProps = {
  state: SettingsFormState;
  leaveTypes: Props["leaveTypes"];
  years: number[];
  status: (field: SettingsField) => { type: "error"; message: string } | undefined;
};

function Fields({ state, leaveTypes, years, status }: FieldsProps) {
  const [values, setValues] = useState(state.values);

  const value = (field: SettingsField) => values[field] ?? "";
  const set = (field: SettingsField) => (next: string) => setValues((current) => ({ ...current, [field]: next }));
  return (
    <FormLayout defaultOptionality="required">
      <Selector
        label={ALLOCATION_TEXT.leaveType}
        htmlName="leaveTypeId"
        options={[
          { value: "", label: ALLOCATION_TEXT.chooseType },
          ...leaveTypes.map(({ id, name }) => ({ value: id, label: name })),
        ]}
        value={value("leaveTypeId")}
        onChange={set("leaveTypeId")}
        status={status("leaveTypeId")}
        width="100%"
      />
      <RadioList
        label={ALLOCATION_TEXT.year}
        htmlName="year"
        value={value("year")}
        onChange={set("year")}
        status={status("year")}
      >
        {years.map((year) => (
          <RadioListItem key={year} label={String(year)} value={String(year)} />
        ))}
      </RadioList>
      <TextInput
        label={ALLOCATION_TEXT.days}
        description={ALLOCATION_TEXT.daysHelp}
        htmlName="days"
        inputMode="decimal"
        value={value("days")}
        onChange={set("days")}
        status={status("days")}
      />
    </FormLayout>
  );
}
