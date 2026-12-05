import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Card } from "@astryxdesign/core/Card";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { DateText } from "@/components/ui/date-text";
import { companyToday } from "@/components/ui/today";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
import { ProgressLine } from "@/components/ui/progress-line";
import { StatusBadge } from "@/components/ui/status-badge";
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
  /** A short list for Home: avatar, name, an Overdue badge and the progress line. */
  compact?: boolean;
};

/** The new hires and how far each one is. It decides nothing about access: it shows what it is handed. */
export function NewHiresTable({ rows, showManager, emptyText, compact = false }: Props) {
  if (rows.length === 0) return <Text as="p">{emptyText}</Text>;

  if (compact) {
    return (
      <ListRows
        rows={rows.map((row) => ({
          key: row.employeeId,
          start: <PersonAvatar name={row.fullName} />,
          middle: (
            <VStack gap={1}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Link href={`/onboarding/${row.employeeId}`} isStandalone>
                  <Text weight="medium">{row.fullName}</Text>
                </Link>
                {row.progress.overdue > 0 ? <StatusBadge kind="task" status="overdue" /> : null}
              </HStack>
              {row.progress.percent === null ? null : <ProgressLine done={row.progress.done} total={row.progress.total} />}
            </VStack>
          ),
        }))}
      />
    );
  }

  const { columns } = ONBOARDING_TEXT;
  const today = companyToday();

  return (
    <Card padding={2}>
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
            <TableCell>
              <DateText start={row.joinDate} today={today} relative="none" />
            </TableCell>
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
</Card>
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
