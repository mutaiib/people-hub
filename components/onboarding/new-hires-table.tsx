import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { DataList } from "@/components/ui/data-list";
import { EmptyList } from "@/components/ui/states";
import { formatShortDate } from "@/components/ui/format";
import { TextLink } from "@/components/ui/link";
import { companyToday } from "@/components/ui/today";
import { withFrom } from "@/components/ui/crumbs";
import { PersonAvatar } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { VStack } from "@astryxdesign/core/VStack";
import { VOCAB } from "@/components/ui/text";
import { ONBOARDING_TEXT, doneOfText, lateLine } from "@/components/onboarding/text";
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
  if (rows.length === 0) return <EmptyList title={emptyText} icon="checklist" />;

  const { columns } = ONBOARDING_TEXT;
  const today = companyToday();

  return (
    <DataList
      inCard
      caption={ONBOARDING_TEXT.caption}
      columns={[
        { key: "name", label: columns.newHire, isMain: true, width: "23%" },
        { key: "join", label: columns.startDate, width: "15%" },
        ...(showManager ? [{ key: "manager", label: columns.manager, width: "17%" }] : []),
        { key: "progress", label: columns.progress, width: "23%" },
        { key: "status", label: columns.overdue, width: "22%" },
      ]}
      rows={rows}
      rowKey={(row) => row.employeeId}
      renderCell={(row, key) => {
        switch (key) {
          case "name":
            return (
              <HStack gap={2} vAlign="center">
                <PersonAvatar name={row.fullName} size="md" />
                <TextLink href={withFrom(`/onboarding/${row.employeeId}`, "onboarding")}>{row.fullName}</TextLink>
              </HStack>
            );
          case "join":
            return `${VOCAB.joined(row.joinDate, today)} ${formatShortDate(row.joinDate, today)}`;
          case "manager":
            return row.managerName ?? ONBOARDING_TEXT.noManager;
          case "progress":
            return row.progress.percent === null ? (
              <Text type="supporting">{ONBOARDING_TEXT.noTasks}</Text>
            ) : (
              <HStack gap={2} vAlign="center">
                <VStack aria-hidden="true" width={96}>
                  <ProgressBar label={`${row.progress.percent}%`} isLabelHidden value={row.progress.percent} variant="accent" />
                </VStack>
                <Text type="supporting" hasTabularNumbers className="whitespace-nowrap">
                  {doneOfText(row.progress.done, row.progress.total)}
                </Text>
              </HStack>
            );
          default:
            return <StatusCell row={row} />;
        }
      }}
    />
  );
}

/** One signal of lateness: the badge, and who must act on which task (006 Story 11; OB-2). "On track" when nothing is late. */
function StatusCell({ row }: { row: Row }) {
  if (row.progress.overdue === 0) return <Text type="supporting">{ONBOARDING_TEXT.onTrack}</Text>;
  const line = lateLine(row.waitingOn, row.progress.nextTask?.title ?? null, { hireName: row.fullName, managerName: row.managerName });
  return (
    <VStack gap={1}>
      <HStack>
        <StatusBadge kind="task" status="overdue" />
      </HStack>
      {line ? <Text type="supporting">{line}</Text> : null}
    </VStack>
  );
}
