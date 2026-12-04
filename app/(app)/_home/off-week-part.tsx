import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { OFF_WEEK_TEXT, weekLine } from "@/components/home/text";
import { formatRequestDates } from "@/components/leave/text";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listOffThisWeek } from "@/lib/data/home";
import { todayInZone } from "@/lib/domain/dates";

/** Home, "Off this week": approved leave from Monday to Sunday. */
export async function OffWeekPart({ grant, emptyText }: { grant: Grant; emptyText: string }) {
  const { week, rows } = await listOffThisWeek(grant, todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
  const { columns } = OFF_WEEK_TEXT;

  return (
    <VStack gap={3}>
      <Text as="p">{weekLine(week.start, week.end)}</Text>
      {rows.length === 0 ? (
        <Text as="p">{emptyText}</Text>
      ) : (
        <Table hasHover>
          <VisuallyHidden as="caption">{OFF_WEEK_TEXT.caption}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>{columns.employee}</TableHeaderCell>
              <TableHeaderCell>{columns.dates}</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              // One row per request, and a person has no two approved requests that start together.
              <TableRow key={`${row.employeeId} ${row.startDate}`}>
                <TableCell>
                  <Link href={`/people/${row.employeeId}`} hasUnderline>
                    {row.fullName}
                  </Link>
                </TableCell>
                <TableCell>{formatRequestDates(row.startDate, row.endDate, row.halfDay)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </VStack>
  );
}
