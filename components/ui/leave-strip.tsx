import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formatMonthShort, formatShortRange, formatWeekday } from "@/components/ui/format";
import { PersonAvatar } from "@/components/ui/person";
import { addDays } from "@/lib/domain/dates";

/** One stretch of leave: approved or waiting. A strip reads nothing itself; the screen gives it rows. */
export type StripRow = {
  id: string;
  /** Shown in a week strip and said in the text alternative. Leave out for a person's own strip. */
  name?: string;
  start: string;
  end: string;
  halfDay?: boolean;
  status: "approved" | "waiting";
};

type Props = {
  /** `week`: Monday to Friday, who is off each day. `weeks`: the coming weeks, one cell a day. `year`: twelve small month calendars. */
  mode: "week" | "weeks" | "year";
  /** `week`: the Monday. `weeks`: the first day shown. `year`: any day of that year, such as 2026-01-01. */
  from: string;
  /** How many weeks `weeks` shows. Four by default. */
  weeks?: number;
  today: string;
  rows: StripRow[];
  /** Names the strip for a screen reader, such as "Your leave, next four weeks". */
  label: string;
  /** In a week strip, how many people one day shows before "+N more". */
  maxPerDay?: number;
};

const FILLED = "bg-[var(--color-accent)]";
// Waiting is a dashed outline, so it differs from approved by its pattern as well as its fill.
const OUTLINED = "border-2 border-dashed border-[var(--color-accent)] bg-transparent";

function weekday(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}
const isWeekend = (day: string) => weekday(day) === 0 || weekday(day) === 6;

/** The words a strip says, such as "Off Tue 22 – Thu 24 Dec, approved; Tue 5 Jan, waiting". */
export function stripWords(rows: StripRow[], today: string): string {
  if (rows.length === 0) return "Nobody is off.";
  const parts = [...rows]
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((row) => {
      const when = formatShortRange(row.start, row.end, row.halfDay ?? false, today);
      return row.name ? `${row.name} ${when}, ${row.status}` : `${when}, ${row.status}`;
    });
  return `Off ${parts.join("; ")}.`;
}

/** The key in words, under every strip. */
export function StripKey({ showToday = true }: { showToday?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="flex items-center gap-1">
        <span aria-hidden="true" className={`inline-block size-3 rounded-sm ${FILLED}`} />
        <Text type="supporting">Approved</Text>
      </span>
      <span className="flex items-center gap-1">
        <span aria-hidden="true" className={`inline-block size-3 rounded-sm ${OUTLINED}`} />
        <Text type="supporting">Waiting</Text>
      </span>
      {showToday ? (
        <span className="flex items-center gap-1">
          <span aria-hidden="true" className="inline-block h-3 w-0.5 bg-[var(--color-text-primary)]" />
          <Text type="supporting">Today</Text>
        </span>
      ) : null}
    </div>
  );
}

/** The state of one day: approved wins over waiting when both fall on it. */
function stateOn(rows: StripRow[], day: string): "approved" | "waiting" | null {
  const here = rows.filter((row) => row.start <= day && row.end >= day);
  if (here.some((row) => row.status === "approved")) return "approved";
  return here.length > 0 ? "waiting" : null;
}

function Cell({ day, state, today }: { day: string; state: "approved" | "waiting" | null; today: string }) {
  const mark = state === "approved" ? FILLED : state === "waiting" ? OUTLINED : isWeekend(day) ? "bg-[var(--color-border)] opacity-50" : "bg-[var(--color-border)]";
  return (
    <span
      className={`block h-4 min-w-0 flex-1 rounded-[3px] ${mark} ${day === today ? "outline outline-2 outline-offset-1 outline-[var(--color-text-primary)]" : ""}`}
    />
  );
}

/**
 * One strip part for leave, three ways: a Monday-to-Friday week (who is off each day), the coming
 * weeks, and a whole year as twelve small month calendars. Approved days are filled and waiting days are outlined; today is
 * marked; a key in words sits under it. The strip has a text alternative that says the same facts,
 * and fits 390 px with no sideways scroll.
 */
