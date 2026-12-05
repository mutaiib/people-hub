"use client";

import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { approveWithNoteAction, rejectLeaveAction } from "@/app/(app)/approvals/actions";
import { cancelLeaveAction, endLeaveEarlyAction } from "@/app/(app)/my-leave/actions";
import { ConfirmForm } from "@/components/leave/confirm-form";
import { RejectForm } from "@/components/leave/reject-form";
import {
  APPROVALS_TEXT,
  APPROVE_NOTE_TEXT,
  CANCEL_TEXT,
  END_TEXT,
  PENDING_TEXT,
  REJECT_TEXT,
  REQUEST_TABLE_TEXT,
  firstName,
} from "@/components/leave/text";
import { ActionDialog } from "@/components/ui/action-dialog";
import { DecisionTarget } from "@/components/ui/form";
import { formatRequestDates } from "@/components/ui/format";

// The small leave actions as dialogs over the page they were opened on (006 Story 11 check 18). Each
// button sits where the old page's link was. The form posts to the guarded action it always did;
// a refusal shows inside the dialog and a save goes back to `from` with its notice. Showing a
// button only hides what the server refuses.

/** What a dialog says about the request: it comes from the row the page already has. */
export type RequestFacts = {
  requestId: string;
  fullName: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  workingDays: number;
  reason?: string | null;
};

function Summary({ request, withReason = false }: { request: RequestFacts; withReason?: boolean }) {
  return (
    <VStack gap={1}>
      <Text as="p">
        {REJECT_TEXT.summary(request.typeName, formatRequestDates(request.startDate, request.endDate, request.halfDay), request.workingDays)}
      </Text>
      {withReason ? (
        <Text as="p" type="supporting">
          {REJECT_TEXT.reason(request.reason ?? null)}
        </Text>
      ) : null}
    </VStack>
  );
}

type DecisionFrom = "approvals" | "approvals_all" | "home" | "person";

/** "Reject": the comment the person will see. */
export function RejectDialog({ request, from }: { request: RequestFacts; from: DecisionFrom }) {
  const first = firstName(request.fullName);
  return (
    <DecisionTarget>
      <ActionDialog
        title={REJECT_TEXT.title(first)}
        trigger={{ label: APPROVALS_TEXT.reject, variant: "secondary", accessibleName: APPROVALS_TEXT.rejectLabel(request.fullName) }}
      >
        <VStack gap={4}>
          <Summary request={request} withReason />
          <Text as="p">{REJECT_TEXT.next(first)}</Text>
          <RejectForm action={rejectLeaveAction.bind(null, request.requestId)} first={first} from={from} />
        </VStack>
      </ActionDialog>
    </DecisionTarget>
  );
}

/** "Approve with note": an optional note the person will see. */
export function ApproveNoteDialog({ request, from }: { request: RequestFacts; from: DecisionFrom }) {
  const first = firstName(request.fullName);
  return (
    <ActionDialog
      title={APPROVE_NOTE_TEXT.title(first)}
      trigger={{ label: APPROVE_NOTE_TEXT.link, variant: "ghost", size: "sm", accessibleName: APPROVE_NOTE_TEXT.linkLabel(request.fullName) }}
    >
      <VStack gap={4}>
        <Summary request={request} withReason />
        <RejectForm action={approveWithNoteAction.bind(null, request.requestId)} first={first} from={from} approve />
      </VStack>
    </ActionDialog>
  );
}

type OwnFrom = "home" | "my_leave" | "person";

/** "Cancel request": one confirm step. `forFirst` is set when HR cancels someone else's leave. */
export function CancelDialog({ request, from, forFirst }: { request: RequestFacts; from: OwnFrom; forFirst?: string }) {
  const dates = formatRequestDates(request.startDate, request.endDate, request.halfDay);
  return (
    <ActionDialog
      title={CANCEL_TEXT.title}
      trigger={{ label: REQUEST_TABLE_TEXT.cancelLink, variant: "secondary", size: "sm", accessibleName: `${REQUEST_TABLE_TEXT.cancelLink}: ${request.typeName}, ${dates}` }}
    >
      <VStack gap={4}>
        <Summary request={request} />
        <ConfirmForm
          action={cancelLeaveAction.bind(null, request.requestId)}
          submitLabel={CANCEL_TEXT.submit}
          cancelLabel={CANCEL_TEXT.keep}
          from={from}
          pendingLabel={PENDING_TEXT.cancel}
        >
          <Text as="p">{forFirst ? CANCEL_TEXT.textFor(forFirst) : CANCEL_TEXT.text}</Text>
        </ConfirmForm>
      </VStack>
    </ActionDialog>
  );
}

/** "End early": one confirm step. The server works out how many days come back. */
export function EndDialog({ request, from, forFirst }: { request: RequestFacts; from: OwnFrom; forFirst?: string }) {
  const dates = formatRequestDates(request.startDate, request.endDate, request.halfDay);
  return (
    <ActionDialog
      title={END_TEXT.title}
      trigger={{ label: END_TEXT.link, variant: "secondary", size: "sm", accessibleName: END_TEXT.linkLabel(request.typeName, dates) }}
    >
      <VStack gap={4}>
        <Summary request={request} />
        <ConfirmForm
          action={endLeaveEarlyAction.bind(null, request.requestId)}
          submitLabel={END_TEXT.submit}
          cancelLabel={END_TEXT.keep}
          from={from}
        >
          <Text as="p">
            {END_TEXT.confirm(forFirst)} {END_TEXT.undoNote}
          </Text>
        </ConfirmForm>
      </VStack>
    </ActionDialog>
  );
}
