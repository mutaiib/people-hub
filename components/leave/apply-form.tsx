"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ApplyFormState } from "@/app/(app)/my-leave/actions";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { APPLY_TEXT, messageText, workingDaysLine, type MessageDetails } from "@/components/leave/text";
import { formatDate } from "@/components/ui/format";
import { FORM_TEXT } from "@/components/people/text";
import { isCalendarDate } from "@/lib/domain/dates";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { LeaveField, LeaveMessageKey } from "@/lib/domain/leave-input";

// DateInput passes `name` on to its input, but its props type leaves form attributes out.
const START_DATE_NAME = { name: "startDate" satisfies LeaveField };
const END_DATE_NAME = { name: "endDate" satisfies LeaveField };

type Props = {
  action: (previous: ApplyFormState, formData: FormData) => Promise<ApplyFormState>;
  leaveTypes: { id: string; name: string; available: number | null }[];
  /** Holiday dates of this year and next. */
  holidays: string[];
  cancelHref: string;
};

/** The apply form. The server checks every value; the count here is only a preview. */
export function ApplyForm({ action, leaveTypes, holidays, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Fields key={attempt} state={state} leaveTypes={leaveTypes} holidays={holidays} />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={APPLY_TEXT.submit} type="submit" variant="primary" isLoading={isPending} />
          <Link href={cancelHref} isStandalone hasUnderline>
            {APPLY_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}

/** Counts the action's answers. Used as a key, so the fields start again from the returned values. */
export function useAttempt(state: object): number {
  const [seen, setSeen] = useState(state);
  const [attempt, setAttempt] = useState(0);
  if (seen !== state) {
    setSeen(state);
    setAttempt(attempt + 1);
  }
  return attempt;
}

type ErrorState = {
  fieldErrors?: Partial<Record<string, LeaveMessageKey>>;
  formError?: LeaveMessageKey;
  details?: MessageDetails;
};

/** The messages above a leave form. Focus moves here each time the action answers with errors. */
export function LeaveErrorSummary({ state }: { state: ErrorState }) {
  const hasFieldErrors = Object.keys(state.fieldErrors ?? {}).length > 0;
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
          <Banner status="error" role="alert" title={messageText(state.formError, state.details)} />
        ) : null}
      </VStack>
    </div>
  );
}

type FieldsProps = Pick<Props, "leaveTypes" | "holidays"> & { state: ApplyFormState };

function Fields({ state, leaveTypes, holidays }: FieldsProps) {
  const [values, setValues] = useState(state.values);

  const value = (field: LeaveField) => values[field] ?? "";
  const set = (field: LeaveField) => (next: string) => setValues((current) => ({ ...current, [field]: next }));
  const status = (field: LeaveField) => {
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.details) } : undefined;
  };
  const date = (field: "startDate" | "endDate") => ({
    presentation: "native" as const,
    format: formatDate,
    placeholder: "",
    value: (value(field) || undefined) as ISODateString | undefined,
    onChange: (next: ISODateString | undefined) => set(field)(next ?? ""),
    status: status(field),
  });

  const halfDay = value("halfDay") === "on";
  const count = previewCount(value("startDate"), value("endDate"), halfDay, holidays);

  return (
    <VStack gap={4}>
      <FormLayout defaultOptionality="required">
        <Selector
          label={APPLY_TEXT.leaveType}
          htmlName={"leaveTypeId" satisfies LeaveField}
          options={[
            { value: "", label: APPLY_TEXT.chooseType },
            ...leaveTypes.map(({ id, name, available }) => ({ value: id, label: APPLY_TEXT.typeOption(name, available) })),
          ]}
          value={value("leaveTypeId")}
          onChange={set("leaveTypeId")}
          status={status("leaveTypeId")}
          width="100%"
        />
        <DateInput label={APPLY_TEXT.startDate} {...START_DATE_NAME} {...date("startDate")} />
        <DateInput
          label={APPLY_TEXT.endDate}
          description={APPLY_TEXT.endDateHelp}
          {...END_DATE_NAME}
          {...date("endDate")}
        />
      </FormLayout>
      {/* Always on the page, so a screen reader hears the count when it first appears. */}
      <div aria-live="polite">
        {count === null ? null : (
          <VStack gap={1}>
            <Text as="p">{workingDaysLine(count)}</Text>
            <Text as="p" type="supporting">
              {APPLY_TEXT.countHelp}
            </Text>
          </VStack>
        )}
      </div>
      <FormLayout>
        <CheckboxInput
          label={APPLY_TEXT.halfDay}
          description={APPLY_TEXT.halfDayHelp}
          htmlName={"halfDay" satisfies LeaveField}
          value={halfDay}
          onChange={(checked) => set("halfDay")(checked ? "on" : "")}
          status={status("halfDay")}
        />
        <TextArea
          label={APPLY_TEXT.reason}
          htmlName={"reason" satisfies LeaveField}
          value={value("reason")}
          onChange={set("reason")}
          status={status("reason")}
        />
      </FormLayout>
    </VStack>
  );
}

/**
 * The working days to show under the dates, or null until both are real dates. A native date field
 * passes through years such as 0002 while one is typed, so a span of many years is not counted: it
 * would stall the page, and the server refuses it anyway.
 */
function previewCount(start: string, end: string, halfDay: boolean, holidays: string[]): number | null {
  if (!isCalendarDate(start) || !isCalendarDate(end)) return null;
  if (Math.abs(yearOf(end) - yearOf(start)) > 1) return null;
  return countWorkingDays(start, end, halfDay, new Set(holidays));
}
