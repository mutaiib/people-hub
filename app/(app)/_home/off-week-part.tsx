import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formatShortRange } from "@/components/ui/format";
import { LeaveStrip, type StripRow } from "@/components/ui/leave-strip";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { TextLink } from "@/components/ui/link";
import { companyToday } from "@/components/ui/today";
import type { Grant } from "@/lib/auth/guard";
import { loadOffWeek } from "@/app/(app)/_home/reads";
import { OFF_WEEK_TEXT } from "@/components/home/text";

/**
 * Home, "Off this week": the Monday-to-Friday strip of who is off each day (a day with many shows
 * the first few and "+N more"), then the names with their dates. Approved leave only, and only
 * people the viewer may see: the rows come that way.
 */
export async function OffWeekPart({ grant, heading, aside }: { grant: Grant; heading: string; aside: string }) {
  const today = companyToday();
  const { week, rows } = await loadOffWeek(grant, today);

  // Nobody off: the card stays off Home.
  if (rows.length === 0) return null;

  const stripRows: StripRow[] = rows.map((row) => ({
    // One row per request, and a person has no two approved requests that start together.
    id: `${row.employeeId} ${row.startDate}`,
    name: row.fullName,
    start: row.startDate,
    end: row.endDate,
    halfDay: row.halfDay,
    status: "approved",
  }));

  return (
    <SectionCard title={heading} aside={aside}>
      <VStack gap={4}>
        <LeaveStrip mode="week" from={week.start} today={today} rows={stripRows} label={OFF_WEEK_TEXT.stripLabel} />
        <ListRows
          rows={rows.map((row) => ({
            key: `${row.employeeId} ${row.startDate}`,
            start: <PersonAvatar name={row.fullName} />,
            middle: <TextLink href={`/people/${row.employeeId}`}>{row.fullName}</TextLink>,
            end: <Text type="supporting">{formatShortRange(row.startDate, row.endDate, row.halfDay, today)}</Text>,
          }))}
        />
      </VStack>
    </SectionCard>
  );
}
