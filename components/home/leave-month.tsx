import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { MONTH_TEXT } from "@/components/home/text";
import { formatShortDate } from "@/components/ui/format";
import { StripKey } from "@/components/ui/leave-strip";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { addDays } from "@/lib/domain/dates";
import { monthOf, type Month, type OffDay } from "@/lib/domain/off-month";

/** People a day shows before "+N more". */
const SHOWN = 2;
/** Six weeks always, so the card keeps its height from one month to the next. */
const WEEKS = 6;

const FILLED = "bg-[var(--color-accent)]";
const OUTLINED = "border-2 border-dashed border-[var(--color-accent)] bg-transparent";

function mondayOnOrBefore(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

/** The words of one day for a screen reader, or null when nothing happens on it. */
function dayParts(day: OffDay): string[] {
  const parts: string[] = [];
  if (day.holiday) parts.push(`holiday, ${day.holiday}`);
  for (const p of day.people) {
    parts.push(`${p.fullName}${p.halfDay ? `, ${MONTH_TEXT.halfDay}` : ""}, ${p.waiting ? "waiting" : "approved"}`);
  }
  return parts;
}

/**
 * Home, "Who is off this month": a month grid for managers and HR (check 22). Each day shows who is
 * off as initials, the first few and "+N more"; weekends are dimmed, holidays named, waiting days
 * outlined. Previous and next month are in the address (`?month=YYYY-MM`). It shows only the leave
 * the read already limits to what the viewer may see. The grid is always six weeks tall.
 */
export function LeaveMonth({
  month,
  days,
  today,
  params,
}: {
  month: Month;
  days: OffDay[];
  today: string;
  /** The rest of the address, kept when the month changes. */
  params: Record<string, string | string[] | undefined>;
}) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  const first = mondayOnOrBefore(month.start);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i));

  const currentKey = today.slice(0, 7);
  const href = (key: string) => {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) if (typeof value === "string" && name !== "month") query.set(name, value);
    if (key !== currentKey) query.set("month", key);
    const text = query.toString();
    return text ? `/?${text}` : "/";
  };
  const previousKey = addDays(month.start, -1).slice(0, 7);
  const nextKey = addDays(month.end, 1).slice(0, 7);
  const canPrevious = monthOf(previousKey, today) !== null;
  const canNext = monthOf(nextKey, today) !== null;
  const anyone = days.some((day) => day.people.length > 0);

  return (
    <SectionCard
      title={MONTH_TEXT.heading}
      tools={
        <HStack gap={2} vAlign="center">
          <Button label={MONTH_TEXT.previous} href={canPrevious ? href(previousKey) : undefined} isDisabled={!canPrevious} variant="secondary" size="sm" />
          <Button label={MONTH_TEXT.today} href={href(currentKey)} isDisabled={month.key === currentKey} variant="secondary" size="sm" />
          <Button label={MONTH_TEXT.next} href={canNext ? href(nextKey) : undefined} isDisabled={!canNext} variant="secondary" size="sm" />
        </HStack>
      }
    >
      <VStack gap={3}>
        <Text as="p" weight="semibold">
          {MONTH_TEXT.title(month.key)}
          {/* A line that keeps its place whether or not anyone is off. */}
          <Text as="span" type="supporting">
            {anyone ? "" : ` · ${MONTH_TEXT.empty}`}
          </Text>
        </Text>
        <VisuallyHidden as="ul">
          {days.map((day) => {
            const parts = dayParts(day);
            return parts.length === 0 ? null : <li key={day.date}>{MONTH_TEXT.dayWords(formatShortDate(day.date, today), parts)}</li>;
          })}
        </VisuallyHidden>
        <div aria-hidden="true" className="grid grid-cols-7 gap-1">
          {MONTH_TEXT.weekdays.map((name) => (
            <div key={name} className="text-center">
              <Text type="supporting">{name}</Text>
            </div>
          ))}
          {cells.map((date) => {
            const inMonth = date >= month.start && date <= month.end;
            const day = byDate.get(date);
            const people = day?.people ?? [];
            const names = day ? dayParts(day).join("; ") : "";
            return (
              <div
                key={date}
                title={names || undefined}
                className={`flex min-h-[4.5rem] min-w-0 flex-col gap-0.5 rounded-md p-1 md:min-h-24 ${
                  !inMonth ? "opacity-0" : day?.weekend ? "bg-[#f1f3f8]" : "bg-[#f7f8fb]"
                } ${date === today ? "outline outline-2 outline-[var(--color-text-primary)]" : ""}`}
              >
                <Text type="supporting" hasTabularNumbers weight={date === today ? "semibold" : undefined}>
                  {Number(date.slice(8))}
                </Text>
                {inMonth && day?.holiday ? (
                  <span className="min-w-0 truncate"><Text type="supporting">{day.holiday}</Text></span>
                ) : null}
                {inMonth && people.length > 0 ? (
                  <div className="flex flex-wrap gap-0.5">
                    {people.slice(0, SHOWN).map((p) => (
                      <span key={p.employeeId} className={`inline-flex rounded-full p-0.5 ${p.waiting ? OUTLINED : FILLED}`}>
                        <span className="inline-flex rounded-full bg-white">
                        <span className="md:hidden">
                          <PersonAvatar name={p.fullName} size="xsm" />
                        </span>
                        <span className="hidden md:inline-flex">
                          <PersonAvatar name={p.fullName} size="sm" />
                        </span>
                        </span>
                      </span>
                    ))}
                  </div>
                ) : null}
                {inMonth && people.length > SHOWN ? (
                  <Text type="supporting" hasTabularNumbers>
                    <span className="md:hidden">+{people.length - SHOWN}</span>
                    <span className="hidden md:inline">{MONTH_TEXT.more(people.length - SHOWN)}</span>
                  </Text>
                ) : null}
              </div>
            );
          })}
        </div>
        <StripKey showToday />
      </VStack>
    </SectionCard>
  );
}
