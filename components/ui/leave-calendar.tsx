import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarShell } from "@/components/ui/calendar-shell";
import { dayLines } from "@/components/ui/day-lines";
import { DayTip } from "@/components/ui/day-tip";
import { FILLED, OUTLINED, StripKey, TODAY_RING } from "@/components/ui/leave-strip";
import { PersonAvatar } from "@/components/ui/person";
import { RovingGrid } from "@/components/ui/roving-grid";
import { CALENDAR_TEXT } from "@/components/ui/text";
import { formatShortDate } from "@/components/ui/format";
import type { CalendarBase } from "@/components/ui/calendar-nav";
import { addDays } from "@/lib/domain/dates";
import { weekOf } from "@/lib/domain/home";

/**
 * One stretch of leave on a day. `label` is said in the tip ("Asha Mishra", "Annual leave"); `short`
 * is drawn in the cell when there are no avatars ("Annual").
 */
export type CalendarEntry = { id: string; label: string; short?: string; waiting: boolean; halfDay: boolean };
export type CalendarDay = { date: string; weekend: boolean; holiday: string | null; entries: CalendarEntry[] };
/** Where Previous, This month and Next go: an address each, or none when that month can't be shown. */
export type CalendarNav = { previous?: string; current?: string; next?: string; base?: CalendarBase };

/** Six weeks tall always, so the calendar keeps its height from one month to the next. */
const WEEKS = 6;

const CHIP = "block min-w-0 truncate rounded-sm px-1 text-sm leading-[18px]";

/**
 * The one month calendar of leave (Story 11 checks 22, 33 and 37): a Monday-first grid, always six
 * weeks tall. Cells are light with thin borders, weekends tinted, today ringed. Leave fills its cell
 * as a labelled chip ("Casual · waiting" dashed, "Casual" solid), or as avatars with "+N" on a
 * calendar of people, which keeps a small key because faces carry no words. Holidays are named.
 * Rows are about 72 px at 1440 and 44 px at 390; on a phone a chip is a bar and the words are in the
 * day's tip. Each day's tip says the date and everything on it, on hover, focus and tap; every day is named by
 * its tip's words; the days are one tab stop and the arrow keys move between them (RovingGrid). Previous and Next change the month in the
 * address in place. It reads nothing: the page gives it the days it already has.
 */
