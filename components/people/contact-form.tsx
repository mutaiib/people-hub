"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { FormErrors, useAttempt } from "@/components/people/employee-form";
import { FormActions } from "@/components/ui/form";
import { COMMON_TEXT, FIELD_TEXT, messageText } from "@/components/people/text";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  initial: FormState["values"];
  /** The button's words. "Save changes" when not given. */
  submitLabel?: string;
};

/** A person's own phone and emergency contact. The server checks every value. */
export function ContactForm({ action, initial, submitLabel = COMMON_TEXT.saveChanges }: Props) {
  const [state, formAction] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={3} maxWidth={560}>
        <FormErrors state={state} />
        <Fields key={attempt} state={state} />
        <FormActions
          submitLabel={submitLabel}
          pendingLabel="Saving…"
          cancelLabel={COMMON_TEXT.cancel}
        />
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
