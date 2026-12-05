import type { ReactNode } from "react";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressMeter } from "@/components/onboarding/progress-meter";
import { CHECKLIST_TEXT, doneByText, ownerLabel, progressLine } from "@/components/onboarding/text";
import { todayInZone } from "@/lib/domain/dates";
import type { Progress } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";

type Task = {
  id: string;
  title: string;
  owner: OnboardingOwner;
  dueDate: string;
  doneBy: string | null;
  doneAt: string | null;
  doneByName: string | null;
  overdue: boolean;
};

type Props<T extends Task> = {
  tasks: T[];
  progress: Progress;
  /** For screen readers: whose checklist the table is. */
  caption: string;
  /** Shown instead of the progress line and the table when there are no tasks. */
  emptyText: string;
  /** The company time zone: the date a task was done is its date there. */
  timeZone: string;
  /** What goes in the last column. Without it the table has no such column. */
  renderAction?: (task: T) => ReactNode;
  /** Where a task is done, if it has such a place: its title then links there (006 Story 10). */
  taskHref?: (task: T) => string | undefined;
};

/** One person's checklist. It decides nothing about access: it shows what it is handed. */
export function Checklist<T extends Task>({
  tasks,
  progress,
  caption,
  emptyText,
  timeZone,
  renderAction,
  taskHref,
}: Props<T>) {
  if (tasks.length === 0) return <Text as="p">{emptyText}</Text>;

  const { columns } = CHECKLIST_TEXT;
  const today = todayInZone(timeZone, new Date());

  function status(task: T): ReactNode {
    if (task.doneBy !== null && task.doneAt !== null) {
      return doneByText(task.doneByName ?? "", todayInZone(timeZone, new Date(task.doneAt)));
    }
    return task.overdue ? <StatusBadge kind="task" status="overdue" /> : CHECKLIST_TEXT.toDo;
  }

  return (
    <VStack gap={3}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <ProgressMeter percent={progress.percent} />
        <Text>{progressLine(progress)}</Text>
      </HStack>
      <DataList
        inCard
        caption={caption}
        columns={[
          { key: "task", label: columns.task, isMain: true },
          { key: "owner", label: columns.owner },
          { key: "due", label: columns.due },
          { key: "status", label: columns.status },
        ]}
        rows={tasks}
        rowKey={(task) => task.id}
        actionLabel={CHECKLIST_TEXT.actions}
        renderCell={(task, key) => {
          switch (key) {
            case "task":
              return <TaskTitle title={task.title} href={taskHref?.(task)} />;
            case "owner":
              return ownerLabel(task.owner);
            case "due":
              return <DateText start={task.dueDate} today={today} relative={task.doneBy === null ? "due" : "none"} />;
            default:
              return status(task);
          }
        }}
        rowAction={renderAction}
      />
    </VStack>
  );
}

function TaskTitle({ title, href }: { title: string; href: string | undefined }) {
  if (!href) return title;
  return (
    <Link href={href} hasUnderline>
      {title}
    </Link>
  );
}
