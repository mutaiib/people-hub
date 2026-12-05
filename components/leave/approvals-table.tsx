import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { ApproveButton } from "@/components/leave/approve-button";
import { RequestDates } from "@/components/leave/request-dates";
import { APPROVALS_TEXT, APPROVE_NOTE_TEXT, LABELS, waitingCount } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { formatDays } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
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
  /** Null means no limit. */
  available: number | null;
  reason: string | null;
  /** Who else on the team is off on those dates (006 Story 10 check 4). */
  alsoOff: TeamLeave[];
  /** The approve action, bound to this row's request. */
  approve: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
};

/** The words that say which list it is: the caption, the count and the empty state. */
export type ApprovalsListText = {
  caption: string;
  count: (n: number) => string;
  empty: string;
  emptyWhy: string;
};

const YOUR_LIST: ApprovalsListText = {
  caption: APPROVALS_TEXT.caption,
  count: waitingCount,
  empty: APPROVALS_TEXT.empty,
  emptyWhy: APPROVALS_TEXT.emptyWhy,
};

/** The requests waiting for a decision. It decides nothing about access: it shows what it is handed. */
export function ApprovalsTable({
  rows,
  showManager,
  text = YOUR_LIST,
}: {
  rows: ApprovalRow[];
  showManager: boolean;
  text?: ApprovalsListText;
}) {
  if (rows.length === 0) {
    return <EmptyList title={text.empty} why={text.emptyWhy} />;
  }

  const { columns } = APPROVALS_TEXT;
  const shown = [
    { key: "employee", label: columns.employee, isMain: true },
    ...(showManager ? [{ key: "manager", label: columns.manager }] : []),
    { key: "leaveType", label: columns.leaveType },
    { key: "dates", label: columns.dates },
    { key: "days", label: columns.days },
    { key: "available", label: columns.available },
    { key: "reason", label: columns.reason },
  ];

  return (
    <VStack gap={2}>
      <Text as="p">{text.count(rows.length)}</Text>
      <DataList
        caption={text.caption}
        columns={shown}
        rows={rows}
        rowKey={(row) => row.requestId}
        actionLabel={LABELS.actions}
        renderCell={(row, key) => {
          switch (key) {
            case "employee":
              return (
                <Link href={`/people/${row.employeeId}`} hasUnderline>
                  {row.fullName}
                </Link>
              );
            case "manager":
              return row.managerName ?? LABELS.noManager;
            case "leaveType":
              return row.typeName;
            case "dates":
              return <RequestDates {...row} />;
            case "days":
              return formatDays(row.workingDays);
            case "available":
              return row.available === null ? LABELS.noLimit : formatDays(row.available);
            default:
              return row.reason ?? LABELS.noReason;
          }
        }}
        rowAction={(row) => (
          <ApproveButton action={row.approve} fullName={row.fullName}>
            <Link
              href={`/approvals/${row.requestId}/reject`}
              label={APPROVALS_TEXT.rejectLabel(row.fullName)}
              isStandalone
              hasUnderline
            >
              {APPROVALS_TEXT.reject}
            </Link>
            {/* Approve stays one click; a note is the other way (006 Story 10 check 14). */}
            <Link
              href={`/approvals/${row.requestId}/approve`}
              label={APPROVE_NOTE_TEXT.linkLabel(row.fullName)}
              isStandalone
              hasUnderline
            >
              {APPROVE_NOTE_TEXT.link}
            </Link>
          </ApproveButton>
        )}
      />
    </VStack>
  );
}
