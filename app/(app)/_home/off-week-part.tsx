import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { OFF_WEEK_TEXT, weekLine } from "@/components/home/text";
import { DataList } from "@/components/ui/data-list";
import { formatRequestDates } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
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
        <EmptyList title={emptyText} why={OFF_WEEK_TEXT.emptyWhy} />
      ) : (
        <DataList
          caption={OFF_WEEK_TEXT.caption}
          columns={[
            { key: "employee", label: columns.employee, isMain: true },
            { key: "dates", label: columns.dates },
          ]}
          rows={rows}
          // One row per request, and a person has no two approved requests that start together.
          rowKey={(row) => `${row.employeeId} ${row.startDate}`}
          renderCell={(row, key) =>
            key === "employee" ? (
              <Link href={`/people/${row.employeeId}`} hasUnderline>
                {row.fullName}
              </Link>
            ) : (
              formatRequestDates(row.startDate, row.endDate, row.halfDay)
            )
          }
        />
      )}
    </VStack>
  );
}
