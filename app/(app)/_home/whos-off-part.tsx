import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOffMonth, loadOffWeek } from "@/app/(app)/_home/reads";
import { HOME_TEXT, WHOS_OFF_TEXT, weekLine } from "@/components/home/text";
import { formatShortDate } from "@/components/ui/format";
import { PersonAvatar } from "@/components/ui/person";
import { addDays } from "@/lib/domain/dates";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { TextLink } from "@/components/ui/link";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";
import type { Grant } from "@/lib/auth/guard";

/** Avatars shown in a day's stack; more show as "+N". */
const MAX_AVATARS = 5;

export type OffView = "week" | "month";


/** The view the address asks for: `?off=month`, or the week. */
export function readOffView(value: string | string[] | undefined): OffView {
  return value === "month" ? "month" : "week";
}

/**
 * Home, "Who's off" (Story 11 check 32), for managers and HR: one card with a Week | Month switch kept
 * in the address (`?off=`). Week: the Monday-to-Friday strip, then the names grouped by their dates.
 * Month: the month calendar (`?month=` picks the month). Only the leave the reads already limit to
 * what the viewer may see. The card stays off Home when nobody is off this week and this month.
 */
export async function WhosOffPart({
  grant,
  today,
  params,
}: {
  grant: Grant;
  today: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const view = readOffView(params.off);
  const currentKey = today.slice(0, 7);
  const key = view === "month" ? calendarMonth(params.month, today).key : currentKey;
  const [{ week, rows }, thisMonth, shown] = await Promise.all([
    loadOffWeek(grant, today),
    loadOffMonth(grant, currentKey, today),
    loadOffMonth(grant, key, today),
  ]);
  if (rows.length === 0 && thisMonth.days.every((day) => day.people.length === 0)) return null;

  const switcher = (
    <Switch
      label={WHOS_OFF_TEXT.switchLabel}
      param="off"
      defaultValue="week"
      value={view}
      size="sm"
      choices={[
        { value: "week", label: WHOS_OFF_TEXT.week },
        { value: "month", label: WHOS_OFF_TEXT.month },
      ]}
    />
  );

  if (view === "month") {
    const { month, days } = shown;
    const nav = calendarNav("/", params, month, today);
    return (
      <SectionCard title={HOME_TEXT.headings.whosOff} tools={switcher}>
        <LeaveCalendar
          month={month}
          today={today}
          nav={nav}
          hasAvatars
          aside={days.some((day) => day.people.length > 0) ? undefined : WHOS_OFF_TEXT.nobodyThisMonth}
          days={days.map((day) => ({
            date: day.date,
            weekend: day.weekend,
            holiday: day.holiday,
            entries: day.people.map((p) => ({ id: p.employeeId, label: p.fullName, waiting: p.waiting, halfDay: p.halfDay })),
          }))}
        />
      </SectionCard>
    );
  }

  // One row per working day: who is off that day (Story 11 check 37).
  const days = Array.from({ length: 5 }, (_, i) => addDays(week.start, i)).map((date) => ({
    date,
    people: rows.filter((row) => row.startDate <= date && row.endDate >= date),
  }));

  return (
    <SectionCard title={HOME_TEXT.headings.whosOff} tools={switcher} aside={weekLine(week.start, week.end)}>
      {rows.length === 0 ? (
        <Text type="supporting">{WHOS_OFF_TEXT.nobodyThisWeek}</Text>
      ) : (
        <VStack as="ul" gap={3}>
          {days.map(({ date, people }) => (
            <li key={date} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="w-24 shrink-0">
                <Text weight={date === today ? "bold" : "medium"} hasTabularNumbers>
                  {formatShortDate(date, today).replace(/ \w{3}( \d{4})?$/, "")}
                </Text>
              </span>
              {people.length === 0 ? (
                <Text type="supporting">{WHOS_OFF_TEXT.noOne}</Text>
              ) : (
                <>
                  <span className="flex w-40 shrink-0 items-center">
                    {people.slice(0, MAX_AVATARS).map((row, i) => (
                      <span key={row.employeeId} className={`inline-flex rounded-full bg-white ring-2 ring-white ${i > 0 ? "-ml-1" : ""}`}>
                        <PersonAvatar name={row.fullName} size="stack" />
                      </span>
                    ))}
                    {people.length > MAX_AVATARS ? (
                      <span className="ml-1">
                        <Text type="supporting">{`+${people.length - MAX_AVATARS}`}</Text>
                      </span>
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    {people.map((row, i) => (
                      <span key={`${row.employeeId} ${row.startDate}`}>
                        {i > 0 ? ", " : null}
                        <TextLink href={`/people/${row.employeeId}?from=home`}>{row.fullName}</TextLink>
                        {row.halfDay ? <Text type="supporting">{` ${WHOS_OFF_TEXT.halfDay}`}</Text> : null}
                      </span>
                    ))}
                  </span>
                </>
              )}
            </li>
          ))}
        </VStack>
      )}
    </SectionCard>
  );
}
