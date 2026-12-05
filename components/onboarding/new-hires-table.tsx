import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { formatDate } from "@/components/ui/format";
import { ProgressMeter } from "@/components/onboarding/progress-meter";
import { VStack } from "@astryxdesign/core/VStack";
import {
  ONBOARDING_TEXT,
  doneOfText,
  nextTaskText,
  overdueText,
  percentText,
  waitingText,
} from "@/components/onboarding/text";
import type { Progress } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";

type Row = {
  employeeId: string;
  fullName: string;
  managerName: string | null;
  joinDate: string;
  progress: Progress;
  /** Who must act on the overdue tasks. */
  waitingOn: OnboardingOwner[];
};

type Props = {
  rows: Row[];
  showManager: boolean;
  /** Shown instead of the table when there are no rows. */
  emptyText: string;
};

/** The new hires and how far each one is. It decides nothing about access: it shows what it is handed. */
export function NewHiresTable({ rows, showManager, emptyText }: Props) {
  if (rows.length === 0) return <Text as="p">{emptyText}</Text>;

  const { columns } = ONBOARDING_TEXT;

  return (
    <Table hasHover>
      <VisuallyHidden as="caption">{ONBOARDING_TEXT.caption}</VisuallyHidden>
      <TableHeader>
        <TableRow>
          <TableHeaderCell>{columns.newHire}</TableHeaderCell>
          {showManager ? <TableHeaderCell>{columns.manager}</TableHeaderCell> : null}
          <TableHeaderCell>{columns.joinDate}</TableHeaderCell>
          <TableHeaderCell>{columns.progress}</TableHeaderCell>
          <TableHeaderCell>{columns.overdue}</TableHeaderCell>
          <TableHeaderCell>{columns.nextTask}</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.employeeId}>
            <TableCell>
              <Link href={`/onboarding/${row.employeeId}`} hasUnderline>
                {row.fullName}
              </Link>
            </TableCell>
            {showManager ? <TableCell>{row.managerName ?? ONBOARDING_TEXT.noManager}</TableCell> : null}
            <TableCell>{formatDate(row.joinDate)}</TableCell>
            <TableCell>
              {row.progress.percent === null ? (
                ONBOARDING_TEXT.noTasks
              ) : (
                <HStack gap={3} vAlign="center" wrap="wrap">
                  <ProgressMeter percent={row.progress.percent} />
                  <Text>{percentText(row.progress.percent)}</Text>
                  <Text>{doneOfText(row.progress.done, row.progress.total)}</Text>
                </HStack>
              )}
            </TableCell>
            <TableCell>
              <OverdueCell row={row} />
            </TableCell>
            <TableCell>{nextTaskText(row.progress.nextTask)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** The overdue count and, on a stalled checklist, who must act (006 Story 10 check 10; OB-2). */
function OverdueCell({ row }: { row: Row }) {
  const waiting = waitingText(row.waitingOn, { hireName: row.fullName, managerName: row.managerName });
  if (!waiting) return overdueText(row.progress.overdue);
  return (
    <VStack gap={0}>
      <Text>{overdueText(row.progress.overdue)}</Text>
      <Text type="supporting">{waiting}</Text>
    </VStack>
  );
}
