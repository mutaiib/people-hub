// Calendar dates in the company time zone (research.md sections 6 and 7, FR-021).
// Pure: the caller passes the moment; the clock is never read here.

/**
 * The company's time zone when COMPANY_TIME_ZONE is not set (lib/config.ts). Browser code can't read
 * the server's settings, so the shared date helpers show dates against this zone by default.
 */
export const DEFAULT_COMPANY_TIME_ZONE = "Asia/Kolkata";

/** The calendar date at `now` in `zone` (an IANA name such as "Asia/Kolkata"), as YYYY-MM-DD. */
export function todayInZone(zone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const part = (type: "year" | "month" | "day"): string => {
    const found = parts.find((p) => p.type === type);
    if (!found) {
      throw new Error(`Could not read the ${type} for time zone ${zone}.`);
    }
    return found.value;
  };

  return `${part("year")}-${part("month")}-${part("day")}`;
}

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True only for a real date written YYYY-MM-DD (002 contracts/changes.md section 3). */
export function isCalendarDate(text: string): boolean {
  const match = CALENDAR_DATE.exec(text);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * `date` (YYYY-MM-DD) moved by `n` calendar days, as YYYY-MM-DD. Done in UTC, so no time zone shifts it.
 * Throws if `date` is not a real calendar date (amendment B2), and if the result is not one,
 * for example past year 9999 (amendment B4). It never returns a wrong date.
 */
export function addDays(date: string, n: number): string {
  const match = CALENDAR_DATE.exec(date);
  if (!match || !isCalendarDate(date)) {
    throw new Error(`Not a real date written YYYY-MM-DD: ${date}`);
  }
  const moved = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + n));
  const result = Number.isNaN(moved.getTime()) ? "" : moved.toISOString().slice(0, 10);
  if (!isCalendarDate(result)) {
    throw new Error(`Moving ${date} by ${n} days does not give a real date written YYYY-MM-DD.`);
  }
  return result;
}
