import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import type { DecisionState } from "@/app/(app)/approvals/actions";
import { ApproveButton } from "@/components/leave/approve-button";
import { APPROVALS_TEXT, LABELS, formatDays, formatRequestDates, waitingCount } from "@/components/leave/text";

type Row = {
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
  /** The approve action, bound to this row's request. */
  approve: (previous: DecisionState, formData: FormData) => Promise<DecisionState>;
};

/** The requests waiting for a decision. It decides nothing about access: it shows what it is handed. */
export function ApprovalsTable({ rows, showManager }: { rows: Row[]; showManager: boolean }) {
  if (rows.length === 0) return <Text as="p">{APPROVALS_TEXT.empty}</Text>;

  const { columns } = APPROVALS_TEXT;

  return (
    <VStack gap={2}>
      <Text as="p">{waitingCount(rows.length)}</Text>
      <Table hasHover>
        <VisuallyHidden as="caption">{APPROVALS_TEXT.caption}</VisuallyHidden>
        <TableHeader>
          <TableRow>
            <TableHeaderCell>{columns.employee}</TableHeaderCell>
            {showManager ? <TableHeaderCell>{columns.manager}</TableHeaderCell> : null}
            <TableHeaderCell>{columns.leaveType}</TableHeaderCell>
            <TableHeaderCell>{columns.dates}</TableHeaderCell>
            <TableHeaderCell>{columns.days}</TableHeaderCell>
            <TableHeaderCell>{columns.available}</TableHeaderCell>
            <TableHeaderCell>{columns.reason}</TableHeaderCell>
            <TableHeaderCell>
              <VisuallyHidden>{LABELS.actions}</VisuallyHidden>
            </TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.requestId}>
              <TableCell>
                <Link href={`/people/${row.employeeId}`} hasUnderline>
                  {row.fullName}
                </Link>
              </TableCell>
              {showManager ? <TableCell>{row.managerName ?? LABELS.noManager}</TableCell> : null}
              <TableCell>{row.typeName}</TableCell>
              <TableCell>{formatRequestDates(row.startDate, row.endDate, row.halfDay)}</TableCell>
              <TableCell>{formatDays(row.workingDays)}</TableCell>
              <TableCell>{row.available === null ? LABELS.noLimit : formatDays(row.available)}</TableCell>
              <TableCell>{row.reason ?? LABELS.noReason}</TableCell>
              <TableCell>
                <HStack gap={3} vAlign="start" wrap="wrap">
                  <ApproveButton action={row.approve} fullName={row.fullName} />
                  <Link
                    href={`/approvals/${row.requestId}/reject`}
                    label={APPROVALS_TEXT.rejectLabel(row.fullName)}
                    isStandalone
                    hasUnderline
                  >
                    {APPROVALS_TEXT.reject}
                  </Link>
                </HStack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </VStack>
  );
}
