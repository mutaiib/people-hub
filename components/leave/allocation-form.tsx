"use client";

import { useActionState, useState } from "react";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { LeaveErrorSummary, useAttempt } from "@/components/leave/apply-form";
import { messageText } from "@/components/leave/text";
import { ALLOCATION_TEXT } from "@/components/leave/settings-text";
import type { SettingsField } from "@/lib/domain/leave-settings";

type Props = {
  action: (previous: SettingsFormState, formData: FormData) => Promise<SettingsFormState>;
  leaveTypes: { id: string; name: string }[];
  thisYear: number;
  nextYear: number;
  cancelHref: string;
};

/** "Set days for everyone". The server checks every value. */
export function AllocationForm({ action, leaveTypes, thisYear, nextYear, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, {
    values: { year: String(thisYear) },
    fieldErrors: {},
  });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Fields key={attempt} state={state} leaveTypes={leaveTypes} years={[thisYear, nextYear]} />
        <Text as="p">{ALLOCATION_TEXT.note}</Text>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={ALLOCATION_TEXT.submit} type="submit" variant="primary" isLoading={isPending} />
          <Link href={cancelHref} isStandalone hasUnderline>
            {ALLOCATION_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}

type FieldsProps = { state: SettingsFormState; leaveTypes: Props["leaveTypes"]; years: number[] };

function Fields({ state, leaveTypes, years }: FieldsProps) {
  const [values, setValues] = useState(state.values);

  const value = (field: SettingsField) => values[field] ?? "";
  const set = (field: SettingsField) => (next: string) => setValues((current) => ({ ...current, [field]: next }));
  const status = (field: SettingsField) => {
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.details) } : undefined;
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
