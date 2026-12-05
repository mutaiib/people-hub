import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { MY_TASKS_TEXT } from "@/components/home/text";
import { taskHref } from "@/components/onboarding/text";
import { DataList } from "@/components/ui/data-list";
import { formatDate } from "@/components/ui/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyList } from "@/components/ui/states";
import type { listMyTasks } from "@/lib/data/onboarding";

/** Home, "My tasks": the open tasks this person may mark done. The page loads them. */
export function MyTasksPart({ tasks }: { tasks: Awaited<ReturnType<typeof listMyTasks>> }) {
  if (tasks.length === 0) return <EmptyList title={MY_TASKS_TEXT.empty} why={MY_TASKS_TEXT.emptyWhy} />;

  const { columns } = MY_TASKS_TEXT;

  return (
    <DataList
      caption={MY_TASKS_TEXT.caption}
      columns={[
        { key: "task", label: columns.task, isMain: true },
        { key: "for", label: columns.for },
        { key: "due", label: columns.due },
      ]}
      rows={tasks}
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
        if (key === "for") return task.own ? MY_TASKS_TEXT.you : task.hireName;
        return (
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text>{formatDate(task.dueDate)}</Text>
            {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
          </HStack>
        );
      }}
    />
  );
}
