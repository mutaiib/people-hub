"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { COMMON_TEXT, EXIT_TEXT, FIELD_TEXT, messageText } from "@/components/people/text";
import { FormActions, useAnswerCount } from "@/components/ui/form";
import { PersonPicker } from "@/components/ui/person-picker";
import type { FieldName } from "@/lib/domain/employee-input";
import type { Role } from "@/lib/types";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** Who may be chosen: everyone who works here but the person leaving and the people who move. */
  choices: { id: string; fullName: string; jobTitle: string; role: Role }[];
  /** How many people move. */
  count: number;
  cancelHref: string;
};

/**
 * Move every direct report of the person leaving to one new manager, in one step (006 Story 10
 * check 7; ER-4). The server checks the choice again; this form decides nothing.
 */
export function MoveReportsForm({ action, choices, count, cancelHref }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAnswerCount(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={3} maxWidth={560}>
        <ManagerField key={attempt} state={state} choices={choices} />
        <FormActions
          submitLabel={EXIT_TEXT.moveSubmit(count)}
          pendingLabel="Moving…"
          cancelLabel={COMMON_TEXT.cancel}
          cancelHref={cancelHref}
          problems={formProblems(state)}
          answer={state}
        />
      </VStack>
    </form>
  );
}

function ManagerField({ state, choices }: Pick<Props, "choices"> & { state: FormState }) {
  const [managerId, setManagerId] = useState(state.values.managerId ?? "");
  const error = state.fieldErrors.managerId;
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
      onChange={setManagerId}
      status={error ? { type: "error", message: messageText(error, state.names?.[error]) } : undefined}
      width="100%"
    />
  );
}
