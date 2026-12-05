import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOverview } from "@/app/(app)/_home/overview";
import { HOME_TEXT, MY_LEAVE_PART_TEXT } from "@/components/home/text";
import { requestDays } from "@/components/leave/calendar-days";
import { BALANCE_TEXT } from "@/components/leave/text";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { LeaveDonut } from "@/components/ui/leave-donut";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { yearOf } from "@/lib/domain/leave-days";

/**
 * Home, "My leave" (Story 11 check 38): days left per limited type as small rings in a row (a type
 * with no limit says "No limit"), then a small month calendar of the person's own leave. The arrow
 * opens My leave. It reads the person's leave once (`loadOverview`).
 */
export async function MyLeavePart({
  grant,
  today,
  params,
}: {
  grant: Grant;
  today: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const { cards, requests } = await loadOverview(grant, yearOf(today));
  const month = calendarMonth(params.month, today);
  return (
    <SectionCard title={HOME_TEXT.headings.myLeave} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
      {cards.length === 0 ? (
        <EmptyList title={BALANCE_TEXT.noTypes} icon="calendar" />
      ) : (
        <VStack gap={4}>
          <HStack gap={4} wrap="wrap" vAlign="start">
            {cards.map((card) =>
              card.allocated !== null && card.allocated > 0 ? (
                <LeaveDonut key={card.leaveTypeId} name={card.name} allocated={card.allocated} used={card.used} pending={card.pending} />
              ) : (
                <div key={card.leaveTypeId} className="flex min-h-[72px] flex-col items-center justify-center gap-1">
                  <Text type="supporting" weight="medium">
                    {card.name}
                  </Text>
                  <Text type="supporting">{MY_LEAVE_PART_TEXT.noLimit}</Text>
                </div>
              ),
            )}
          </HStack>
          <div className="home-compact-calendar">
            <LeaveCalendar month={month} days={requestDays(requests, month)} today={today} nav={calendarNav("/", params, month, today)} />
          </div>
        </VStack>
      )}
    </SectionCard>
  );
}
