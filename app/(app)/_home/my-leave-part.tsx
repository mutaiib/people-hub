import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOverview } from "@/app/(app)/_home/overview";
import { listHolidaysInMonth } from "@/lib/data/leave";
import { HOME_TEXT, MY_LEAVE_PART_TEXT } from "@/components/home/text";
import { requestDays } from "@/components/leave/calendar-days";
import { BALANCE_TEXT } from "@/components/leave/text";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { DonutLegend, LeaveDonut } from "@/components/ui/leave-donut";
import { SectionCard } from "@/components/ui/section-card";
import { MoreRow } from "@/app/(app)/_home/more-row";
import { TextLink } from "@/components/ui/link";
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
  isRoomy = false,
}: {
  /** Larger rings with more space between them (check 39): on for everyone on Home. */
  isRoomy?: boolean;
  /** "both": one card. "days" and "calendar": the two halves as cards of their own, for a page with room for two columns. */
  part?: "both" | "days" | "calendar";
  grant: Grant;
  today: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const { cards, requests } = await loadOverview(grant, yearOf(today));
  const month = calendarMonth(params.month, today);
  const monthHolidays = await listHolidaysInMonth(grant, month);
  // Only types with a yearly limit get a donut; Unpaid and other unlimited types have nothing to
  // count down (check 39). A narrow card shows 3, a half-width one 6; more go behind "+ N more".
  const limited = cards.filter((card) => card.allocated !== null && card.allocated > 0);
  const cap = part === "both" ? 3 : 6;
  const donuts =
    limited.length === 0 ? (
      <Text type="supporting">{MY_LEAVE_PART_TEXT.noLimit}</Text>
    ) : (
      <VStack gap={3}>
        {/* Roomy: the rings spread evenly across the card on one row (space-around, so the last never hugs the edge), in the narrow column and in a wide
            card alike, so a wide card has no empty half (check 34). */}
        {/* On a phone the rings sit in three even columns, the first at the card's left edge. */}
        <div className="ph-ring-row">
          <HStack gap={isRoomy ? 8 : 6} wrap="wrap" vAlign="start" hAlign={isRoomy ? "around" : undefined}>
            {limited.slice(0, cap).map((card) => (
              <LeaveDonut key={card.leaveTypeId} name={card.name} allocated={card.allocated ?? 0} used={card.used} pending={card.pending} size={!isRoomy ? "md" : part === "both" ? "lg" : "xl"} />
            ))}
          </HStack>
        </div>
        {/* A phone drops the key: each ring says "N waiting" under its name instead (Story 12 check 11). */}
        <div className="hidden md:block">
          <DonutLegend hasWaiting={limited.slice(0, cap).some((card) => card.pending > 0)} hasUsed={limited.slice(0, cap).some((card) => card.used > 0)} />
        </div>
        {limited.length > cap ? <MoreRow href="/my-leave" count={limited.length - cap} /> : null}
      </VStack>
    );
  const calendar = (
    <div className="home-compact-calendar">
      <LeaveCalendar month={month} days={requestDays(requests, month, monthHolidays)} today={today} nav={calendarNav("/", params, month, today)} isCompact />
    </div>
  );
  // On a phone the month is one link to My leave's Calendar tab, not a grid (Story 12 check 11).
  const calendarLink = (
    <p className="md:hidden">
      <TextLink href="/my-leave?tab=calendar">{MY_LEAVE_PART_TEXT.seeCalendar}</TextLink>
    </p>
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
        {/* The month card is dropped on a phone, so its link sits here (Story 12 check 11). */}
        <VStack gap={6}>
          {donuts}
          {calendarLink}
        </VStack>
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
      <VStack gap={6}>
        {donuts}
        {calendarLink}
        <div className="hidden md:block">{calendar}</div>
      </VStack>
    </SectionCard>
  );
}
