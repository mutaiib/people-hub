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
import { ONBOARDING_TEXT, doneOfText, waitingOnLine } from "@/components/onboarding/text";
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
        { key: "name", label: columns.newHire, isMain: true, width: showManager ? "20%" : "23%" },
        { key: "join", label: columns.startDate, width: "16%" },
        ...(showManager ? [{ key: "manager", label: columns.manager, width: "14%", isWide: true }] : []),
        { key: "progress", label: columns.progress, width: showManager ? "15%" : "18%" },
        { key: "status", label: columns.overdue, width: "14%" },
        { key: "waiting", label: columns.waitingOn, width: showManager ? "21%" : "29%" },
      ]}
      rows={rows}
      rowKey={(row) => row.employeeId}
      // On a phone: name and Overdue at the right, then progress and start date on one line, and who
      // it waits on only when a task is overdue. The manager is on the checklist (Story 12 check 11).
      phone={{
        end: (row) => (row.progress.overdue > 0 ? <StatusBadge kind="task" status="overdue" /> : null),
        line: (row) => (
          <VStack gap={1}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              {row.progress.percent === null ? (
                <Text type="supporting">{`${ONBOARDING_TEXT.noTasks} · ${VOCAB.joined(row.joinDate, today)} ${formatShortDate(row.joinDate, today)}`}</Text>
              ) : (
                <>
                  <VStack aria-hidden="true" width={64} className="ph-navy-bar">
                    <ProgressBar label={`${row.progress.percent}%`} isLabelHidden value={row.progress.percent} variant="accent" />
                  </VStack>
                  <Text type="supporting" hasTabularNumbers className="whitespace-nowrap">
                    {`${doneOfText(row.progress.done, row.progress.total)} · ${VOCAB.joined(row.joinDate, today)} ${formatShortDate(row.joinDate, today)}`}
                  </Text>
                </>
              )}
            </HStack>
            <WaitingCell row={row} />
          </VStack>
        ),
      }}
      renderCell={(row, key) => {
        switch (key) {
          case "name":
            return (
              // A name stays on one line at 1024 px and up (Story 12 check 41); its column has the room.
              <HStack gap={2} vAlign="center">
                <PersonAvatar name={row.fullName} size="md" />
                <span className="min-w-0 md:whitespace-nowrap">
                  <TextLink href={withFrom(`/onboarding/${row.employeeId}`, "onboarding")}>{row.fullName}</TextLink>
                </span>
              </HStack>
            );
          case "join":
            // One line where there is room; at tablet widths it wraps between words (check 26).
            return <span className="ph-nowrap-wide">{`${VOCAB.joined(row.joinDate, today)} ${formatShortDate(row.joinDate, today)}`}</span>;
          case "manager":
            return row.managerName ?? ONBOARDING_TEXT.noManager;
          case "progress":
            return row.progress.percent === null ? (
              <Text type="supporting">{ONBOARDING_TEXT.noTasks}</Text>
            ) : (
              <HStack gap={2} vAlign="center">
                {/* At tablet widths the words alone say it (check 26). */}
                <VStack aria-hidden="true" width={96} className="ph-navy-bar ph-wide-only">
                  <ProgressBar label={`${row.progress.percent}%`} isLabelHidden value={row.progress.percent} variant="accent" />
                </VStack>
                <Text type="supporting" hasTabularNumbers className="whitespace-nowrap">
                  {doneOfText(row.progress.done, row.progress.total)}
                </Text>
              </HStack>
            );
          case "status":
            return row.progress.overdue === 0 ? (
              <HStack gap={2} vAlign="center">
                <span className="ph-dot" aria-hidden="true" />
                <Text type="supporting" className="whitespace-nowrap">
                  {ONBOARDING_TEXT.onTrack}
                </Text>
              </HStack>
            ) : (
              <StatusBadge kind="task" status="overdue" />
            );
          default:
            return <WaitingCell row={row} />;
        }
      }}
    />
  );
}

/** Who must act on which overdue task, on up to two lines (006 Story 11; OB-2; check 39). Nothing when on track. */
function WaitingCell({ row }: { row: Row }) {
  if (row.progress.overdue === 0) return null;
  // The row already names the hire, so their own part reads "New hire" (each fact once, check 37).
  const line = waitingOnLine(row.waitingOn, row.progress.nextTask?.title ?? null, { hireName: ONBOARDING_TEXT.theHire, managerName: row.managerName });
  if (!line) return null;
  return (
    <span className="line-clamp-2 block min-w-0" title={line}>
      <Text type="supporting">{line}</Text>
    </span>
  );
}
