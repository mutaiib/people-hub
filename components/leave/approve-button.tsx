"use client";

import { useActionState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { SubmitButton } from "@/components/leave/form-buttons";
import { APPROVALS_TEXT, PENDING_TEXT, messageText } from "@/components/leave/text";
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
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });

  return (
    <form action={formAction}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center" hAlign="end" wrap="wrap">
          {children}
          <SubmitButton
            label={APPROVALS_TEXT.approve}
            pendingLabel={PENDING_TEXT.approve}
            accessibleName={APPROVALS_TEXT.approveLabel(fullName)}
            variant={emphasis}
            size="sm"
          />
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
      size="sm"
    />
  );
}
