"use client";

import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { COMMON_TEXT, EXIT_TEXT, FIELD_TEXT, messageText } from "@/components/people/text";
import { FormActions, useAnswerCount, useFixing } from "@/components/ui/form";
import { PersonPicker } from "@/components/ui/person-picker";
import type { FieldName } from "@/lib/domain/employee-input";
import type { Role } from "@/lib/types";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** Who may be chosen: everyone who works here but the person leaving and the people who move. */
  choices: { id: string; fullName: string; jobTitle: string; role: Role }[];
  /** The full names of the people who move, for the confirm. */
  people: string[];
  cancelHref: string;
};

/**
 * Move every direct report of the person leaving to one new manager, in one step (006 Story 10
 * check 7; ER-4). Move all first opens a dialog, "Move 8 people to Meera Iyer?", naming each person;
 * only its Move sends the form (Story 12 check 14). The server checks the choice again; this form
 * decides nothing.
 */
export function MoveReportsForm({ action, choices, people, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAnswerCount(state);
  const confirmed = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [gap, setGap] = useState<Record<string, string>>({});
  const answer = Object.keys(gap).length > 0 ? gap : state;
  const fixing = useFixing(answer);
  // The action answered (a refusal): the dialog closes, so the problem by the picker shows.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setAsking(null);
  }
  const count = people.length;

  // Send from the dialog's Move only. Move all checks a manager is chosen, then asks.
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (confirmed.current) {
      confirmed.current = false;
      return;
    }
    event.preventDefault();
    const chosen = choices.find((choice) => choice.id === new FormData(event.currentTarget).get("managerId"));
    setGap(chosen ? {} : { managerId: messageText("move_manager_required") });
    if (chosen) setAsking(chosen.fullName);
  };

  return (
    <form ref={form} action={formAction} onSubmit={onSubmit} noValidate>
      <VStack gap={3} maxWidth={560}>
        <ManagerField key={attempt} state={state} gap={gap.managerId} choices={choices} fixing={fixing} />
        <FormActions
          submitLabel={EXIT_TEXT.moveSubmit(count)}
          pendingLabel="Moving…"
          cancelLabel={COMMON_TEXT.cancel}
          cancelHref={cancelHref}
          problems={fixing.open(formProblems(state, gap))}
          answer={answer}
        />
      </VStack>
      <AlertDialog
        isOpen={asking !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setAsking(null);
        }}
        title={EXIT_TEXT.moveConfirmTitle(count, asking ?? "")}
        description={EXIT_TEXT.moveConfirmWhat(people, asking ?? "")}
        cancelLabel={COMMON_TEXT.cancel}
        actionLabel={EXIT_TEXT.moveConfirmAction(count)}
        actionVariant="primary"
        isActionLoading={isPending}
        onAction={() => {
          confirmed.current = true;
          form.current?.requestSubmit();
        }}
      />
    </form>
  );
}

function ManagerField({
  state,
  gap,
  choices,
  fixing,
}: Pick<Props, "choices"> & { state: FormState; gap?: string; fixing: ReturnType<typeof useFixing> }) {
  const [managerId, setManagerId] = useState(state.values.managerId ?? "");
  const key = state.fieldErrors.managerId;
  const error = fixing.isFixed("managerId") ? undefined : (gap ?? (key ? messageText(key, state.names?.[key]) : undefined));
  // An Employee picked becomes a Manager with the move: say so first (ER-1 red line).
  const picked = choices.find((choice) => choice.id === managerId);

  return (
    <PersonPicker
      label={EXIT_TEXT.moveLabel}
      description={picked?.role === "employee" ? FIELD_TEXT.promotionNote(picked.fullName) : EXIT_TEXT.moveHelp}
      htmlName={"managerId" satisfies FieldName}
      placeholder={FIELD_TEXT.chooseManager}
      leading={[{ value: "", label: FIELD_TEXT.chooseManager }]}
      people={choices.map(({ id, fullName, jobTitle }) => ({ id, label: FIELD_TEXT.managerOption(fullName, jobTitle) }))}
      value={managerId}
      onChange={(next: string) => {
        setManagerId(next);
        fixing.edit("managerId", next);
      }}
      status={error ? { type: "error", message: error } : undefined}
      width="100%"
    />
  );
}
