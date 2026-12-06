"use client";

import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { approveLeaveAction, approveSelectedAction, rejectLeaveAction } from "@/app/(app)/approvals/actions";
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
  SELECT_TEXT,
  SELECTED_NOTICE_TEXT,
  firstName,
} from "@/components/leave/text";
import { ActionDialog } from "@/components/ui/action-dialog";
import { AppIcon } from "@/components/ui/app-icon";
import { DecisionTarget, FormActions } from "@/components/ui/form";
import { APPROVE_SELECTED_MAX } from "@/lib/domain/approval-list";
import { decisionDaysLeft } from "@/lib/domain/leave-balance";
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

/**
 * The person's balance for the request's type (006 Story 12 check 28), the same days left as their
 * own balance card (v1.2.1): Approve "Sara has 11 days of Annual left, with this request taken
 * off." Nothing for a type with no limit or below zero. Approve shows "Not enough days" instead
 * when the approval would be refused.
 */
function BalanceLine({ request }: { request: RequestFacts }) {
  if (request.leftAfter !== null && request.leftAfter !== undefined && request.leftAfter < 0) return null;
  const days = decisionDaysLeft(request.available ?? null, request.workingDays, "approve");
  if (days === null) return null;
  return (
    <Text as="p" hasTabularNumbers>
      {APPROVALS_TEXT.balance(firstName(request.fullName), request.typeName, days.left)}
    </Text>
  );
}

/**
 * What a rejection leaves, naming the person once (owner audit, 6 Dec 2026): "Zoya has 4 Casual days
 * left, and 6 if you reject this. They'll see your comment." With no limit, only who sees the comment.
 */
function RejectLine({ request, first }: { request: RequestFacts; first: string }) {
  const days = decisionDaysLeft(request.available ?? null, request.workingDays, "reject");
  return (
    <Text as="p" hasTabularNumbers>
      {days === null || days.after === null ? REJECT_TEXT.seesComment(first) : REJECT_TEXT.balance(first, request.typeName, days.left, days.after)}
    </Text>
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
        trigger={{ label: APPROVALS_TEXT.reject, variant: "secondary", accessibleName: APPROVALS_TEXT.rejectLabel(request.fullName, formatRequestDates(request.startDate, request.endDate, request.halfDay)) }}
      >
        <VStack gap={4}>
          <VStack gap={1}>
            <Text as="p" weight="semibold">
              {request.fullName}
            </Text>
            <Summary request={request} withReason />
          </VStack>
          <RejectLine request={request} first={first} />
          <RejectForm action={rejectLeaveAction.bind(null, request.requestId)} first={first} from={from} />
        </VStack>
      </ActionDialog>
    </DecisionTarget>
  );
}

/** A dialog opened from outside (Approve selected), instead of its own button. */
type Opened = { isOpen: boolean; onOpenChange: (isOpen: boolean) => void };

/**
 * "Approve": a short confirm with the request, "Not enough days" when the days would run short, and
 * an optional note the person will see (006 Story 11 check 38; LV-5 red line of 5 Dec 2026). With
 * `opened`, Approve selected opens it for one ticked request (006 Story 12 check 8).
 */
export function ApproveDialog({ request, from, opened }: { request: RequestFacts; from: DecisionFrom; opened?: Opened }) {
  const first = firstName(request.fullName);
  return (
    <DecisionTarget>
      <ActionDialog
        title={APPROVE_TEXT.title(first)}
        trigger={
          opened
            ? undefined
            : {
                label: APPROVALS_TEXT.approve,
                variant: "primary",
                accessibleName: APPROVALS_TEXT.approveLabel(request.fullName, formatRequestDates(request.startDate, request.endDate, request.halfDay)),
              }
        }
        isOpen={opened?.isOpen}
        onOpenChange={opened?.onOpenChange}
      >
        <VStack gap={4}>
          <VStack gap={1}>
            <Text as="p" weight="semibold">
              {request.fullName}
            </Text>
            <Summary request={request} withReason />
          </VStack>
          <BalanceLine request={request} />
          <NotEnoughDays leftAfter={request.leftAfter} />
          <RejectForm action={approveLeaveAction.bind(null, request.requestId)} first={first} from={from} approve />
        </VStack>
      </ActionDialog>
    </DecisionTarget>
  );
}

/**
 * The confirm that Approve selected opens for two or more ticked requests (006 Story 12 check 8):
 * each person with their dates and days, and "Not enough days" where the row shows it. Nothing is
 * saved until "Approve N". The form posts each id as `request`; the server checks every one on its
 * own, as if it had been approved alone.
 */
export function ApproveSelectedDialog({ requests, show, opened }: { requests: RequestFacts[]; show?: "all"; opened: Opened }) {
  const count = requests.length;
  const tooMany = count > APPROVE_SELECTED_MAX;
  return (
    <ActionDialog title={SELECT_TEXT.confirmTitle(count)} isOpen={opened.isOpen} onOpenChange={opened.onOpenChange}>
      <form action={approveSelectedAction}>
        {show ? <input type="hidden" name="show" value={show} /> : null}
        {requests.map((request) => (
          <input key={request.requestId} type="hidden" name="request" value={request.requestId} />
        ))}
        <VStack gap={4}>
          {/* A long batch scrolls inside the dialog; the buttons stay in view. */}
          <ul aria-label={SELECT_TEXT.confirmListLabel} className="m-0 flex max-h-[45vh] list-none flex-col gap-3 overflow-y-auto p-0">
            {requests.map((request) => (
              <li key={request.requestId}>
                <VStack gap={1}>
                  <Text as="p" weight="semibold">
                    {request.fullName}
                  </Text>
                  <Summary request={request} />
                  <NotEnoughDays leftAfter={request.leftAfter} />
                </VStack>
              </li>
            ))}
          </ul>
          <Text as="p" type="supporting">
            {SELECT_TEXT.confirmNote}
          </Text>
          <FormActions
            submitLabel={SELECT_TEXT.confirmSubmit(count)}
            pendingLabel={PENDING_TEXT.approve}
            cancelLabel={SELECT_TEXT.confirmCancel}
            closesDialog
            isDisabled={tooMany}
            reason={tooMany ? SELECTED_NOTICE_TEXT.tooMany(APPROVE_SELECTED_MAX) : undefined}
          />
        </VStack>
      </form>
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
          from={from}
          pendingLabel={PENDING_TEXT.cancel}
          cancelLabel={CANCEL_TEXT.keep}
          variant="destructive"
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
          variant="destructive"
        >
          <Text as="p">
            {END_TEXT.confirm(forFirst)} {END_TEXT.undoNote}
          </Text>
        </ConfirmForm>
      </VStack>
    </ActionDialog>
  );
}
