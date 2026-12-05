import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { OFF_WEEK_TEXT, weekLine } from "@/components/home/text";
import { DateText } from "@/components/ui/date-text";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
import { EmptyList } from "@/components/ui/states";
import { companyToday } from "@/components/ui/today";
import type { Grant } from "@/lib/auth/guard";
import { listOffThisWeek } from "@/lib/data/home";

/** Home, "Off this week": approved leave from Monday to Sunday, one row each. */
export async function OffWeekPart({ grant, emptyText }: { grant: Grant; emptyText: string }) {
  const today = companyToday();
  const { week, rows } = await listOffThisWeek(grant, today);

  const weekText = (
    <Text as="p" type="supporting">
      {weekLine(week.start, week.end)}
    </Text>
  );
  if (rows.length === 0) {
    return (
      <VStack gap={2}>
        {weekText}
        <EmptyList title={emptyText} why={OFF_WEEK_TEXT.emptyWhy} />
      </VStack>
    );
  }

  return (
    <VStack gap={2}>
    {weekText}
    <ListRows
      rows={rows.map((row) => ({
        // One row per request, and a person has no two approved requests that start together.
        key: `${row.employeeId} ${row.startDate}`,
        start: <PersonAvatar name={row.fullName} />,
        middle: (
          <Link href={`/people/${row.employeeId}`} isStandalone>
            <Text weight="medium">{row.fullName}</Text>
          </Link>
        ),
        end: <DateText start={row.startDate} end={row.endDate} halfDay={row.halfDay} today={today} relative="none" />,
      }))}
    />
    </VStack>
  );
}
