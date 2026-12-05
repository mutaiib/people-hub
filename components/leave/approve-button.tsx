"use client";

import { useActionState, useState } from "react";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { ButtonGroup } from "@astryxdesign/core/ButtonGroup";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { AppIcon } from "@/components/ui/app-icon";
import { DecisionTarget, ErrorSummary, SubmitButton } from "@/components/ui/form";
import { ApproveNoteDialog, type RequestFacts } from "@/components/leave/request-dialogs";
import { APPROVALS_TEXT, APPROVE_NOTE_TEXT, PENDING_TEXT, messageText } from "@/components/leave/text";

type Props = {
  action: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
  /** The request, for the "Approve with a note" dialog and the screen reader labels. */
  request: RequestFacts;
  /** Where the note dialog sends the person back to. */
  noteFrom: "approvals" | "approvals_all" | "home" | "person";
  /** What sits beside the button: the row's "Reject" dialog. */
  children: React.ReactNode;
  /** On Approvals, the list to land back on after Approve: `approvals` or `approvals_all`. */
  from?: "approvals" | "approvals_all";
};

/**
 * "Approve" for one row as one split control: the main part approves at once, the attached arrow
 * opens a menu with "Approve with a note". Reject sits beside it. A refusal shows under both.
 */
export function ApproveButton({ action, request, noteFrom, children, from }: Props) {
  const [state, formAction] = useActionState(action, { values: {}, fieldErrors: {} });
  const [noteOpen, setNoteOpen] = useState(false);
  const { fullName } = request;

  // The form holds only Approve. Reject and the note open dialogs, and a dialog holds a form of its
  // own, so they sit beside this form, never inside it.
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center" hAlign="end" wrap="wrap">
        <DecisionTarget>
          <ButtonGroup label={APPROVALS_TEXT.approve}>
            <form action={formAction} className="flex">
              {from ? <input type="hidden" name="from" value={from} /> : null}
              <SubmitButton
                label={APPROVALS_TEXT.approve}
                pendingLabel={PENDING_TEXT.approve}
                accessibleName={APPROVALS_TEXT.approveLabel(fullName)}
                variant="primary"
              />
            </form>
            <DropdownMenu
              alignment="end"
              renderTrigger={(props) => (
                <IconButton
                  {...props}
                  label={APPROVE_NOTE_TEXT.moreLabel(fullName)}
                  icon={<AppIcon name="chevronDown" />}
                  variant="primary"
                />
              )}
              items={[{ id: "note", label: APPROVE_NOTE_TEXT.link, onClick: () => setNoteOpen(true) }]}
            />
          </ButtonGroup>
        </DecisionTarget>
        {children}
      </HStack>
      <ErrorSummary message={state.formError ? messageText(state.formError, state.details) : undefined} answer={state} />
      <ApproveNoteDialog request={request} from={noteFrom} isOpen={noteOpen} onOpenChange={setNoteOpen} />
    </VStack>
  );
}
