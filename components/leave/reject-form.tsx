"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { leaveProblems } from "@/components/leave/apply-form";
import { ErrorSummary, FormActions, useAnswerCount, useFixing } from "@/components/ui/form";
import { APPROVE_TEXT, PENDING_TEXT, REJECT_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's first name. */
  first: string;
  /** The page the dialog opened on; the action sends the person back there (approvals, approvals_all, home or person). */
  from: string;
  /**
   * The Approve confirm instead (006 Story 11 check 38): the same one field as an optional note,
   * and the primary button approves.
   */
  approve?: boolean;
};

/**
 * The comment a rejection needs, or the optional note with an approval. The footer is the one every
 * dialog has: the main button, then Cancel. The server checks the text, and whether the request can
 * still be decided.
 */
export function RejectForm({ action, first, from, approve = false }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAnswerCount(state);
  // The comment's problem clears as soon as it is typed (Story 12 check 25).
  const fixing = useFixing(state);
  // Home's My tasks week, so the page comes back as it was (Story 12 check 30).
  const tasks = useSearchParams().get("tasks");

  // The request can't be decided as it stands, so the message is all that is left. The dialog's
  // close button is the way back.
  if (state.formError) {
    return (
      <ErrorSummary message={messageText(state.formError, state.details)} answer={state} />
    );
  }

  return (
    <form action={formAction} onChange={fixing.onChange} noValidate>
      <VStack gap={4}>
        <input type="hidden" name="from" value={from} />
        {from === "home" && tasks ? <input type="hidden" name="tasks" value={tasks} /> : null}
        <Comment key={attempt} state={state} first={first} approve={approve} fixed={fixing.isFixed("comment")} />
        <FormActions
          submitLabel={approve ? APPROVE_TEXT.submit : REJECT_TEXT.submit}
          pendingLabel={approve ? PENDING_TEXT.approve : PENDING_TEXT.reject}
          cancelLabel={approve ? APPROVE_TEXT.cancel : REJECT_TEXT.cancel}
          // Rejecting is the last step and can't be taken back: the solid danger button (Story 12 check 24).
          variant={approve ? "primary" : "destructive"}
          closesDialog
          problems={fixing.open(leaveProblems(state, { comment: approve ? APPROVE_TEXT.note(first) : REJECT_TEXT.comment(first) }))}
          answer={state}
        />
      </VStack>
    </form>
  );
}

function Comment({ state, first, approve, fixed }: { state: DecisionState; first: string; approve: boolean; fixed: boolean }) {
  const [comment, setComment] = useState(state.values.comment ?? "");
  const key = fixed ? undefined : state.fieldErrors.comment;

  return (
    <FormLayout defaultOptionality={approve ? "optional" : "required"}>
      <TextArea
        label={approve ? APPROVE_TEXT.note(first) : REJECT_TEXT.comment(first)}
        description={approve ? APPROVE_TEXT.noteHelp(first) : REJECT_TEXT.commentHelp}
        htmlName="comment"
        value={comment}
        onChange={setComment}
        status={key ? { type: "error", message: messageText(key, state.details) } : undefined}
      />
    </FormLayout>
  );
}
