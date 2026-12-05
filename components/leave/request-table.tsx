import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "@astryxdesign/core/Text";
import { CancelDialog, EndDialog } from "@/components/leave/request-dialogs";
import { requestFacts } from "@/components/leave/request-facts";
import { LABELS, REQUEST_TABLE_TEXT } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { formatDays } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status-badge";
import { companyToday } from "@/components/ui/today";
import type { LeaveRequestStatus } from "@/lib/types";

export type RequestRow = Row;

type Row = {
  id: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  workingDays: number;
  reason: string | null;
  status: LeaveRequestStatus;
  decidedByName: string | null;
  decisionComment: string | null;
};

type Props = {
  requests: Row[];
  caption: string;
  emptyText: string;
  /**
   * Who decides a waiting request, as "Waiting for …" (006 Story 10 check 2): the person's manager,
   * or null for HR. Left out, the cell stays empty.
   */
  waitingFor?: { approverName: string | null };
  /**
   * What a row offers besides cancel: Approve and Reject for an approver, or HR's Cancel, on a
   * person's leave page (006 Story 10 checks 5 and 6). The page asks the guard for each.
   */
  rowAction?: (request: Row) => React.ReactNode;
  /** Draw the table in its own white card; off when it sits in a card already (Home). */
  inCard?: boolean;
} & ({ showCancel: true; today: string; from?: "home" | "my_leave" } | { showCancel: false });

/** A person's leave requests, as a table, or as stacked blocks on a phone. It decides nothing about access: it shows what it is handed. */
export function RequestTable(props: Props) {
  const { requests, caption, emptyText, waitingFor, rowAction, inCard } = props;
  const hasActions = props.showCancel || rowAction !== undefined;
  if (requests.length === 0)
    return <EmptyList title={emptyText} icon="calendar" />;

  const { columns } = REQUEST_TABLE_TEXT;
  const today = companyToday();

  return (
    <DataList
      inCard={inCard}
      caption={caption}
      columns={[
        { key: "leaveType", label: columns.leaveType, isMain: true },
        { key: "dates", label: columns.dates },
        { key: "status", label: columns.status },
      ]}
      rows={requests}
      rowKey={(request) => request.id}
      actionLabel={LABELS.actions}
      // On a phone: the leave type with its status at the right, then the dates and days, the reason
      // and who decides, in quiet lines; no labels (Story 12 check 11).
      phone={{
        end: (request) => <StatusBadge kind="request" status={request.status} />,
        line: (request) => (
          <VStack gap={0}>
            <DateText start={request.startDate} end={request.endDate} halfDay={request.halfDay} today={today} note={formatDays(request.workingDays)} />
            {request.reason ? <Text type="supporting">{request.reason}</Text> : null}
            <DecisionLines request={request} waitingFor={waitingFor} />
          </VStack>
        ),
      }}
      renderCell={(request, key) => {
        switch (key) {
          case "leaveType":
            return (
              <TypeAndReason
                typeName={request.typeName}
                reason={request.reason}
              />
            );
          case "dates":
            return (
              <DateText
                start={request.startDate}
                end={request.endDate}
                halfDay={request.halfDay}
                today={today}
                note={formatDays(request.workingDays)}
              />
            );
          default:
            return <StatusAndDecision request={request} waitingFor={waitingFor} />;
        }
      }}
      rowAction={
        hasActions
          ? (request) => (
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {props.showCancel && canStillCancel(request, props.today) ? (
                  <CancelDialog request={requestFacts({ requestId: request.id, fullName: "", ...request })} from={props.from ?? "my_leave"} />
                ) : null}
                {props.showCancel && isInProgress(request, props.today) ? (
                  <EndDialog request={requestFacts({ requestId: request.id, fullName: "", ...request })} from={props.from ?? "my_leave"} />
                ) : null}
                {rowAction?.(request)}
              </div>
            )
          : undefined
      }
    />
  );
}

/**
 * One column for a request's status and who decides it (006 Story 11 check 37): the badge, then
 * "for Vikram Rao" (under a Waiting badge) or "by Vikram Rao" in grey, then the decision note when there is one.
 * A Cancelled request that names a decider was approved first, so it says "Approved by".
 */
function StatusAndDecision({ request, waitingFor }: { request: Row; waitingFor: Props["waitingFor"] }) {
  const { who, note } = decision(request, waitingFor);
  return (
    <VStack gap={1}>
      <span>
        <StatusBadge kind="request" status={request.status} compact={request.status === "pending" && who !== ""} />
      </span>
      {who ? <Text type="supporting">{who}</Text> : null}
      {note ? <Text type="supporting">{note}</Text> : null}
    </VStack>
  );
}

/** "for Vikram Rao" or "by Vikram Rao", and the decision note: the phone row's quiet lines under the dates. */
function DecisionLines({ request, waitingFor }: { request: Row; waitingFor: Props["waitingFor"] }) {
  const { who, note } = decision(request, waitingFor);
  if (!who && !note) return null;
  return <Text type="supporting">{[who, note].filter(Boolean).join(" · ")}</Text>;
}

function decision({ status, decidedByName, decisionComment }: Row, waitingFor: Props["waitingFor"]): { who: string; note: string | null } {
  let who = "";
  if (status === "pending") who = waitingFor ? REQUEST_TABLE_TEXT.waitingFor(waitingFor.approverName) : "";
  else if (decidedByName) who = status === "cancelled" ? REQUEST_TABLE_TEXT.approvedBy(decidedByName) : REQUEST_TABLE_TEXT.by(decidedByName);
  return { who, note: status === "pending" ? null : decisionComment };
}

/** Whether the link shows. The cancel page and its action ask the guard and the rule again. */
function canStillCancel({ status, startDate }: Row, today: string): boolean {
  return status === "pending" || (status === "approved" && startDate > today);
}

/** The leave type, with the person's reason in grey under it when they gave one (003 FR-006, Story 3). */
function TypeAndReason({
  typeName,
  reason,
}: {
  typeName: string;
  reason: string | null;
}) {
  if (!reason) return typeName;
  return (
    <VStack gap={0}>
      <Text>{typeName}</Text>
      <Text type="supporting">{reason}</Text>
    </VStack>
  );
}

/** Approved leave that has started and not ended (006 Story 10 check 13). The rule decides again. */
export function isInProgress({ status, startDate, endDate }: Pick<Row, "status" | "startDate" | "endDate">, today: string): boolean {
  return status === "approved" && startDate <= today && today <= endDate;
}
