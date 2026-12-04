"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { ADD_TEXT, COMMON_TEXT, FIELD_TEXT, FORM_TEXT, messageText } from "@/components/people/text";
import type { FieldName } from "@/lib/domain/employee-input";

type Values = Partial<Record<FieldName, string>>;

// DateInput passes `name` on to its input, but its props type leaves form attributes out.
const JOIN_DATE_NAME = { name: "joinDate" satisfies FieldName };

type Props = {
  mode: "add" | "edit";
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  departments: { id: string; name: string }[];
  managers: { id: string; fullName: string; jobTitle: string }[];
  initial?: Values;
  cancelHref: string;
};

/** The add and edit employee form. The server checks every value; the browser checks nothing. */
export function EmployeeForm({ mode, action, departments, managers, initial = {}, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: initial, fieldErrors: {} });

  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary state={state} />
        <Fields key={attempt} mode={mode} state={state} departments={departments} managers={managers} />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            label={mode === "add" ? ADD_TEXT.submit : COMMON_TEXT.saveChanges}
            type="submit"
            variant="primary"
            isLoading={isPending}
          />
          <Link href={cancelHref} isStandalone hasUnderline>
            {COMMON_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}

/** Counts the action's answers. Used as a key, so the fields start again from the returned values. */
export function useAttempt(state: FormState): number {
  const [seen, setSeen] = useState(state);
  const [attempt, setAttempt] = useState(0);
  if (seen !== state) {
    setSeen(state);
    setAttempt(attempt + 1);
  }
  return attempt;
}

/** The messages above a form. Focus moves here each time the action answers with errors. */
export function ErrorSummary({ state }: { state: FormState }) {
  const hasFieldErrors = Object.keys(state.fieldErrors).length > 0;
  const hasErrors = hasFieldErrors || state.formError !== undefined;

  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hasErrors) summary.current?.focus();
  }, [state, hasErrors]);

  if (!hasErrors) return null;
  return (
    <div ref={summary} tabIndex={-1}>
      <VStack gap={2}>
        {hasFieldErrors ? <Banner status="error" role="alert" title={FORM_TEXT.checkFields} /> : null}
        {state.formError ? (
          <Banner status="error" role="alert" title={messageText(state.formError, state.names?.[state.formError])} />
        ) : null}
      </VStack>
    </div>
  );
}

type FieldsProps = Pick<Props, "mode" | "departments" | "managers"> & { state: FormState };

function Fields({ mode, state, departments, managers }: FieldsProps) {
  const [values, setValues] = useState<Values>(state.values);

  const value = (field: FieldName) => values[field] ?? "";
  const set = (field: FieldName) => (next: string) => setValues((current) => ({ ...current, [field]: next }));
  const status = (field: FieldName) => {
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.names?.[key]) } : undefined;
  };
  const text = (field: FieldName) => ({
    htmlName: field,
    value: value(field),
    onChange: set(field),
    status: status(field),
  });
  const select = (field: FieldName) => ({
    htmlName: field,
    value: value(field),
    onChange: (next: string) => set(field)(next),
    status: status(field),
    width: "100%",
  });

  return (
    <VStack gap={4}>
      <FormLayout defaultOptionality="required">
        <TextInput label={FIELD_TEXT.fullName} {...text("fullName")} />
        <TextInput label={FIELD_TEXT.workEmail} type="email" {...text("workEmail")} />
        <TextInput label={FIELD_TEXT.jobTitle} {...text("jobTitle")} />
        <Selector
          label={FIELD_TEXT.department}
          options={[
            { value: "", label: FIELD_TEXT.chooseDepartment },
            ...departments.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          {...select("departmentId")}
        />
        <Selector
          label={FIELD_TEXT.manager}
          description={FIELD_TEXT.managerHelp}
          options={[
            { value: "", label: FIELD_TEXT.chooseManager },
            { value: "none", label: FIELD_TEXT.noManagerOption },
            ...managers.map(({ id, fullName, jobTitle }) => ({
              value: id,
              label: FIELD_TEXT.managerOption(fullName, jobTitle),
            })),
          ]}
          {...select("managerId")}
        />
        <Selector
          label={FIELD_TEXT.role}
          options={[{ value: "", label: FIELD_TEXT.chooseRole }, ...FIELD_TEXT.roleOptions]}
          {...select("role")}
        />
        {/* The browser's own date field, so no wording but ours shows. */}
        <DateInput
          label={FIELD_TEXT.joinDate}
          {...JOIN_DATE_NAME}
          presentation="native"
          placeholder=""
          value={(value("joinDate") || undefined) as ISODateString | undefined}
          onChange={(next) => set("joinDate")(next ?? "")}
          status={status("joinDate")}
        />
      </FormLayout>
      {mode === "edit" ? (
        <FormLayout>
          <TextInput label={FIELD_TEXT.phone} {...text("phone")} />
          <TextInput
            label={FIELD_TEXT.emergencyContact}
            description={FIELD_TEXT.emergencyContactHelp}
            {...text("emergencyContact")}
          />
        </FormLayout>
      ) : null}
    </VStack>
  );
}
