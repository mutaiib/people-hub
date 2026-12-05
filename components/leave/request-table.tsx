import { Badge } from "@astryxdesign/core/Badge";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { END_TEXT, LABELS, REQUEST_STATUS_LABELS, REQUEST_TABLE_TEXT } from "@/components/leave/text";
import { formatDays, formatRequestDates } from "@/components/ui/format";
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
} & ({ showCancel: true; today: string } | { showCancel: false });

const STATUS_VARIANTS = { pending: "warning", approved: "success", rejected: "error", cancelled: "neutral" } as const;

/** A person's leave requests. It decides nothing about access: it shows what it is handed. */
export function RequestTable(props: Props) {
  const { requests, caption, emptyText, waitingFor, rowAction } = props;
  const hasActions = props.showCancel || rowAction !== undefined;
  if (requests.length === 0) return <Text as="p">{emptyText}</Text>;

  const { columns } = REQUEST_TABLE_TEXT;

  return (
    <Table hasHover>
      <VisuallyHidden as="caption">{caption}</VisuallyHidden>
      <TableHeader>
        <TableRow>
          <TableHeaderCell>{columns.leaveType}</TableHeaderCell>
          <TableHeaderCell>{columns.dates}</TableHeaderCell>
          <TableHeaderCell>{columns.days}</TableHeaderCell>
          <TableHeaderCell>{columns.reason}</TableHeaderCell>
          <TableHeaderCell>{columns.status}</TableHeaderCell>
          <TableHeaderCell>{columns.decision}</TableHeaderCell>
          {hasActions ? (
            <TableHeaderCell>
              <VisuallyHidden>{LABELS.actions}</VisuallyHidden>
            </TableHeaderCell>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((request) => (
          <TableRow key={request.id}>
            <TableCell>{request.typeName}</TableCell>
            <TableCell>{formatRequestDates(request.startDate, request.endDate, request.halfDay)}</TableCell>
            <TableCell>{formatDays(request.workingDays)}</TableCell>
            <TableCell>{request.reason ?? LABELS.noReason}</TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANTS[request.status]} label={REQUEST_STATUS_LABELS[request.status]} />
            </TableCell>
            <TableCell>
              {request.status === "pending" && waitingFor
                ? REQUEST_TABLE_TEXT.waitingFor(waitingFor.approverName)
                : decisionText(request)}
            </TableCell>
            {hasActions ? (
              <TableCell>
                {props.showCancel && canStillCancel(request, props.today) ? (
                  <Link href={`/my-leave/requests/${request.id}/cancel`} hasUnderline>
                    {REQUEST_TABLE_TEXT.cancelLink}
                  </Link>
                ) : null}
                {props.showCancel && isInProgress(request, props.today) ? (
                  <Link
                    href={`/my-leave/requests/${request.id}/end`}
                    label={END_TEXT.linkLabel(request.typeName, formatRequestDates(request.startDate, request.endDate, request.halfDay))}
                    hasUnderline
                  >
                    {END_TEXT.link}
                  </Link>
                ) : null}
                {rowAction?.(request)}
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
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

/** Approved leave that has started and not ended (006 Story 10 check 13). The rule decides again. */
export function isInProgress({ status, startDate, endDate }: Pick<Row, "status" | "startDate" | "endDate">, today: string): boolean {
  return status === "approved" && startDate <= today && today <= endDate;
}
