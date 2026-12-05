import { addDays } from "@/lib/domain/dates";
import { isWorkingDay } from "@/lib/domain/leave-days";

/**
 * Where the exit form's last working day starts (006 Story 12 check 24): the last working day on or
 * before `today`, stepping back over weekends and company holidays. Never before `earliest` (the
 * join date): if no working day fits, it is `today`, and the person picks. A default only; the
 * server's check on the date is unchanged.
 */
export function lastWorkingDayOnOrBefore(today: string, holidays: ReadonlySet<string>, earliest: string): string {
  let day = today;
  // A fortnight is more than any run of weekends and holidays.
  for (let step = 0; step < 14 && day >= earliest; step++) {
    if (isWorkingDay(day, holidays)) return day;
    day = addDays(day, -1);
  }
  return today;
}
