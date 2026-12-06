"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/people/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { formProblems } from "@/components/people/employee-form";
import { useToast } from "@astryxdesign/core/Toast";
import { useActionDialogClose } from "@/components/ui/action-dialog";
import { FormActions, useAnswerCount, useFixing, useRequiredCheck } from "@/components/ui/form";
import { COMMON_TEXT, CONTACT_TASK_TEXT, FIELD_TEXT, messageText, noticeText } from "@/components/people/text";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  initial: FormState["values"];
  /** The button's words. "Save changes" when not given. */
  submitLabel?: string;
  /** Inside a dialog: a secondary Cancel closes it. */
  inDialog?: boolean;
  /**
   * The new hire's own task is to add these (006 Story 12 check 31): both are marked as needed, the
   * form says so, and Save checks both are filled first. The server's rule is unchanged.
   */
  forTask?: boolean;
};

/** The words when both are needed to finish the task. */
const TASK_REQUIRED: Record<string, string> = {
  phone: CONTACT_TASK_TEXT.phoneNeeded,
  emergencyContact: CONTACT_TASK_TEXT.emergencyNeeded,
};

/** A person's own phone and emergency contact. The server checks every value. */
export function ContactForm({ action, initial, submitLabel = COMMON_TEXT.saveChanges, inDialog = false, forTask = false }: Props) {
  const showToast = useToast();
  const closeDialog = useActionDialogClose();
  // A save from the contact task stays on its page (check 40, T204): the answer carries the notice,
  // shown here as the app's usual toast, and the dialog closes. Both happen before the refreshed
  // page arrives, which may no longer hold this task's dialog. A save from My profile redirects.
  const [state, formAction] = useActionState(async (previous: FormState, formData: FormData) => {
    const next = await action(previous, formData);
    if (next?.saved) {
      showToast({ body: noticeText(next.saved, ""), uniqueID: `contact-${Date.now()}`, isAutoHide: true, autoHideDuration: 6000 });
      closeDialog?.();
    }
    return next;
  }, { values: initial, fieldErrors: {} });
  const attempt = useAnswerCount(state);
  const { errors, onSubmit } = useRequiredCheck(forTask ? TASK_REQUIRED : {});
  const answer = Object.keys(errors).length > 0 ? errors : state;
  // A problem clears as soon as its field changes (Story 12 check 25).
  const fixing = useFixing(answer);
  const problems = fixing.open(formProblems(state, errors));

  return (
    <form action={formAction} onSubmit={onSubmit} onChange={fixing.onChange} noValidate>
      <VStack gap={3} maxWidth={560}>
        {forTask ? <Text as="p">{CONTACT_TASK_TEXT.intro}</Text> : null}
        <Fields key={attempt} state={state} isFixed={fixing.isFixed} gaps={errors} forTask={forTask} />
        {inDialog ? (
          <FormActions submitLabel={submitLabel} pendingLabel="Saving…" problems={problems} answer={answer} cancelLabel={COMMON_TEXT.cancel} closesDialog />
        ) : (
          <FormActions submitLabel={submitLabel} pendingLabel="Saving…" problems={problems} answer={answer} />
        )}
      </VStack>
    </form>
  );
}

function Fields({
  state,
  isFixed,
  gaps,
  forTask,
}: {
  state: FormState;
  isFixed: (field: string) => boolean;
  gaps: Record<string, string>;
  forTask: boolean;
}) {
  const [values, setValues] = useState(state.values);

  const text = (field: "phone" | "emergencyContact") => {
    const key = isFixed(field) ? undefined : state.fieldErrors[field];
    const gap = isFixed(field) ? undefined : gaps[field];
    const message = gap ?? (key ? messageText(key, state.names?.[key]) : undefined);
    return {
      htmlName: field,
      value: values[field] ?? "",
      onChange: (next: string) => setValues((current) => ({ ...current, [field]: next })),
      status: message ? { type: "error" as const, message } : undefined,
    };
  };

  // For the task both are needed: plain labels, marked required. Otherwise both are optional.
  return (
    <FormLayout defaultOptionality={forTask ? "required" : undefined}>
      <TextInput label={forTask ? FIELD_TEXT.phoneName : FIELD_TEXT.phone} {...text("phone")} />
      <TextInput
        label={forTask ? FIELD_TEXT.emergencyContactName : FIELD_TEXT.emergencyContact}
        description={FIELD_TEXT.emergencyContactHelp}
        {...text("emergencyContact")}
      />
    </FormLayout>
  );
}
