import type { ReactNode } from "react";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { TextLink } from "@/components/ui/link";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { SectionCard } from "@/components/ui/section-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { EmptyList } from "@/components/ui/states";
import { formatShortDate } from "@/components/ui/format";
import { CHECKLIST_TEXT, ownerLabel } from "@/components/onboarding/text";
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
  if (tasks.length === 0) return <EmptyList title={emptyText} icon="checklist" />;

  const { columns } = CHECKLIST_TEXT;
  const today = todayInZone(timeZone, new Date());

  const todo = tasks.filter((task) => task.doneBy === null);
  const done = tasks.filter((task) => task.doneBy !== null);

  function status(task: T): ReactNode {
    if (task.doneBy !== null && task.doneAt !== null) {
      return (
        <VStack gap={0}>
          <Text>{task.doneByName ?? ""}</Text>
          <Text type="supporting" hasTabularNumbers>
            {formatShortDate(todayInZone(timeZone, new Date(task.doneAt)), today)}
          </Text>
        </VStack>
      );
    }
    return task.overdue ? <StatusBadge kind="task" status="overdue" /> : <Text type="supporting">{CHECKLIST_TEXT.toDo}</Text>;
  }

  function group(rows: T[], label: string, name: string, isDone: boolean) {
    return (
      <SectionCard title={label} count={rows.length}>
        <DataList
          caption={`${caption} · ${name}`}
          columns={[
            { key: "task", label: columns.task, isMain: true },
            { key: "owner", label: columns.owner },
            { key: "due", label: columns.due },
            { key: "status", label: isDone ? columns.doneBy : columns.status },
          ]}
          rows={rows}
          rowKey={(task) => task.id}
          actionLabel={CHECKLIST_TEXT.actions}
          renderCell={(task, key) => {
            switch (key) {
              case "task":
                return <TaskTitle title={task.title} href={taskHref?.(task)} />;
              case "owner":
                return ownerLabel(task.owner);
              case "due":
                return <DateText start={task.dueDate} today={today} relative={task.doneBy === null && !task.overdue ? "due" : "none"} />;
              default:
                return status(task);
            }
          }}
          rowAction={renderAction}
        />
      </SectionCard>
    );
  }

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <VStack aria-hidden="true" width={256} maxWidth="100%">
          <ProgressBar label={`${progress.percent ?? 0}%`} isLabelHidden value={progress.percent ?? 0} variant="accent" />
        </VStack>
        <Text weight="semibold" hasTabularNumbers>
          {progress.done}/{progress.total}
        </Text>
        {progress.overdue > 0 ? <StatusBadge kind="task" status="overdue" /> : null}
      </HStack>
      {todo.length > 0 ? group(todo, CHECKLIST_TEXT.toDo, "to do", false) : null}
      {done.length > 0 ? group(done, CHECKLIST_TEXT.doneBadge, "done", true) : null}
    </VStack>
  );
}

function TaskTitle({ title, href }: { title: string; href: string | undefined }) {
  if (!href) return title;
  return (
    <TextLink href={href} inSentence>
      {title}
    </TextLink>
  );
}
