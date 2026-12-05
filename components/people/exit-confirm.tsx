"use client";

import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { DateField } from "@/components/ui/date-field";
import { formatDate } from "@/components/ui/format";
import { ErrorSummary, FormActions, missingFields, useAnswerCount, useFixing } from "@/components/ui/form";
import { COMMON_TEXT, EXIT_REASON_LABELS, EXIT_TEXT, messageText } from "@/components/people/text";
import type { FieldName } from "@/lib/domain/employee-input";
import { EXIT_REASONS } from "@/lib/domain/exit-input";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** The person's first name, for the confirmation text. */
  first: string;
  /** The person's full name, for the confirm dialog's title. */
  fullName: string;
  cancelHref: string;
  /** The company's date, YYYY-MM-DD: the last working day can't be later. */
  today: string;
  /** Where the last working day starts: the last working day on or before today (006 Story 12 check 24). */
  defaultDay: string;
  /** The person's join date, YYYY-MM-DD: the last working day can't be earlier. */
  joinDate: string;
};

/** The browser's own check before the dialog: the same words the server uses. The server checks again. */
function exitGaps(values: FormData): Record<string, string> {
  const found = missingFields(values, { exitReason: messageText("exit_reason_required") });
  if (values.get("exitReason") === "other" && String(values.get("exitNote") ?? "").trim() === "") found.exitNote = messageText("exit_note_required");
  return found;
}

/**
 * The exit form: why they are leaving, the last working day and an optional note. Exit employee
 * first opens a dialog, "Exit Arjun Mehta on Fri 4 Dec?", that says what happens, with Cancel
 * focused first and Exit in the danger colour (006 Story 11 check 36, Story 12 check 24). Only its
 * Exit sends the form. The server checks every value and decides again whether the exit may
 * happen; the calendar only stops days the server would refuse.
 */
export function ExitConfirm({ action, first, fullName, cancelHref, today, defaultDay, joinDate }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAnswerCount(state);
  const form = useRef<HTMLFormElement>(null);
  const confirmed = useRef(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [gaps, setGaps] = useState<Record<string, string>>({});
  const answer = Object.keys(gaps).length > 0 ? gaps : state;
  const fixing = useFixing(answer);
  // The action answered (a refusal): the dialog closes, so the problems by the fields show.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setAsking(null);
  }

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

  // Send from the dialog's Exit only. Exit employee checks the gaps, then asks.
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (confirmed.current) {
      confirmed.current = false;
      return;
    }
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const found = exitGaps(values);
    setGaps(found);
    if (Object.keys(found).length === 0) setAsking(String(values.get("lastDay") ?? ""));
  };

  const problems = fixing.open(Object.keys(gaps).length > 0 ? formProblems(state, gaps) : formProblems(state));

  return (
    <form ref={form} action={formAction} onSubmit={onSubmit} onChange={fixing.onChange} noValidate>
      <VStack gap={0}>
        <ExitFields key={attempt} state={state} gaps={gaps} today={today} defaultDay={defaultDay} joinDate={joinDate} fixing={fixing} />
        <span className="mb-6 block">
          <Text as="p">{EXIT_TEXT.explanation(first)}</Text>
        </span>
        <FormActions
          submitLabel={EXIT_TEXT.submit}
          pendingLabel="Exiting…"
          cancelLabel={COMMON_TEXT.cancel}
          cancelHref={cancelHref}
          variant="destructive"
          problems={problems}
          answer={answer}
        />
      </VStack>
      <AlertDialog
        isOpen={asking !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setAsking(null);
        }}
        title={EXIT_TEXT.confirmTitle(fullName, asking ? formatDate(asking) : "")}
        description={EXIT_TEXT.confirmWhat(first)}
        cancelLabel={COMMON_TEXT.cancel}
        actionLabel={EXIT_TEXT.confirmAction(first)}
        actionVariant="destructive"
        isActionLoading={isPending}
        onAction={() => {
          confirmed.current = true;
          form.current?.requestSubmit();
        }}
      />
    </form>
  );
}

function ExitFields({
  state,
  gaps,
  today,
  defaultDay,
  joinDate,
  fixing,
}: {
  state: FormState;
  gaps: Record<string, string>;
  today: string;
  defaultDay: string;
  joinDate: string;
  fixing: ReturnType<typeof useFixing>;
}) {
  const [reason, setReason] = useState(state.values.exitReason ?? "");
  const [lastDay, setLastDay] = useState(state.values.lastDay || defaultDay);
  const [note, setNote] = useState(state.values.exitNote ?? "");

  const status = (field: FieldName) => {
    if (fixing.isFixed(field)) return undefined;
    if (gaps[field]) return { type: "error" as const, message: gaps[field] };
    const key = state.fieldErrors[field];
    return key ? { type: "error" as const, message: messageText(key, state.names?.[key]) } : undefined;
  };

  return (
    <FormLayout>
        <RadioList
          label={EXIT_TEXT.reasonLabel}
          htmlName={"exitReason" satisfies FieldName}
          value={reason}
          onChange={(next: string) => {
            setReason(next);
            fixing.edit("exitReason", next);
          }}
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
          onChange={(next: string) => {
            setLastDay(next);
            fixing.edit("lastDay", next);
          }}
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
