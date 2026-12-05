import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { END_TEXT, LABELS, REQUEST_TABLE_TEXT } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { formatDays, formatRequestDates } from "@/components/ui/format";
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
} & ({ showCancel: true; today: string } | { showCancel: false });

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
        { key: "decision", label: columns.decision },
      ]}
      rows={requests}
      rowKey={(request) => request.id}
      actionLabel={LABELS.actions}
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
          case "status":
            return <StatusBadge kind="request" status={request.status} />;
          default:
            return request.status === "pending" && waitingFor
              ? REQUEST_TABLE_TEXT.waitingFor(waitingFor.approverName)
              : decisionText(request);
        }
      }}
      rowAction={
        hasActions
          ? (request) => (
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {props.showCancel && canStillCancel(request, props.today) ? (
                  <Button
                    label={REQUEST_TABLE_TEXT.cancelLink}
                    href={`/my-leave/requests/${request.id}/cancel`}
                    variant="secondary"
                    size="sm"
                  />
                ) : null}
                {props.showCancel && isInProgress(request, props.today) ? (
                  <Button
                    label={END_TEXT.link}
                    aria-label={END_TEXT.linkLabel(request.typeName, formatRequestDates(request.startDate, request.endDate, request.halfDay))}
                    href={`/my-leave/requests/${request.id}/end`}
                    variant="secondary"
                    size="sm"
                  />
                ) : null}
                {rowAction?.(request)}
              </div>
            )
          : undefined
      }
    />
  );
}

// A Cancelled request that names a decider was approved first: a rejected one can't be cancelled.
function decisionText({ status, decidedByName, decisionComment }: Row): string {
  if (!decidedByName || status === "pending") return "";
  if (status === "rejected") return REQUEST_TABLE_TEXT.rejectedBy(decidedByName, decisionComment ?? "");
  // An approval note (006 Story 10 check 14) shows as a rejection comment does.
  return REQUEST_TABLE_TEXT.approvedBy(decidedByName, status === "approved" ? decisionComment : null);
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
