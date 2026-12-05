import { VStack } from "@astryxdesign/core/VStack";
import { loadOffMonth } from "@/app/(app)/_home/reads";
import { requestDays } from "@/components/leave/calendar-days";
import type { RequestRow } from "@/components/leave/request-table";
import { MY_LEAVE_TEXT } from "@/components/leave/text";
import { calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { Switch } from "@/components/ui/switch";
import type { Grant } from "@/lib/auth/guard";
import type { Month } from "@/lib/domain/off-month";
import { PendingRegion } from "@/components/ui/view-change";

/**
 * The Calendar tab of My leave (006 Story 11 check 38). Mine shows the person's own requests.
 * Managers and HR also get Mine | Team: Team is the month of who is off, as Home's month view was,
 * read only with the grant `leave.list_off_week` gave. With no grant there is no switch and Mine
 * shows, whatever the address says.
 */
export async function CalendarTab({
  teamGrant,
  who,
  month,
  today,
  query,
  requests,
  holidays,
}: {
  teamGrant: Grant | null;
  who: "mine" | "team";
  month: Month;
  today: string;
  query: Record<string, string | string[] | undefined>;
  requests: RequestRow[];
  /** The company holidays in the month: their days carry the name. */
  holidays: { date: string; name: string }[];
}) {
  const nav = calendarNav("/my-leave", query, month, today);
  const team = teamGrant && who === "team" ? await loadOffMonth(teamGrant, month.key, today) : null;
  return (
    <VStack gap={4}>
      {teamGrant ? (
        <div>
          <Switch
            label={MY_LEAVE_TEXT.calendarWhoLabel}
            param="who"
            defaultValue="mine"
            value={team ? "team" : "mine"}
            size="sm"
            region="calendar-who"
            choices={[
              { value: "mine", label: MY_LEAVE_TEXT.calendarMine },
              { value: "team", label: MY_LEAVE_TEXT.calendarTeam },
            ]}
          />
        </div>
      ) : null}
      {/* Mine | Team drives the calendar under it: it dims while the other loads (check 35). */}
      <PendingRegion region="calendar-who">
      {team ? (
        <LeaveCalendar
          month={team.month}
          today={today}
          nav={nav}
          hasAvatars
          aside={team.days.some((day) => day.people.length > 0) ? undefined : MY_LEAVE_TEXT.nobodyThisMonth}
          days={team.days.map((day) => ({
            date: day.date,
            weekend: day.weekend,
            holiday: day.holiday,
            entries: day.people.map((p) => ({ id: p.employeeId, label: p.fullName, waiting: p.waiting, halfDay: p.halfDay })),
          }))}
        />
      ) : (
        <LeaveCalendar month={month} days={requestDays(requests, month, holidays)} today={today} nav={nav} />
      )}
      </PendingRegion>
    </VStack>
  );
}
