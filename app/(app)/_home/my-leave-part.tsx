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
  part = "both",
}: {
  /** "both": one card. "days" and "calendar": the two halves as cards of their own, for a page with room for two columns. */
  part?: "both" | "days" | "calendar";
  grant: Grant;
  today: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const { cards, requests } = await loadOverview(grant, yearOf(today));
  const month = calendarMonth(params.month, today);
  const donuts = (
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
  );
  const calendar = (
    <div className="home-compact-calendar">
      <LeaveCalendar month={month} days={requestDays(requests, month)} today={today} nav={calendarNav("/", params, month, today)} isCompact />
    </div>
  );
  if (cards.length === 0) {
    return (
      <SectionCard title={HOME_TEXT.headings.myLeave} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
        <EmptyList title={BALANCE_TEXT.noTypes} icon="calendar" />
      </SectionCard>
    );
  }
  if (part === "days") {
    return (
      <SectionCard title={HOME_TEXT.headings.daysLeft} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
        {donuts}
      </SectionCard>
    );
  }
  if (part === "calendar") {
    return (
      <SectionCard title={HOME_TEXT.headings.leaveMonth} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
        {calendar}
      </SectionCard>
    );
  }
  return (
    <SectionCard title={HOME_TEXT.headings.myLeave} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
      <VStack gap={4}>
        {donuts}
        {calendar}
      </VStack>
    </SectionCard>
  );
}
