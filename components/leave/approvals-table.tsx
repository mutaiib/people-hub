import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { ApproveButton, NoteButton, RejectButton } from "@/components/leave/approve-button";
import { PersonCell } from "@/components/ui/person";
import { RequestDates } from "@/components/leave/request-dates";
import { APPROVALS_TEXT, LABELS, waitingCount } from "@/components/leave/text";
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
  approve: (
    previous: DecisionState,
    formData: FormData,
  ) => Promise<DecisionState>;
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
}: {
  rows: ApprovalRow[];
  showManager: boolean;
  text?: ApprovalsListText;
}) {
  if (rows.length === 0) {
    return <EmptyList title={text.empty} />;
  }

  const { columns } = APPROVALS_TEXT;
  const shown = [
    { key: "employee", label: columns.employee, isMain: true },
    ...(showManager ? [{ key: "manager", label: columns.manager }] : []),
    { key: "leaveType", label: columns.leaveType },
    { key: "dates", label: columns.dates },
    { key: "available", label: columns.available, align: "end" as const },
  ];

  return (
    <VStack gap={2}>
      <DataList
        inCard
        caption={text.caption}
        columns={shown}
        rows={rows}
        rowKey={(row) => row.requestId}
        actionLabel={LABELS.actions}
        renderCell={(row, key) => {
          switch (key) {
            case "employee":
              return (
                <PersonCell
                  name={row.fullName}
                  href={`/people/${row.employeeId}`}
                  size="xsm"
                />
              );
            case "manager":
              return row.managerName ?? LABELS.noManager;
            case "leaveType":
              return (
                <TypeAndReason typeName={row.typeName} reason={row.reason} />
              );
            case "dates":
              return (
                <RequestDates {...row} note={formatDays(row.workingDays)} />
              );
            default:
              return (
                <div className="md:text-right">
                  <Text hasTabularNumbers>
                    {row.available === null
                      ? LABELS.noLimit
                      : formatDays(row.available)}
                  </Text>
                </div>
              );
          }
        }}
        rowAction={(row) => (
          <div className="md:flex md:justify-end">
            <ApproveButton action={row.approve} fullName={row.fullName}>
              <NoteButton requestId={row.requestId} fullName={row.fullName} />
              <RejectButton requestId={row.requestId} fullName={row.fullName} />
            </ApproveButton>
          </div>
        )}
      />
    </VStack>
  );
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
