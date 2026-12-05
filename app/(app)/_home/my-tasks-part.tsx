import { HStack } from "@astryxdesign/core/HStack";
import { HOME_TEXT, MY_TASKS_TEXT } from "@/components/home/text";
import { pickSpan, splitTasks, SPAN_KEYS } from "@/components/home/task-spans";
import { taskHref } from "@/components/onboarding/text";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { TextLink } from "@/components/ui/link";
import { PersonCell } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";
import { companyToday } from "@/components/ui/today";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyList } from "@/components/ui/states";
import type { listMyTasks } from "@/lib/data/onboarding";

type Task = Awaited<ReturnType<typeof listMyTasks>>[number];

/**
 * Home, "My tasks": the open tasks this person may mark done, behind one switch, This week | Next
 * week (006 Story 11 check 38). A late task shows in This week with its Overdue badge. The count in
 * the title is the tasks in the two views. The choice is in the address (`?tasks=`).
 */
export function MyTasksPart({ tasks, selected }: { tasks: Task[]; selected?: string }) {
  const { columns, spans } = MY_TASKS_TEXT;
  const today = companyToday();
  const groups = splitTasks(tasks, today);
  const total = groups.week.length + groups.next.length;
  if (total === 0) return null;

  const shown = pickSpan(selected);
  // The "For" column says who a task is for; a person's own tasks need no such word.
  const allOwn = [...groups.week, ...groups.next].every((task) => task.own);

  const rows = groups[shown];
  const list =
    rows.length === 0 ? (
      <EmptyList title={MY_TASKS_TEXT.emptySpan[shown]} />
    ) : (
      <DataList
        caption={MY_TASKS_TEXT.caption}
        columns={[
          { key: "task", label: columns.task, isMain: true },
          ...(allOwn ? [] : [{ key: "for", label: columns.for }]),
          { key: "due", label: columns.due },
        ]}
        rows={rows}
        rowKey={(task) => task.taskId}
        renderCell={(task, key) => {
          if (key === "task") {
            return (
              // A new hire's own contact and policy tasks open where they are done (006 Story 10).
              <TextLink href={(task.own && taskHref(task)) || `/onboarding/${task.employeeId}`}>{task.title}</TextLink>
            );
          }
          if (key === "for") return task.own ? MY_TASKS_TEXT.you : <PersonCell name={task.hireName} />;
          // A late task says so once, with its badge.
          return (
            <HStack gap={2} vAlign="center" wrap="wrap">
              <DateText start={task.dueDate} today={today} relative={task.overdue ? "none" : "due"} inline />
              {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
            </HStack>
          );
        }}
      />
    );

  const choices = SPAN_KEYS.map((key) => ({ value: key, label: spans[key] }));

  return (
    <SectionCard
      title={HOME_TEXT.headings.myTasks}
      count={total}
      href="/onboarding"
      linkLabel={HOME_TEXT.openOnboarding}
      tools={
        <Switch label={HOME_TEXT.headings.myTasks} param="tasks" defaultValue="week" value={shown} choices={choices} size="sm" />
      }
    >
      {list}
    </SectionCard>
  );
}