export function LeaveCalendar({
  month,
  days,
  today,
  nav,
  hasAvatars = false,
  perDay = 2,
  aside,
  isCompact = false,
}: {
  month: { key: string; start: string; end: string };
  days: CalendarDay[];
  today: string;
  nav: CalendarNav;
  /** Entries are people: each shows as an initials avatar. Otherwise each shows its short label as a chip. */
  hasAvatars?: boolean;
  /** Entries a day shows before "+N". */
  perDay?: number;
  /** A short line after the month's name that keeps its place, such as "Nobody is off this month." */
  aside?: string;
  /** Home's small calendar: no spacer under the last week, so the card ends there. */
  isCompact?: boolean;
}) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  const first = weekOf(month.start).start;
  // Only the month's own weeks are drawn, so the key sits right under them; the weeks left over
  // become space after the key, so the calendar keeps its six-week height.
  const weeks = Array.from({ length: WEEKS }, (_, w) => w).filter((w) => addDays(first, w * 7) <= month.end).length;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i));
  // The one tab stop: today when it is in this month, else the first day.
  const stop = today >= month.start && today <= month.end ? today : month.start;
  // The month's count, worked out from the days given: days off on a calendar of one person, people on a calendar of people.
  const inMonth = days.filter((day) => day.date >= month.start && day.date <= month.end && day.entries.length > 0);
  const count = hasAvatars ? new Set(inMonth.flatMap((day) => day.entries.map((e) => e.id))).size : inMonth.length;
  // One person's month: a day with any approved leave is "off"; a day with only waiting leave is "waiting" (not counted as off).
  const waitingDays = inMonth.filter((day) => day.entries.every((e) => e.waiting)).length;
  // A calendar of people counts the same way: someone with any approved leave this month is off (v1.2.1).
  const peopleOff = new Set(inMonth.flatMap((day) => day.entries.filter((e) => !e.waiting).map((e) => e.id))).size;
  const countText = count > 0 ? (hasAvatars ? CALENDAR_TEXT.peopleOffWaiting(peopleOff, count - peopleOff) : (isCompact ? CALENDAR_TEXT.daysOffShort : CALENDAR_TEXT.daysOffWaiting)(count - waitingDays, waitingDays)) : undefined;
  // The month's holidays: named in their cells from tablet width up, in a list under a phone's grid.
  const holidays = days.filter((day) => day.holiday !== null && day.date >= month.start && day.date <= month.end);
  const shownEach = hasAvatars ? perDay : Math.min(perDay, 2);

  return (
    <CalendarShell title={CALENDAR_TEXT.title(month.key)} aside={aside ?? countText} nav={nav} month={month.key}>
      <VStack gap={3}>
        <RovingGrid className="grid grid-cols-7 gap-1">
          {CALENDAR_TEXT.weekdays.map((name) => (
            <div key={name} aria-hidden="true" className="text-center">
              <Text type="supporting">{name}</Text>
            </div>
          ))}
          {cells.map((date) => {
            const inMonth = date >= month.start && date <= month.end;
            const day = inMonth ? byDate.get(date) : undefined;
            const cellClass = "flex h-11 min-w-0 flex-col gap-0.5 overflow-hidden rounded-md border border-[var(--color-border)] p-1 md:h-[72px]";
            if (!day) return <div key={date} aria-hidden="true" className={`${cellClass} opacity-0`} />;
            const entries = day.entries;
            const extra = entries.length - shownEach;
            return (
              <DayTip
                key={date}
                lines={dayLines(date, today, day)}
                isFocusable
                roving={date === stop ? "stop" : "arrow"}
                date={date}
                className={`${cellClass} ${day.weekend ? "bg-[color-mix(in_srgb,var(--color-border)_35%,var(--color-background-card))]" : "bg-[var(--color-background-card)]"} ${date === today ? TODAY_RING : ""}`}
              >
                <span className="flex min-w-0 items-baseline gap-1 leading-4">
                  <Text type="supporting" hasTabularNumbers weight={date === today ? "semibold" : undefined}>
                    {Number(date.slice(8))}
                  </Text>
                </span>
                {day.holiday ? (
                  // A named holiday is a grey chip: a bar on a phone, the name from tablet width up.
                  <span className={`${CHIP} h-2 bg-[var(--color-border)] md:h-5`}>
                    <span className="hidden md:inline">{day.holiday}</span>
                  </span>
                ) : null}
                {entries.length > 0 ? (
                  hasAvatars ? (
                    <div className="flex min-w-0 items-center gap-0.5">
                      {entries.slice(0, shownEach).map((e, i) => (
                        // A phone's cell has room for one avatar; the rest are counted.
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
                      {entries.length > 1 ? (
                        <Text type="supporting" hasTabularNumbers>
                          <span className="md:hidden">+{entries.length - 1}</span>
                          {extra > 0 ? <span className="hidden md:inline">+{extra}</span> : null}
                        </Text>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex min-w-0 flex-col gap-0.5">
                      {entries.slice(0, shownEach).map((e) => {
                        const words = `${e.halfDay ? "½ " : ""}${e.short ?? e.label}${e.waiting ? " · waiting" : ""}`;
                        return (
                          // A bar on a phone; the words in it from tablet width up. Waiting is dashed, approved solid.
                          <span key={e.id} className={`${CHIP} h-2 md:h-6 ${e.waiting ? OUTLINED : `${FILLED} text-[var(--color-on-accent)]`}`}>
                            <span className="hidden md:inline">{words}</span>
                          </span>
                        );
                      })}
                      {extra > 0 ? (
                        <Text type="supporting" hasTabularNumbers>
                          +{extra}
                        </Text>
                      ) : null}
                    </div>
                  )
                ) : null}
              </DayTip>
            );
          })}
        </RovingGrid>
        {hasAvatars ? <StripKey showToday={false} showHoliday={holidays.length > 0} /> : null}
        {isCompact && !hasAvatars ? <CompactKey /> : null}
      </VStack>
      {/* One row's height and its gap for each week the month didn't need. A phone's list of the
          month's holidays sits in that room, so it moves nothing in a short month (v1.2.1). */}
      <div style={weeks < WEEKS && !isCompact ? { minHeight: `calc(${WEEKS - weeks} * var(--ph-week))` } : undefined} className="[--ph-week:3rem] md:[--ph-week:76px]">
        {holidays.length > 0 ? (
          <ul aria-label={CALENDAR_TEXT.holidaysLabel} className="flex flex-col gap-1 pt-3 md:hidden">
            {holidays.map((day) => (
              <li key={day.date} className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-2 w-4 shrink-0 rounded-sm bg-[var(--color-border)]" />
                <Text type="supporting" hasTabularNumbers>
                  {CALENDAR_TEXT.holidayLine(formatShortDate(day.date, today), day.holiday ?? "")}
                </Text>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </CalendarShell>
  );
}

/**
 * The key under Home's small month, where a day's leave is a bar with no words: solid is off, light
 * is waiting, grey is a company holiday. It always shows, so nothing moves when the month changes.
 */
function CompactKey() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex items-center gap-1">
        <span aria-hidden="true" className={`inline-block h-1.5 w-4 rounded-sm ${FILLED}`} />
        <Text type="supporting">{CALENDAR_TEXT.keyApproved}</Text>
      </span>
      <span className="flex items-center gap-1">
        <span aria-hidden="true" className="inline-block h-1.5 w-4 rounded-sm bg-[color-mix(in_srgb,var(--color-accent)_35%,transparent)]" />
        <Text type="supporting">{CALENDAR_TEXT.keyWaiting}</Text>
      </span>
      <span className="flex items-center gap-1">
        <span aria-hidden="true" className="inline-block h-1.5 w-4 rounded-sm bg-[var(--color-border)]" />
        <Text type="supporting">{CALENDAR_TEXT.keyHoliday}</Text>
      </span>
    </div>
  );
}
