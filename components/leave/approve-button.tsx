"use client";

import { useActionState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { APPROVALS_TEXT, messageText } from "@/components/leave/text";
import { ErrorSummary } from "@/components/ui/form";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's full name, for the screen reader label. */
  fullName: string;
  /** What sits beside the button: the row's "Reject" link. */
  children: React.ReactNode;
  /** `secondary` when another button on the page is the main action. */
  emphasis?: "primary" | "secondary";
};

/** "Approve" for one row, with "Reject" beside it. It posts at once; a refusal shows under both. */
export function ApproveButton({ action, fullName, children, emphasis = "primary" }: Props) {
  const [state, formAction, isPending] = useActionState(action, { values: {}, fieldErrors: {} });

  return (
    <form action={formAction}>
      <VStack gap={2}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          {children}
          <Button label={APPROVALS_TEXT.approveLabel(fullName)} type="submit" variant={emphasis} isLoading={isPending}>
            {APPROVALS_TEXT.approve}
          </Button>
        </HStack>
        <ErrorSummary
          messages={state.formError ? [messageText(state.formError, state.details)] : []}
          answer={state}
        />
      </VStack>
    </form>
  );
}

/** "Reject" beside "Approve": a quiet button that opens the reject page for one request. */
export function RejectButton({ requestId, fullName }: { requestId: string; fullName: string }) {
  return (
    <Button
      label={APPROVALS_TEXT.reject}
      aria-label={APPROVALS_TEXT.rejectLabel(fullName)}
      href={`/approvals/${requestId}/reject`}
      variant="secondary"
    />
  );
}
