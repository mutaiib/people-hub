import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ApproveSelectedButton, SelectAll, TickBox } from "@/components/leave/approval-batch";
import { ApproveButton } from "@/components/leave/approve-button";
import { NotEnoughDays, RejectDialog } from "@/components/leave/request-dialogs";
import { requestFacts } from "@/components/leave/request-facts";
import { withFrom } from "@/components/ui/crumbs";
import { PersonCell } from "@/components/ui/person";
import { APPROVALS_TEXT, LABELS, alsoOffText, waitingCount } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { formatRequestDates, formatShortRange } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
import { companyToday } from "@/components/ui/today";
import type { TeamLeave } from "@/lib/domain/approval-list";

export type ApprovalRow = {
  requestId: string;
  employeeId: string;
  fullName: string;
  managerName: string | null;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  workingDays: number;
  /** The days the person has left once this is approved; null means no limit. Below zero, the row warns. */
  leftAfter: number | null;
  reason: string | null;
  /** Who else on the team is off on those dates (006 Story 10 check 4). */
  alsoOff: TeamLeave[];
};

/** The words that say which list it is: the caption, the count and the empty state. */
export type ApprovalsListText = {
  caption: string;
  count: (n: number) => string;
  empty: string;
};

const YOUR_LIST: ApprovalsListText = {
  caption: APPROVALS_TEXT.caption,
  count: waitingCount,
  empty: APPROVALS_TEXT.empty,
};

/** The requests waiting for a decision. It decides nothing about access: it shows what it is handed. */
export function ApprovalsTable({
  rows,
  showManager,
  text = YOUR_LIST,
  selectable = false,
  from = "approvals",
}: {
  rows: ApprovalRow[];
  showManager: boolean;
  /**
   * A tick column whose header selects all, and "Approve selected (n)" over the actions (check 38).
   * The page wraps the table in an `ApprovalBatch`.
   */
  selectable?: boolean;
  /** The page Approve, Reject and Approve selected return to. */
  from?: "approvals" | "approvals_all";
  text?: ApprovalsListText;
}) {
  if (rows.length === 0) {
    return <EmptyList title={text.empty} />;
  }

  const { columns } = APPROVALS_TEXT;
  // Fixed widths (check 38): a row leaving, or For you against All waiting, moves no column, and
  // Approve and Reject always sit side by side. The request takes what is left.
  const shown = [
    { key: "employee", label: columns.employee, isMain: true, width: "24%" },
    ...(showManager ? [{ key: "manager", label: columns.manager, width: "18%", isWide: true }] : []),
    { key: "request", label: columns.request },
  ];
  const today = companyToday();

  return (
    <DataList
      inCard
      caption={text.caption}
      columns={shown}
      rows={rows}
      rowKey={(row) => row.requestId}
      // On a phone: the person, then the request, its reason and who else is off; the manager only
      // in All waiting, where it says who should decide (Story 12 check 11).
      phone={{
        line: (row) => (
          <VStack gap={1}>
            <RequestCell row={row} today={today} />
            {showManager && from === "approvals_all" ? <Text type="supporting">{`${columns.manager}: ${row.managerName ?? LABELS.noManager}`}</Text> : null}
          </VStack>
        ),
      }}
      actionLabel={LABELS.actions}
      actionWidth="15rem"
      lead={selectable ? { header: <SelectAll />, cell: (row) => <TickBox requestId={row.requestId} fullName={row.fullName} dates={formatRequestDates(row.startDate, row.endDate, row.halfDay)} /> } : undefined}
      actionHeader={
        selectable ? <ApproveSelectedButton requests={rows.map(requestFacts)} show={from === "approvals_all" ? "all" : undefined} /> : undefined
      }
      renderCell={(row, key) => {
        switch (key) {
          case "employee":
            return <PersonCell name={row.fullName} href={withFrom(`/people/${row.employeeId}`, "approvals")} />;
          case "manager":
            return row.managerName ?? LABELS.noManager;
          default:
            return <RequestCell row={row} today={today} />;
        }
      }}
      rowAction={(row) => (
        <div className="md:flex md:justify-end">
          <ApproveButton request={requestFacts(row)} from={from}>
            <RejectDialog request={requestFacts(row)} from={from} />
          </ApproveButton>
        </div>
      )}
    />
  );
}

/**
 * One request (006 Story 11 check 38): "Annual · Mon 14 – Tue 15 Dec · 2 days", the person's reason
 * muted under it, who else is off then (Story 10 check 4), and "Not enough days" only when approving
 * would take them below zero.
 */
function RequestCell({ row, today }: { row: ApprovalRow; today: string }) {
  return (
    <VStack gap={1}>
      <Text hasTabularNumbers>
        {APPROVALS_TEXT.requestLine(row.typeName, formatShortRange(row.startDate, row.endDate, row.halfDay, today), row.workingDays)}
      </Text>
      {row.reason ? <Text type="supporting">{row.reason}</Text> : null}
      {row.alsoOff.length > 0 ? <Text type="supporting">{alsoOffText(row.alsoOff)}</Text> : null}
      <NotEnoughDays leftAfter={row.leftAfter} />
    </VStack>
  );
}