export function LeaveStrip({ mode, from, weeks = 4, today, rows, label, maxPerDay = 3 }: Props) {
  const words = `${label}. ${stripWords(rows, today)}`;
  return (
    <VStack gap={2}>
      <div role="img" aria-label={words}>
        {mode === "week" ? (
          <WeekDays from={from} today={today} rows={rows} maxPerDay={maxPerDay} />
        ) : mode === "weeks" ? (
          <ComingWeeks from={from} weeks={weeks} today={today} rows={rows} />
        ) : (
          <YearMonths from={from} today={today} rows={rows} />
        )}
      </div>
      <StripKey />
    </VStack>
  );
}

function WeekDays({ from, today, rows, maxPerDay }: { from: string; today: string; rows: StripRow[]; maxPerDay: number }) {
  const days = [0, 1, 2, 3, 4].map((n) => addDays(from, n));
  return (
    <div className="grid grid-cols-5 gap-1">
      {days.map((day) => {
        const off = rows.filter((row) => row.start <= day && row.end >= day);
        return (
          <div key={day} className={`flex min-h-20 flex-col items-center gap-1 rounded-md py-1 ${day === today ? "outline outline-2 outline-[var(--color-text-primary)]" : ""}`}>
            <Text type="supporting" weight={day === today ? "semibold" : undefined}>
              {formatWeekday(day)}
            </Text>
            {off.slice(0, maxPerDay).map((row) => (
              <span key={row.id} className={`inline-flex rounded-full p-0.5 ${row.status === "approved" ? FILLED : OUTLINED}`}>
                <span className="inline-flex rounded-full bg-white">
                  <PersonAvatar name={row.name ?? "?"} size="sm" />
                </span>
              </span>
            ))}
            {off.length > maxPerDay ? (
              <Text type="supporting" hasTabularNumbers>
                +{off.length - maxPerDay} more
              </Text>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function ComingWeeks({ from, weeks, today, rows }: { from: string; weeks: number; today: string; rows: StripRow[] }) {
  return (
    <div className="flex flex-col gap-1">
      {Array.from({ length: weeks }, (_, w) => {
        const first = addDays(from, w * 7);
        return (
          <div key={first} className="flex items-center gap-2">
            <span className="w-20 shrink-0 whitespace-nowrap">
              <Text type="supporting" hasTabularNumbers>
                {formatShortRange(first, first, false, today).replace(/^\w+ /, "")}
              </Text>
            </span>
            <span className="flex min-w-0 flex-1 gap-0.5">
              {Array.from({ length: 7 }, (_, d) => {
                const day = addDays(first, d);
                return <Cell key={day} day={day} state={stateOn(rows, day)} today={today} />;
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function YearMonths({ from, today, rows }: { from: string; today: string; rows: StripRow[] }) {
  const year = from.slice(0, 4);
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 12 }, (_, m) => {
        const mm = String(m + 1).padStart(2, "0");
        const first = `${year}-${mm}-01`;
        const length = new Date(Date.UTC(Number(year), m + 1, 0)).getUTCDate();
        const lead = (weekday(first) + 6) % 7; // blank cells so Monday starts each row
        return (
          <div key={first} className="min-w-0">
            <Text type="supporting" weight="semibold">
              {formatMonthShort(first)}
            </Text>
            <span className="mt-1 grid gap-0.5" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
              {Array.from({ length: lead }, (_, i) => (
                <span key={`b${i}`} />
              ))}
              {Array.from({ length }, (_, d) => {
                const day = `${year}-${mm}-${String(d + 1).padStart(2, "0")}`;
                const state = stateOn(rows, day);
                const mark = state === "approved" ? FILLED : state === "waiting" ? OUTLINED : isWeekend(day) ? "bg-[var(--color-border)] opacity-50" : "bg-[var(--color-border)]";
                return <span key={day} className={`block aspect-square min-w-0 rounded-[3px] ${mark} ${day === today ? "outline outline-2 outline-offset-1 outline-[var(--color-text-primary)]" : ""}`} />;
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}
