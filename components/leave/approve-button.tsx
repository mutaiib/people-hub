"use client";

import { useActionState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { ErrorSummary, SubmitButton } from "@/components/ui/form";
import { APPROVALS_TEXT, PENDING_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The requester's full name, for the screen reader label. */
  fullName: string;
  /** What sits beside the button: the row's "Reject" link. */
  children: React.ReactNode;
  /** On Approvals, the list to land back on after Approve: `approvals` or `approvals_all`. */
  from?: "approvals" | "approvals_all";
};

/** "Approve" for one row, then "Reject" and "Approve with note". It posts at once; a refusal shows under all. */
export function ApproveButton({ action, fullName, children, from }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });

  // The form holds only Approve. Reject and Approve with note open dialogs, and a dialog holds a
  // form of its own, so they sit beside this form, never inside it.
  return (
    <VStack gap={2}>
      {/* Approve first and main, Reject second, the note link last (006 Story 11 checks 2 and 8). */}
      <HStack gap={2} vAlign="center" hAlign="end" wrap="wrap">
        <form action={formAction}>
          {from ? <input type="hidden" name="from" value={from} /> : null}
          <SubmitButton
            label={APPROVALS_TEXT.approve}
            pendingLabel={PENDING_TEXT.approve}
            accessibleName={APPROVALS_TEXT.approveLabel(fullName)}
            variant="primary"
            size="decision"
          />
        </form>
        {children}
      </HStack>
      <ErrorSummary message={state.formError ? messageText(state.formError, state.details) : undefined} answer={state} />
    </VStack>
  );
}
