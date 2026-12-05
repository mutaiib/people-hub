import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { requestDays } from "@/components/leave/calendar-days";
import { RequestGroups } from "@/components/leave/request-groups";
import { REQUESTS_TEXT } from "@/components/leave/text";
import { LeaveCalendar, type CalendarNav } from "@/components/ui/leave-calendar";
import { ViewSwitch, type LeaveView } from "@/components/ui/view-switch";

type Groups = React.ComponentProps<typeof RequestGroups>;

/**
 * The Requests part of My leave and a person's leave (006 Story 11 checks 33 and 37): a title with
 * List | Calendar beside it, then the groups or the month. The list shows first.
 */
export function RequestsView({
  view,
  month,
  nav,
  ...groups
}: { view: LeaveView; month: { key: string; start: string; end: string }; nav: CalendarNav } & Groups) {
  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2}>{REQUESTS_TEXT.heading}</Heading>
        <ViewSwitch defaultLabel={REQUESTS_TEXT.listView} value={view} />
      </HStack>
      {view === "calendar" ? (
        <LeaveCalendar month={month} days={requestDays(groups.requests, month)} today={groups.today} nav={nav} />
      ) : (
        <RequestGroups {...groups} />
      )}
    </VStack>
  );
}
