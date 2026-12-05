import { Avatar } from "@astryxdesign/core/Avatar";
import { AvatarGroup } from "@astryxdesign/core/AvatarGroup";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formatShortRange, formatWeekday } from "@/components/ui/format";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { companyToday } from "@/components/ui/today";
import type { Grant } from "@/lib/auth/guard";
import { loadOffWeek } from "@/app/(app)/_home/reads";
import { addDays } from "@/lib/domain/dates";

/**
 * Home, "Off this week": a Monday-to-Friday strip with the avatars of who is off each day, then the
 * names with their dates. Approved leave only, as the data gives it.
 */
export async function OffWeekPart({ grant, heading, aside }: { grant: Grant; heading: string; aside: string }) {
  const today = companyToday();
  const { week, rows } = await loadOffWeek(grant, today);

  // Nobody off: the card stays off Home (the figure above already says 0).
  if (rows.length === 0) return null;

  const days = [0, 1, 2, 3, 4].map((n) => addDays(week.start, n));
  const offOn = (day: string) => rows.filter((row) => row.startDate <= day && row.endDate >= day);

  return (
    <SectionCard title={heading} aside={aside}>
    <VStack gap={3}>
      <div aria-hidden="true" className="grid grid-cols-5 gap-1">
        {days.map((day) => {
          const off = offOn(day);
          return (
            <VStack key={day} gap={1} hAlign="center">
              <Text type="supporting" weight={day === today ? "semibold" : undefined}>
                {formatWeekday(day)}
              </Text>
              {off.length === 0 ? (
                <Text type="supporting">–</Text>
              ) : (
                <VStack gap={0} hAlign="center">
                  <AvatarGroup size="sm">
                    {off.slice(0, 3).map((row) => (
                      <Avatar key={row.employeeId} name={row.fullName} alt="" tooltip={false} />
                    ))}
                  </AvatarGroup>
                  {off.length > 3 ? (
                    <Text type="supporting" hasTabularNumbers>
                      +{off.length - 3}
                    </Text>
                  ) : null}
                </VStack>
              )}
            </VStack>
          );
        })}
      </div>
      <ListRows
        rows={rows.map((row) => ({
          // One row per request, and a person has no two approved requests that start together.
          key: `${row.employeeId} ${row.startDate}`,
          start: <PersonAvatar name={row.fullName} />,
          middle: (
            <Link href={`/people/${row.employeeId}`} isStandalone>
              {row.fullName}
            </Link>
          ),
          end: <Text type="supporting">{formatShortRange(row.startDate, row.endDate, row.halfDay, today)}</Text>,
        }))}
      />
    </VStack>
    </SectionCard>
  );
}
