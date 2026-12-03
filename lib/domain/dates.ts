// Calendar dates in the company time zone (research.md sections 6 and 7, FR-021).
// Pure: the caller passes the moment; the clock is never read here.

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
