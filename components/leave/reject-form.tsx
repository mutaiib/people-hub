"use client";

import { useActionState, useState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { LeaveErrorSummary, useAttempt } from "@/components/leave/apply-form";
import { APPROVE_NOTE_TEXT, REJECT_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's first name. */
  first: string;
  cancelHref: string;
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
export function RejectForm({ action, first, cancelHref, approve = false }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: {}, fieldErrors: {} });
  const attempt = useAttempt(state);

  // The request can't be decided as it stands, so the message is all that is left. The page already
  // has the way back at the top.
  if (state.formError) {
    return (
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
      </VStack>
    );
  }

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Comment key={attempt} state={state} first={first} approve={approve} />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            label={approve ? APPROVE_NOTE_TEXT.submit : REJECT_TEXT.submit}
            type="submit"
            variant={approve ? "primary" : "destructive"}
            isLoading={isPending}
          />
          <Link href={cancelHref} isStandalone hasUnderline>
            {REJECT_TEXT.cancel}
          </Link>
        </HStack>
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
