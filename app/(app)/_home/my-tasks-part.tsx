import { Badge } from "@astryxdesign/core/Badge";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { MY_TASKS_TEXT } from "@/components/home/text";
import { formatDate } from "@/components/leave/text";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listMyTasks } from "@/lib/data/onboarding";
import { todayInZone } from "@/lib/domain/dates";

/** Home, "My tasks": the open tasks this person may mark done. */
export async function MyTasksPart({ grant }: { grant: Grant }) {
  const tasks = await listMyTasks(grant, todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
  if (tasks.length === 0) return <Text as="p">{MY_TASKS_TEXT.empty}</Text>;

  const { columns } = MY_TASKS_TEXT;

  return (
    <Table hasHover>
      <VisuallyHidden as="caption">{MY_TASKS_TEXT.caption}</VisuallyHidden>
      <TableHeader>
        <TableRow>
          <TableHeaderCell>{columns.task}</TableHeaderCell>
          <TableHeaderCell>{columns.for}</TableHeaderCell>
          <TableHeaderCell>{columns.due}</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <TableRow key={task.taskId}>
            <TableCell>
              <Link href={`/onboarding/${task.employeeId}`} hasUnderline>
                {task.title}
              </Link>
            </TableCell>
            <TableCell>{task.own ? MY_TASKS_TEXT.you : task.hireName}</TableCell>
            <TableCell>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text>{formatDate(task.dueDate)}</Text>
                {task.overdue ? <Badge variant="warning" label={MY_TASKS_TEXT.overdueBadge} /> : null}
              </HStack>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
