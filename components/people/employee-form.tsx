"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { InlineBanner } from "@/components/ui/banner";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import {
  ADD_TEXT,
  COMMON_TEXT,
  FIELD_TEXT,
  FORM_TEXT,
  messageText,
} from "@/components/people/text";
import { FormButtons } from "@/components/people/form-buttons";
import { DateField } from "@/components/ui/date-field";
import { PersonPicker } from "@/components/ui/person-picker";
import { isCalendarDate } from "@/lib/domain/dates";
import { NO_MANAGER, type FieldName } from "@/lib/domain/employee-input";
import { asksNewHireOrWorking } from "@/lib/domain/onboarding";
import type { Role } from "@/lib/types";

type Values = Partial<Record<FieldName, string>>;

type Props = {
  mode: "add" | "edit";
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  departments: { id: string; name: string }[];
  /** Everyone who may be chosen. `role` lets the form say first that an Employee will become a Manager. */
  managers: { id: string; fullName: string; jobTitle: string; role?: Role }[];
  initial?: Values;
  cancelHref: string;
  /** The company's date, YYYY-MM-DD. Add only: a join date more than 30 days before it asks new hire or already working here. */
  today?: string;
};

/** The add and edit employee form. The server checks every value; the browser checks nothing. */
export function EmployeeForm({
  mode,
  action,
  departments,
  managers,
  initial = {},
  cancelHref,
  today,
}: Props) {
  const [state, formAction, isPending] = useActionState(action, {
    values: initial,
    fieldErrors: {},
  });

  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={3} maxWidth={720}>
        <ErrorSummary state={state} />
        <Fields
          key={attempt}
          mode={mode}
          state={state}
          departments={departments}
          managers={managers}
          initialManagerId={initial.managerId ?? ""}
          today={today}
        />
        <FormButtons
          submitLabel={mode === "add" ? ADD_TEXT.submit : COMMON_TEXT.saveChanges}
          pendingLabel={mode === "add" ? "Adding…" : "Saving…"}
          isPending={isPending}
          cancelLabel={COMMON_TEXT.cancel}
          cancelHref={cancelHref}
        />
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
        {hasFieldErrors ? (
          <InlineBanner status="error" role="alert" title={FORM_TEXT.checkFields} />
        ) : null}
        {state.formError ? (
          <InlineBanner
            status="error"
            role="alert"
            title={messageText(state.formError, state.names?.[state.formError])}
          />
        ) : null}
      </VStack>
    </div>
  );
}

type FieldsProps = Pick<Props, "mode" | "departments" | "managers" | "today"> & {
  state: FormState;
  /** The manager the form opened with. Keeping them changes no one's role. */
  initialManagerId: string;
};

function Fields({ mode, state, departments, managers, initialManagerId, today }: FieldsProps) {
  const [values, setValues] = useState<Values>(state.values);

  const value = (field: FieldName) => values[field] ?? "";
  const set = (field: FieldName) => (next: string) =>
    setValues((current) => ({ ...current, [field]: next }));
  const status = (field: FieldName) => {
    const key = state.fieldErrors[field];
    return key
      ? {
          type: "error" as const,
          message: messageText(key, state.names?.[key]),
        }
      : undefined;
  };
  const text = (field: FieldName) => ({
    htmlName: field,
    value: value(field),
    onChange: set(field),
    status: status(field),
  });
  const select = (field: FieldName) => ({ ...text(field), width: "100%" });

  // An Employee picked as the new manager becomes a Manager on save: say so before then (ER-1).
  const picked = managers.find((m) => m.id === value("managerId"));
  const promoted = picked?.role === "employee" && picked.id !== initialManagerId ? picked : undefined;

  // The same rule the server uses (OB-1 red line): asked only for a join date over 30 days ago.
  const joinDate = value("joinDate").trim();
  const asksStart =
    mode === "add" && today !== undefined && isCalendarDate(joinDate) && asksNewHireOrWorking(joinDate, today);

  return (
    <VStack gap={3}>
      <FormLayout defaultOptionality="required">
       <Grid columns={{ minWidth: 280, max: 2 }} gap={3} align="start">
        <TextInput label={FIELD_TEXT.fullName} {...text("fullName")} />
        <TextInput
          label={FIELD_TEXT.workEmail}
          type="email"
          {...text("workEmail")}
        />
        <TextInput label={FIELD_TEXT.jobTitle} {...text("jobTitle")} />
        <Selector
          label={FIELD_TEXT.department}
          options={[
            { value: "", label: FIELD_TEXT.chooseDepartment },
            ...departments.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          {...select("departmentId")}
        />
        <PersonPicker
          label={FIELD_TEXT.manager}
          description={promoted ? FIELD_TEXT.promotionNote(promoted.fullName) : undefined}
          htmlName={"managerId" satisfies FieldName}
          leading={[
            { value: "", label: FIELD_TEXT.chooseManager },
            { value: NO_MANAGER, label: FIELD_TEXT.noManagerOption },
          ]}
          people={managers.map(({ id, fullName, jobTitle }) => ({
            id,
            label: FIELD_TEXT.managerOption(fullName, jobTitle),
          }))}
          value={value("managerId")}
          onChange={set("managerId")}
          status={status("managerId")}
          width="100%"
        />
        <Selector
          label={FIELD_TEXT.role}
          options={[
            { value: "", label: FIELD_TEXT.chooseRole },
            ...FIELD_TEXT.roleOptions,
          ]}
          {...select("role")}
        />
        <DateField
          label={FIELD_TEXT.joinDate}
          name={"joinDate" satisfies FieldName}
          value={value("joinDate")}
          onChange={set("joinDate")}
          min="1900-01-01"
          max="2100-12-31"
          status={status("joinDate")}
        />
        {asksStart ? (
          <RadioList
            label={ADD_TEXT.startAs.label}
            description={ADD_TEXT.startAs.help}
            htmlName={"startAs" satisfies FieldName}
            value={value("startAs")}
            onChange={set("startAs")}
            status={status("startAs")}
          >
            <RadioListItem
              value="new_hire"
              label={ADD_TEXT.startAs.newHire}
              description={ADD_TEXT.startAs.newHireHelp}
            />
            <RadioListItem
              value="working"
              label={ADD_TEXT.startAs.working}
              description={ADD_TEXT.startAs.workingHelp}
            />
          </RadioList>
        ) : null}
       </Grid>
      </FormLayout>
      {mode === "edit" ? (
        <FormLayout>
         <Grid columns={{ minWidth: 280, max: 2 }} gap={3} align="start">
          <TextInput label={FIELD_TEXT.phone} {...text("phone")} />
          <TextInput
            label={FIELD_TEXT.emergencyContact}
            description={FIELD_TEXT.emergencyContactHelp}
            {...text("emergencyContact")}
          />
         </Grid>
        </FormLayout>
      ) : null}
    </VStack>
  );
}
