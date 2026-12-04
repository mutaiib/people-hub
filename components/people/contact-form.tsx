"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { ErrorSummary, useAttempt } from "@/components/people/employee-form";
import { COMMON_TEXT, FIELD_TEXT, messageText } from "@/components/people/text";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  initial: FormState["values"];
  cancelHref: string;
};

/** A person's own phone and emergency contact. The server checks every value. */
export function ContactForm({ action, initial, cancelHref }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary state={state} />
        <Fields key={attempt} state={state} />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={COMMON_TEXT.saveChanges} type="submit" variant="primary" isLoading={isPending} />
          <Link href={cancelHref} isStandalone hasUnderline>
            {COMMON_TEXT.cancel}
          </Link>
        </HStack>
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
