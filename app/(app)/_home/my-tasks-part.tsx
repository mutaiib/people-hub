import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { addDays } from "@/lib/domain/dates";
import { HOME_TEXT, MY_TASKS_TEXT } from "@/components/home/text";
import { TasksSwitch } from "@/components/home/tasks-switch";
import { taskHref } from "@/components/onboarding/text";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { PersonCell } from "@/components/ui/person";
import { companyToday } from "@/components/ui/today";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyList } from "@/components/ui/states";
import type { listMyTasks } from "@/lib/data/onboarding";

type Task = Awaited<ReturnType<typeof listMyTasks>>[number];

/** The last day (Sunday) of the week that holds `date` (weeks run Monday to Sunday). */
function weekEnd(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(date, day === 0 ? 0 : 7 - day);
}

/** Home, "My tasks": the open tasks this person may mark done, behind one switch: overdue (when any), this week, next week, next month. */
export function MyTasksPart({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return null;

  const { columns, spans } = MY_TASKS_TEXT;
  const today = companyToday();
  const thisWeekEnd = weekEnd(today);
  const nextWeekEnd = addDays(thisWeekEnd, 7);
  const monthEnd = addDays(today, 31);

  const list = (rows: Task[]) =>
    rows.length === 0 ? (
      <EmptyList title={MY_TASKS_TEXT.emptySpan} />
    ) : (
      <DataList
        caption={MY_TASKS_TEXT.caption}
        columns={[
          { key: "task", label: columns.task, isMain: true },
          { key: "for", label: columns.for },
          { key: "due", label: columns.due },
        ]}
        rows={rows}
        rowKey={(task) => task.taskId}
        renderCell={(task, key) => {
          if (key === "task") {
            return (
              // A new hire's own contact and policy tasks open where they are done (006 Story 10).
              <Link href={(task.own && taskHref(task.title, task.employeeId)) || `/onboarding/${task.employeeId}`} isStandalone>
                {task.title}
              </Link>
            );
          }
          if (key === "for") return task.own ? MY_TASKS_TEXT.you : <PersonCell name={task.hireName} />;
          return (
            <HStack gap={2} vAlign="center" wrap="wrap">
              <DateText start={task.dueDate} today={today} relative="due" inline />
              {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
            </HStack>
          );
        }}
      />
    );

  const groups = [
    { key: "overdue", label: spans.overdue, rows: tasks.filter((t) => t.dueDate < today) },
    { key: "week", label: spans.week, rows: tasks.filter((t) => t.dueDate >= today && t.dueDate <= thisWeekEnd) },
    { key: "next", label: spans.next, rows: tasks.filter((t) => t.dueDate > thisWeekEnd && t.dueDate <= nextWeekEnd) },
    { key: "month", label: spans.month, rows: tasks.filter((t) => t.dueDate > nextWeekEnd && t.dueDate <= monthEnd) },
  ];
  return (
    <TasksSwitch
      title={HOME_TEXT.headings.myTasks}
      total={tasks.length}
      seeAll={{ label: HOME_TEXT.seeAll, href: "/onboarding" }}
      spans={groups
        // "Overdue" shows only when something is late.
        .filter((g) => g.key !== "overdue" || g.rows.length > 0)
        .map((g) => ({ key: g.key, label: g.label, count: g.rows.length, list: list(g.rows) }))}
    />
  );
}
