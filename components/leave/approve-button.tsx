"use client";

import { useActionState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { DecisionTarget, ErrorSummary, SubmitButton } from "@/components/ui/form";
import { APPROVALS_TEXT, APPROVE_NOTE_TEXT, PENDING_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's full name, for the screen reader label. */
  fullName: string;
  /** What sits beside the button: the row's "Reject" link. */
  children: React.ReactNode;
  /** `secondary` when another button on the page is the main action. */
  emphasis?: "primary" | "secondary";
};

/** "Approve" for one row, then "Reject" and "Approve with note". It posts at once; a refusal shows under all. */
export function ApproveButton({ action, fullName, children, emphasis = "primary" }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });

  return (
    <form action={formAction}>
      <VStack gap={2}>
        {/* Approve first and main, Reject second, the note link last (006 Story 11 checks 2 and 8). */}
        <HStack gap={2} vAlign="center" hAlign="end" wrap="wrap">
          <SubmitButton
            label={APPROVALS_TEXT.approve}
            pendingLabel={PENDING_TEXT.approve}
            accessibleName={APPROVALS_TEXT.approveLabel(fullName)}
            variant={emphasis}
            size="decision"
          />
          {children}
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
export function RejectButton({ requestId, fullName, from }: { requestId: string; fullName: string; from?: "person" }) {
  return (
    <DecisionTarget>
      <Button
        label={APPROVALS_TEXT.reject}
        aria-label={APPROVALS_TEXT.rejectLabel(fullName)}
        href={`/approvals/${requestId}/reject${from ? `?from=${from}` : ""}`}
        variant="secondary"
        size="md"
      />
    </DecisionTarget>
  );
}

/** "Approve with note": approve with a note, on its own page. Approve itself stays one click (006 Story 10 check 14). */
export function NoteButton({ requestId, fullName, from }: { requestId: string; fullName: string; from?: "person" }) {
  return (
    <Button
      label={APPROVE_NOTE_TEXT.link}
      aria-label={APPROVE_NOTE_TEXT.linkLabel(fullName)}
      href={`/approvals/${requestId}/approve${from ? `?from=${from}` : ""}`}
      variant="ghost"
      size="sm"
    />
  );
}
