import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOffMonth, loadOffWeek } from "@/app/(app)/_home/reads";
import { HOME_TEXT, WHOS_OFF_TEXT, weekLine } from "@/components/home/text";
import { formatShortRange } from "@/components/ui/format";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { LeaveStrip, type StripRow } from "@/components/ui/leave-strip";
import { TextLink } from "@/components/ui/link";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";
import type { Grant } from "@/lib/auth/guard";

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

  const stripRows: StripRow[] = rows.map((row) => ({
    // One row per request, and a person has no two approved requests that start together.
    id: `${row.employeeId} ${row.startDate}`,
    name: row.fullName,
    start: row.startDate,
    end: row.endDate,
    halfDay: row.halfDay,
    status: "approved",
  }));
  // The names, grouped by their dates, so a date shows once (Story 11 check 32).
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const when = formatShortRange(row.startDate, row.endDate, row.halfDay, today);
    groups.set(when, [...(groups.get(when) ?? []), row]);
  }

  return (
    <SectionCard title={HOME_TEXT.headings.whosOff} tools={switcher} aside={weekLine(week.start, week.end)}>
      {rows.length === 0 ? (
        <Text type="supporting">{WHOS_OFF_TEXT.nobodyThisWeek}</Text>
      ) : (
        <VStack gap={4}>
          <LeaveStrip mode="week" from={week.start} today={today} rows={stripRows} label={WHOS_OFF_TEXT.stripLabel} />
          <VStack as="ul" gap={2}>
            {[...groups].map(([when, people]) => (
              <li key={when}>
                <Text type="supporting" hasTabularNumbers>
                  {when}
                </Text>
                <p>
                  {people.map((row, i) => (
                    <span key={`${row.employeeId} ${row.startDate}`}>
                      {i > 0 ? ", " : null}
                      <TextLink href={`/people/${row.employeeId}`}>{row.fullName}</TextLink>
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </VStack>
        </VStack>
      )}
    </SectionCard>
  );
}
