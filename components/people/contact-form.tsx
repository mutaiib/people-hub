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
  /** The way back. My profile has none: the form sits on the page itself. */
  cancelHref?: string;
  /** The button's words. "Save changes" when not given. */
  submitLabel?: string;
  /** Where the save lands: My profile, or the profile when not given. */
  from?: "my_profile";
};

/** A person's own phone and emergency contact. The server checks every value. */
export function ContactForm({ action, initial, cancelHref, submitLabel = COMMON_TEXT.saveChanges, from }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: initial, fieldErrors: {} });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      {from ? <input type="hidden" name="from" value={from} /> : null}
      <VStack gap={4} maxWidth={560}>
        <ErrorSummary state={state} />
        <Fields key={attempt} state={state} />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={submitLabel} type="submit" variant="primary" isLoading={isPending} />
          {cancelHref ? (
            <Link href={cancelHref} isStandalone hasUnderline>
              {COMMON_TEXT.cancel}
            </Link>
          ) : null}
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
