import { Text } from "@astryxdesign/core/Text";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { TickBox } from "@/components/leave/approval-batch";
import { ApproveButton } from "@/components/leave/approve-button";
import { ApproveNoteDialog, RejectDialog } from "@/components/leave/request-dialogs";
import { requestFacts } from "@/components/leave/request-facts";
import { withFrom } from "@/components/ui/crumbs";
import { PersonCell } from "@/components/ui/person";
import { RequestDates } from "@/components/leave/request-dates";
import { APPROVALS_TEXT, LABELS, waitingCount } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { formatDays } from "@/components/ui/format";
import { LeaveMeter } from "@/components/ui/leave-meter";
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
  /** The days the person has left once this is approved, and the year's days for the meter. Null means no limit. */
  leftAfter: number | null;
  yearDays: number | null;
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
  selectable = false,
  from = "approvals",
}: {
  rows: ApprovalRow[];
  showManager: boolean;
  /** Each row has a tick box for Approve selected; the page wraps the table in an `ApprovalBatch`. */
  selectable?: boolean;
  /** The page the dialogs return to. */
  from?: "approvals" | "approvals_all";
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
    { key: "available", label: columns.available },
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
                <HStack gap={2} vAlign="center">
                  {selectable ? <TickBox requestId={row.requestId} fullName={row.fullName} /> : null}
                  <PersonCell name={row.fullName} href={withFrom(`/people/${row.employeeId}`, "approvals")} />
                </HStack>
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
              return <LeftAfter {...row} />;
          }
        }}
        rowAction={(row) => (
          <div className="md:flex md:justify-end">
            <ApproveButton action={row.approve} fullName={row.fullName} from={from}>
              <RejectDialog request={requestFacts(row)} from={from} />
              <ApproveNoteDialog request={requestFacts(row)} from={from} />
            </ApproveButton>
          </div>
        )}
      />
    </VStack>
  );
}

/**
 * "16 days left after", with a small meter of the year beside it (006 Story 11 checks 2 and 16).
 * No meter when the type has no limit. The words carry the same facts as the meter.
 */
export function LeftAfter({
  typeName,
  leftAfter,
  yearDays,
}: {
  typeName: string;
  leftAfter: number | null;
  yearDays: number | null;
}) {
  if (leftAfter === null) return <Text>{LABELS.noLimit}</Text>;
  return (
    <VStack gap={1}>
      <Text hasTabularNumbers>{APPROVALS_TEXT.leftAfter(leftAfter)}</Text>
      {yearDays !== null && yearDays > 0 ? (
        <div className="w-32 max-w-full">
          <LeaveMeter
            name={APPROVALS_TEXT.leftAfterMeter(typeName)}
            allocated={yearDays}
            used={Math.max(0, yearDays - leftAfter)}
            pending={0}
            size="small"
          />
        </div>
      ) : null}
    </VStack>
  );
}

/** The leave type, with the person's reason in grey under it when they gave one (003 FR-006, Story 3). */
export function TypeAndReason({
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
