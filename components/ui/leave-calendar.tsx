import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarShell } from "@/components/ui/calendar-shell";
import { dayLines } from "@/components/ui/day-lines";
import { DayTip } from "@/components/ui/day-tip";
import { FILLED, OUTLINED, StripKey, TODAY_RING } from "@/components/ui/leave-strip";
import { PersonAvatar } from "@/components/ui/person";
import { CALENDAR_TEXT } from "@/components/ui/text";
import { addDays } from "@/lib/domain/dates";
import { weekOf } from "@/lib/domain/home";

/**
 * One stretch of leave on a day. `label` is said in the tip ("Asha Mishra", "Annual leave"); `short`
 * is drawn in the cell when there are no avatars ("Annual").
 */
export type CalendarEntry = { id: string; label: string; short?: string; waiting: boolean; halfDay: boolean };
export type CalendarDay = { date: string; weekend: boolean; holiday: string | null; entries: CalendarEntry[] };
/** Where Previous, This month and Next go: an address each, or none when that month can't be shown. */
export type CalendarNav = { previous?: string; current?: string; next?: string };

/** Six weeks always, so the calendar keeps its height from one month to the next. */
const WEEKS = 6;

/**
 * The one month calendar of leave (Story 11 checks 22 and 33): a Monday-first grid, always six weeks
 * tall. Each day shows its number; approved days are filled and waiting days dashed, with the key in
 * words; weekends are dimmed, holidays named, today outlined, and a full day ends in "+N more". Each
 * day's tip says the date and everything on it, on hover, focus and tap; a day with something on it
 * is a tab stop named by those words. Previous and Next change the month in the address in place.
 * It reads nothing: the page gives it the days it already has.
 */
export function LeaveCalendar({
  month,
  days,
  today,
  nav,
  hasAvatars = false,
  perDay = 2,
  aside,
  hasKey = true,
}: {
  month: { key: string; start: string; end: string };
  days: CalendarDay[];
  today: string;
  nav: CalendarNav;
  /** Entries are people: each shows as an initials avatar. Otherwise each shows its short label. */
  hasAvatars?: boolean;
  /** Entries a day shows before "+N more". */
  perDay?: number;
  /** A short line after the month's name that keeps its place, such as "Nobody is off this month." */
  aside?: string;
  /** The approved and waiting key. Leave it out for a calendar of holidays only. */
  hasKey?: boolean;
}) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  const first = weekOf(month.start).start;
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i));

  return (
    <CalendarShell title={CALENDAR_TEXT.title(month.key)} aside={aside} nav={nav}>
      <VStack gap={3}>
        <div className="grid grid-cols-7 gap-1">
          {CALENDAR_TEXT.weekdays.map((name) => (
            <div key={name} aria-hidden="true" className="text-center">
              <Text type="supporting">{name}</Text>
            </div>
          ))}
          {cells.map((date) => {
            const inMonth = date >= month.start && date <= month.end;
            const day = inMonth ? byDate.get(date) : undefined;
            const cellClass = "flex h-[4.5rem] min-w-0 flex-col gap-0.5 overflow-hidden rounded-md p-1 md:h-24";
            if (!day) return <div key={date} aria-hidden="true" className={`${cellClass} opacity-0`} />;
            const entries = day.entries;
            return (
              <DayTip
                key={date}
                lines={dayLines(date, today, day)}
                isFocusable={entries.length > 0 || day.holiday !== null}
                className={`${cellClass} ${day.weekend ? "bg-[var(--color-border)]" : "bg-[color-mix(in_srgb,var(--color-border)_45%,transparent)]"} ${date === today ? TODAY_RING : ""}`}
              >
                <Text type="supporting" hasTabularNumbers weight={date === today ? "semibold" : undefined}>
                  {Number(date.slice(8))}
                </Text>
                {day.holiday ? (
                  <span className="min-w-0 truncate">
                    <Text type="supporting">{day.holiday}</Text>
                  </span>
                ) : null}
                {entries.length > 0 ? (
                  hasAvatars ? (
                    <div className="flex flex-wrap gap-0.5">
                      {entries.slice(0, perDay).map((e, i) => (
                        // A phone's cell has room for one avatar; the rest are counted below.
                        <span key={e.id} className={`${i > 0 ? "hidden md:inline-flex" : "inline-flex"} rounded-full p-0.5 ${e.waiting ? OUTLINED : FILLED}`}>
                          <span className="inline-flex rounded-full bg-[var(--color-background-card)]">
                            <span className="md:hidden">
                              <PersonAvatar name={e.label} size="xsm" />
                            </span>
                            <span className="hidden md:inline-flex">
                              <PersonAvatar name={e.label} size="sm" />
                            </span>
                          </span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-w-0 flex-col gap-0.5">
                      {entries.slice(0, perDay).map((e) => (
                        // A bar on a phone; the short label in it from tablet width up.
                        <span
                          key={e.id}
                          className={`block h-2 min-w-0 truncate rounded-sm px-1 text-sm leading-5 md:h-5 ${e.waiting ? OUTLINED : `${FILLED} text-[var(--color-on-accent)]`}`}
                        >
                          <span className="hidden md:inline">{`${e.halfDay ? "½ " : ""}${e.short ?? e.label}`}</span>
                        </span>
                      ))}
                    </div>
                  )
                ) : null}
                {/* With avatars a phone shows one and counts the rest; elsewhere the first `perDay` show. */}
                {(hasAvatars ? entries.length > 1 : entries.length > perDay) ? (
                  <Text type="supporting" hasTabularNumbers>
                    <span className="md:hidden">+{entries.length - (hasAvatars ? 1 : perDay)}</span>
                    {entries.length > perDay ? <span className="hidden md:inline">{CALENDAR_TEXT.more(entries.length - perDay)}</span> : null}
                  </Text>
                ) : null}
              </DayTip>
            );
          })}
        </div>
        {hasKey ? <StripKey showToday /> : null}
      </VStack>
    </CalendarShell>
  );
}
