"use client";

import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { approveLeaveAction, rejectLeaveAction } from "@/app/(app)/approvals/actions";
import { cancelLeaveAction, endLeaveEarlyAction } from "@/app/(app)/my-leave/actions";
import { ConfirmForm } from "@/components/leave/confirm-form";
import { RejectForm } from "@/components/leave/reject-form";
import {
  APPROVALS_TEXT,
  APPROVE_TEXT,
  CANCEL_TEXT,
  END_TEXT,
  PENDING_TEXT,
  REJECT_TEXT,
  REQUEST_TABLE_TEXT,
  firstName,
} from "@/components/leave/text";
import { ActionDialog } from "@/components/ui/action-dialog";
import { AppIcon } from "@/components/ui/app-icon";
import { DecisionTarget } from "@/components/ui/form";
import { formatRequestDates } from "@/components/ui/format";

// The small leave actions as dialogs over the page they were opened on (006 Story 11 check 18). Each
// button sits where the old page's link was. The form posts to the guarded action it always did;
// a refusal shows inside the dialog and a save goes back to `from` with its notice. Showing a
// button only hides what the server refuses.

import type { RequestFacts } from "@/components/leave/request-facts";

// Pass requestFacts(row), never the whole row: these props are sent to the browser.
export type { RequestFacts } from "@/components/leave/request-facts";

/** The request in one line, "Annual · Mon 14 – Tue 15 Dec · 2 days"; the reason muted under it when asked for. */
function Summary({ request, withReason = false }: { request: RequestFacts; withReason?: boolean }) {
  return (
    <VStack gap={1}>
      <Text as="p" hasTabularNumbers>
        {APPROVALS_TEXT.requestLine(request.typeName, formatRequestDates(request.startDate, request.endDate, request.halfDay), request.workingDays)}
      </Text>
      {withReason ? (
        <Text as="p" type="supporting">
          {REJECT_TEXT.reason(request.reason ?? null)}
        </Text>
      ) : null}
    </VStack>
  );
}

/**
 * "Not enough days", when approving would take the person below zero (006 Story 11 check 38). The
 * server refuses such an approval; this only says so first. An icon, so it never reads by colour alone.
 */
export function NotEnoughDays({ leftAfter }: { leftAfter: number | null | undefined }) {
  if (leftAfter === null || leftAfter === undefined || leftAfter >= 0) return null;
  return (
    <span className="flex items-start gap-1.5">
      <span className="mt-0.5 inline-flex shrink-0">
        <AppIcon name="warning" size="sm" color="warning" />
      </span>
      <Text as="span" hasTabularNumbers>
        {APPROVALS_TEXT.notEnough(-leftAfter)}
      </Text>
    </span>
  );
}

/** The pages a decision goes back to; approveLeaveAction and rejectLeaveAction check it again. */
export type DecisionFrom = "approvals" | "approvals_all" | "home" | "person";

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
          <VStack gap={1}>
            <Text as="p" weight="semibold">
              {request.fullName}
            </Text>
            <Summary request={request} withReason />
          </VStack>
          <Text as="p">{REJECT_TEXT.next(first)}</Text>
          <RejectForm action={rejectLeaveAction.bind(null, request.requestId)} first={first} from={from} />
        </VStack>
      </ActionDialog>
    </DecisionTarget>
  );
}

/**
 * "Approve": a short confirm with the request, "Not enough days" when the days would run short, and
 * an optional note the person will see (006 Story 11 check 38; LV-5 red line of 5 Dec 2026).
 */
export function ApproveDialog({ request, from }: { request: RequestFacts; from: DecisionFrom }) {
  const first = firstName(request.fullName);
  return (
    <DecisionTarget>
      <ActionDialog
        title={APPROVE_TEXT.title(first)}
        trigger={{ label: APPROVALS_TEXT.approve, variant: "primary", accessibleName: APPROVALS_TEXT.approveLabel(request.fullName) }}
      >
        <VStack gap={4}>
          <VStack gap={1}>
            <Text as="p" weight="semibold">
              {request.fullName}
            </Text>
            <Summary request={request} withReason />
          </VStack>
          <NotEnoughDays leftAfter={request.leftAfter} />
          <RejectForm action={approveLeaveAction.bind(null, request.requestId)} first={first} from={from} approve />
        </VStack>
      </ActionDialog>
    </DecisionTarget>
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
          from={from}
          pendingLabel={PENDING_TEXT.cancel}
          cancelLabel={CANCEL_TEXT.keep}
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
