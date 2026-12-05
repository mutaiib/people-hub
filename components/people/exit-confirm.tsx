"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { DateField } from "@/components/ui/date-field";
import { ErrorSummary, FormActions, useAnswerCount } from "@/components/ui/form";
import { COMMON_TEXT, EXIT_REASON_LABELS, EXIT_TEXT, messageText } from "@/components/people/text";
import type { FieldName } from "@/lib/domain/employee-input";
import { EXIT_REASONS } from "@/lib/domain/exit-input";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** The person's first name, for the confirmation text. */
  first: string;
  cancelHref: string;
  /** The company's date, YYYY-MM-DD: the last working day starts here and can't be later. */
  today: string;
  /** The person's join date, YYYY-MM-DD: the last working day can't be earlier. */
  joinDate: string;
};

/**
 * The exit form: why they are leaving, the last working day and an optional note, then the "are you
 * sure" step (006 Story 11 check 36). The server checks every value and decides again whether the
 * exit may happen; the calendar only stops days the server would refuse.
 */
export function ExitConfirm({ action, first, cancelHref, today, joinDate }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAnswerCount(state);

  // The action refused because of how the person's record stands now. Pressing the button again would
  // only repeat that, so the message is all that is left (amendment B7). The page already has the way
  // back at the top (amendment B8).
  if (state.formError === "exit_has_reports" || state.formError === "already_exited") {
    return (
      <VStack gap={3} maxWidth={560}>
        <ErrorSummary message={messageText(state.formError, state.names?.[state.formError])} answer={state} />
      </VStack>
    );
  }

  return (
    <form action={formAction} noValidate>
      <VStack gap={0}>
        <ExitFields key={attempt} state={state} today={today} joinDate={joinDate} />
        <span className="mb-6 block">
          <Text as="p">{EXIT_TEXT.explanation(first)}</Text>
        </span>
        <FormActions
          submitLabel={EXIT_TEXT.submit}
          pendingLabel="Exiting…"
          cancelLabel={COMMON_TEXT.cancel}
          cancelHref={cancelHref}
          variant="destructive"
          problems={formProblems(state)}
          answer={state}
        />
      </VStack>
    </form>
  );
}

function ExitFields({ state, today, joinDate }: { state: FormState; today: string; joinDate: string }) {
  const [reason, setReason] = useState(state.values.exitReason ?? "");
  const [lastDay, setLastDay] = useState(state.values.lastDay || today);
  const [note, setNote] = useState(state.values.exitNote ?? "");

  const status = (field: FieldName) => {
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.names?.[key]) } : undefined;
  };

  return (
    <FormLayout>
        <RadioList
          label={EXIT_TEXT.reasonLabel}
          htmlName={"exitReason" satisfies FieldName}
          value={reason}
          onChange={setReason}
          status={status("exitReason")}
        >
          {EXIT_REASONS.map((value) => (
            <RadioListItem key={value} value={value} label={EXIT_REASON_LABELS[value]} />
          ))}
        </RadioList>
        <DateField
          label={EXIT_TEXT.lastDayLabel}
          description={EXIT_TEXT.lastDayHelp}
          name={"lastDay" satisfies FieldName}
          value={lastDay}
          onChange={setLastDay}
          min={joinDate}
          max={today}
          status={status("lastDay")}
        />
        <TextArea
          label={EXIT_TEXT.noteLabel}
          htmlName={"exitNote" satisfies FieldName}
          value={note}
          onChange={setNote}
          status={status("exitNote")}
          rows={3}
        />
    </FormLayout>
  );
}
