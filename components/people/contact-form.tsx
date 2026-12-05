"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { FormActions, useAnswerCount } from "@/components/ui/form";
import { COMMON_TEXT, FIELD_TEXT, messageText } from "@/components/people/text";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  initial: FormState["values"];
  /** The button's words. "Save changes" when not given. */
  submitLabel?: string;
  /** Inside a dialog: a secondary Cancel closes it. */
  inDialog?: boolean;
};

/** A person's own phone and emergency contact. The server checks every value. */
export function ContactForm({ action, initial, submitLabel = COMMON_TEXT.saveChanges, inDialog = false }: Props) {
  const [state, formAction] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAnswerCount(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={3} maxWidth={560}>
        <Fields key={attempt} state={state} />
        {inDialog ? (
          <FormActions submitLabel={submitLabel} pendingLabel="Saving…" problems={formProblems(state)} answer={state} cancelLabel={COMMON_TEXT.cancel} closesDialog />
        ) : (
          <FormActions submitLabel={submitLabel} pendingLabel="Saving…" problems={formProblems(state)} answer={state} />
        )}
      </VStack>
    </form>
  );
}

function Fields({ state }: { state: FormState }) {
  const [values, setValues] = useState(state.values);

  const text = (field: "phone" | "emergencyContact") => {
    const key = state.fieldErrors[field];
    return {
      htmlName: field,
      value: values[field] ?? "",
      onChange: (next: string) => setValues((current) => ({ ...current, [field]: next })),
      status: key ? { type: "error" as const, message: messageText(key, state.names?.[key]) } : undefined,
    };
  };

  return (
    <FormLayout>
      <TextInput label={FIELD_TEXT.phone} {...text("phone")} />
      <TextInput
        label={FIELD_TEXT.emergencyContact}
        description={FIELD_TEXT.emergencyContactHelp}
        {...text("emergencyContact")}
      />
    </FormLayout>
  );
}
