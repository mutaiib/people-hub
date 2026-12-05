"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useSettingsErrors } from "@/components/leave/settings-errors";
import { PENDING_TEXT } from "@/components/leave/text";
import { Switch } from "@/components/ui/switch";
import { FormActions, useAnswerCount } from "@/components/ui/form";
import { ALLOCATION_TEXT } from "@/components/leave/settings-text";
import type { SettingsField } from "@/lib/domain/leave-settings";

type Props = {
  action: (previous: SettingsFormState, formData: FormData) => Promise<SettingsFormState>;
  leaveTypes: { id: string; name: string }[];
  thisYear: number;
  nextYear: number;
  /** The year the address asks for (`?year=`): the Year switch writes it and the form posts it. */
  year: number;
  /** Left out on the Allocations tab, which has no page to go back to. */
};

/** "Set days for everyone". The server checks every value. */
export function AllocationForm({ action, leaveTypes, thisYear, nextYear, year }: Props) {
  const [state, formAction] = useActionState(action, {
    values: { year: String(thisYear) },
    fieldErrors: {},
  });
  const attempt = useAnswerCount(state);
  const { onSubmit, onChange, edit, status, problems, answer } = useSettingsErrors(state, { leaveTypeId: "alloc_type_required", days: "alloc_days_required" }, { leaveTypeId: ALLOCATION_TEXT.leaveType, year: ALLOCATION_TEXT.year, days: ALLOCATION_TEXT.days });

  return (
    <form action={formAction} onSubmit={onSubmit} onChange={onChange} noValidate>
      <VStack gap={4} maxWidth={560}>
        <Fields key={attempt} state={state} leaveTypes={leaveTypes} years={[thisYear, nextYear]} year={year} status={status} edit={edit} />
        <Text as="p">{ALLOCATION_TEXT.note}</Text>
        <FormActions submitLabel={ALLOCATION_TEXT.submit} pendingLabel={PENDING_TEXT.save} problems={problems} answer={answer} />
      </VStack>
    </form>
  );
}

type FieldsProps = {
  state: SettingsFormState;
  leaveTypes: Props["leaveTypes"];
  years: number[];
  year: number;
  status: (field: SettingsField) => { type: "error"; message: string } | undefined;
};

function Fields({ state, leaveTypes, years, year, status, edit }: FieldsProps & { edit: (field: string, value: string) => void }) {
  const [values, setValues] = useState(state.values);

  const value = (field: SettingsField) => values[field] ?? "";
  const set = (field: SettingsField) => (next: string) => {
    setValues((current) => ({ ...current, [field]: next }));
    edit(field, next);
  };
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
      <div className="flex flex-col gap-2">
        <Text weight="semibold">{ALLOCATION_TEXT.year}</Text>
        <div>
          <Switch
            label={ALLOCATION_TEXT.year}
            param="year"
            defaultValue={String(years[0])}
            value={String(year)}
            size="sm"
            choices={years.map((y) => ({ value: String(y), label: String(y) }))}
          />
        </div>
        <input type="hidden" name="year" value={year} />
      </div>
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
