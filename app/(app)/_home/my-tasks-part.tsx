import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { addDays } from "@/lib/domain/dates";
import { MY_TASKS_TEXT } from "@/components/home/text";
import { taskHref } from "@/components/onboarding/text";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { PersonCell } from "@/components/ui/person";
import { companyToday } from "@/components/ui/today";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyList } from "@/components/ui/states";
import type { listMyTasks } from "@/lib/data/onboarding";

type Task = Awaited<ReturnType<typeof listMyTasks>>[number];

const SHOWN = 6;

/** The group a task falls in, as the design has them: overdue, next week, later this month, later. */
function groupOf(task: Task, today: string): string {
  if (task.dueDate < today) return "Overdue";
  if (task.dueDate <= addDays(today, 7)) return "Next week";
  if (task.dueDate.slice(0, 7) === today.slice(0, 7)) return "Later this month";
  return "Later";
}

/** Home, "My tasks": the open tasks this person may mark done, in groups. The first few show; the rest sit under "Show N more". */
export function MyTasksPart({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return <EmptyList title={MY_TASKS_TEXT.empty} why={MY_TASKS_TEXT.emptyWhy} />;

  const { columns } = MY_TASKS_TEXT;
  const today = companyToday();

  const list = (rows: Task[]) => {
    const groups = new Map<string, Task[]>();
    for (const task of rows) groups.set(groupOf(task, today), [...(groups.get(groupOf(task, today)) ?? []), task]);
    return (
      <VStack gap={3}>
        {[...groups].map(([label, group]) => (
          <VStack key={label} gap={1}>
            <Text type="supporting" weight="semibold">
              {label} · {group.length}
            </Text>
            <DataList
              caption={`${MY_TASKS_TEXT.caption}: ${label}`}
              columns={[
                { key: "task", label: columns.task, isMain: true },
                { key: "for", label: columns.for },
                { key: "due", label: columns.due },
              ]}
              rows={group}
              rowKey={(task) => task.taskId}
              renderCell={(task, key) => {
        if (key === "task") {
          return (
            // A new hire's own contact and policy tasks open where they are done (006 Story 10).
            <Link href={(task.own && taskHref(task.title, task.employeeId)) || `/onboarding/${task.employeeId}`} hasUnderline>
              {task.title}
            </Link>
          );
        }
        if (key === "for") return task.own ? MY_TASKS_TEXT.you : <PersonCell name={task.hireName} />;
        return (
          <HStack gap={2} vAlign="center" wrap="wrap">
            <DateText start={task.dueDate} today={today} relative="due" />
            {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
          </HStack>
        );
      }}
            />
          </VStack>
        ))}
      </VStack>
    );
  };

  const rest = tasks.slice(SHOWN);
  return (
    <VStack gap={3}>
      {list(tasks.slice(0, SHOWN))}
      {rest.length > 0 ? (
        <Collapsible defaultIsOpen={false} trigger={`Show ${rest.length} more`}>
          {list(rest)}
        </Collapsible>
      ) : null}
    </VStack>
  );
}
