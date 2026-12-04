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
import { REJECT_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's first name. */
  first: string;
  cancelHref: string;
};

/** The comment a rejection needs. The server checks it, and whether the request can still be decided. */
export function RejectForm({ action, first, cancelHref }: Props) {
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
        <Comment key={attempt} state={state} first={first} />
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={REJECT_TEXT.submit} type="submit" variant="destructive" isLoading={isPending} />
          <Link href={cancelHref} isStandalone hasUnderline>
            {REJECT_TEXT.cancel}
          </Link>
        </HStack>
      </VStack>
    </form>
  );
}

function Comment({ state, first }: { state: DecisionState; first: string }) {
  const [comment, setComment] = useState(state.values.comment ?? "");
  const key = state.fieldErrors.comment;

  return (
    <FormLayout defaultOptionality="required">
      <TextArea
        label={REJECT_TEXT.comment(first)}
        description={REJECT_TEXT.commentHelp(first)}
        htmlName="comment"
        value={comment}
        onChange={setComment}
        status={key ? { type: "error", message: messageText(key, state.details) } : undefined}
      />
    </FormLayout>
  );
}
