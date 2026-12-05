"use client";

import { useActionState, useState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { leaveProblems } from "@/components/leave/apply-form";
import { ErrorSummary, FormActions, useAnswerCount } from "@/components/ui/form";
import { APPROVE_NOTE_TEXT, PENDING_TEXT, REJECT_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's first name. */
  first: string;
  /** The page the dialog opened on; the action sends the person back there (approvals, approvals_all, home or person). */
  from: string;
  /**
   * Approve with an optional note instead (006 Story 10 check 14): the same one field, not required,
   * and the primary button approves.
   */
  approve?: boolean;
};

/**
 * The comment a rejection needs, or the optional note with an approval. The server checks it, and
 * whether the request can still be decided.
 */
export function RejectForm({ action, first, from, approve = false }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAnswerCount(state);

  // The request can't be decided as it stands, so the message is all that is left. The dialog's
  // close button is the way back.
  if (state.formError) {
    return (
      <ErrorSummary message={messageText(state.formError, state.details)} answer={state} />
    );
  }

  return (
    <form action={formAction} noValidate>
      <VStack gap={4}>
        <input type="hidden" name="from" value={from} />
        <Comment key={attempt} state={state} first={first} approve={approve} />
        <FormActions
          submitLabel={approve ? APPROVE_NOTE_TEXT.submit : REJECT_TEXT.submit}
          pendingLabel={approve ? PENDING_TEXT.approve : PENDING_TEXT.reject}
          cancelLabel={approve ? APPROVE_NOTE_TEXT.cancel : REJECT_TEXT.cancel}
          closesDialog
          variant={approve ? "primary" : "destructive"}
          problems={leaveProblems(state, { comment: approve ? APPROVE_NOTE_TEXT.note(first) : REJECT_TEXT.comment(first) })}
          answer={state}
        />
      </VStack>
    </form>
  );
}

function Comment({ state, first, approve }: { state: DecisionState; first: string; approve: boolean }) {
  const [comment, setComment] = useState(state.values.comment ?? "");
  const key = state.fieldErrors.comment;

  return (
    <FormLayout defaultOptionality={approve ? "optional" : "required"}>
      <TextArea
        label={approve ? APPROVE_NOTE_TEXT.note(first) : REJECT_TEXT.comment(first)}
        description={approve ? APPROVE_NOTE_TEXT.noteHelp(first) : REJECT_TEXT.commentHelp(first)}
        htmlName="comment"
        value={comment}
        onChange={setComment}
        status={key ? { type: "error", message: messageText(key, state.details) } : undefined}
      />
    </FormLayout>
  );
}
