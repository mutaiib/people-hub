import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { DataList } from "@/components/ui/data-list";
import { EmptyList } from "@/components/ui/states";
import { DateText } from "@/components/ui/date-text";
import { companyToday } from "@/components/ui/today";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
import { ProgressLine } from "@/components/ui/progress-line";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { VStack } from "@astryxdesign/core/VStack";
import { ONBOARDING_TEXT, waitingText } from "@/components/onboarding/text";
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
  if (rows.length === 0) return <EmptyList title={emptyText} icon="checklist" />;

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
    <DataList
      inCard
      caption={ONBOARDING_TEXT.caption}
      columns={[
        { key: "name", label: columns.newHire, isMain: true },
        { key: "join", label: columns.joinDate },
        ...(showManager ? [{ key: "manager", label: columns.manager }] : []),
        { key: "progress", label: columns.progress },
        { key: "status", label: columns.overdue },
      ]}
      rows={rows}
      rowKey={(row) => row.employeeId}
      renderCell={(row, key) => {
        switch (key) {
          case "name":
            return (
              <HStack gap={2} vAlign="center">
                <PersonAvatar name={row.fullName} size="sm" />
                <Link href={`/onboarding/${row.employeeId}`} isStandalone>
                  {row.fullName}
                </Link>
              </HStack>
            );
          case "join":
            return <DateText start={row.joinDate} today={today} relative="when" />;
          case "manager":
            return row.managerName ?? ONBOARDING_TEXT.noManager;
          case "progress":
            return row.progress.percent === null ? (
              <Text type="supporting">{ONBOARDING_TEXT.noTasks}</Text>
            ) : (
              <HStack gap={2} vAlign="center">
                <div aria-hidden="true" className="w-32 shrink-0">
                  <ProgressBar label={`${row.progress.percent}%`} isLabelHidden value={row.progress.percent} variant="accent" />
                </div>
                <Text type="supporting" hasTabularNumbers>
                  {row.progress.done}/{row.progress.total}
                </Text>
              </HStack>
            );
          default:
            return <OverdueCell row={row} />;
        }
      }}
    />
  );
}

/** An Overdue badge and, on a stalled checklist, who must act (006 Story 10 check 10; OB-2). */
function OverdueCell({ row }: { row: Row }) {
  if (row.progress.overdue === 0) return null;
  const waiting = waitingText(row.waitingOn, { hireName: row.fullName, managerName: row.managerName });
  return (
    <VStack gap={1}>
      <div>
        <StatusBadge kind="task" status="overdue" />
      </div>
      {waiting ? <Text type="supporting">{waiting}</Text> : null}
    </VStack>
  );
}
