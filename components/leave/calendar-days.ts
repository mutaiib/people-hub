import type { CalendarDay } from "@/components/ui/leave-calendar";
import { offByDay, type Month } from "@/lib/domain/off-month";
import type { LeaveRequestStatus } from "@/lib/types";

type Request = { id: string; typeName: string; startDate: string; endDate: string; halfDay: boolean; status: LeaveRequestStatus };
type Holiday = { date: string; name: string };

/**
 * One person's approved and waiting requests as calendar days (Story 11 check 33). Each stretch
 * counts on its working days inside the month only, as everywhere else. A day names its leave type:
 * "Annual" in the cell, "Annual leave" in its tip.
 */
export function requestDays(requests: readonly Request[], month: Month, holidays: readonly Holiday[] = []): CalendarDay[] {
  const names = new Map(requests.map((r) => [r.id, r.typeName]));
  const rows = requests.flatMap((r) =>
    r.status === "approved" || r.status === "pending"
      ? [{ employeeId: r.id, fullName: r.typeName, startDate: r.startDate, endDate: r.endDate, halfDay: r.halfDay, status: r.status }]
      : [],
  );
  return offByDay(rows, month, holidays).map((day) => ({
    date: day.date,
    weekend: day.weekend,
    holiday: day.holiday,
    entries: day.people.map((p) => ({ id: p.employeeId, label: `${names.get(p.employeeId)} leave`, short: names.get(p.employeeId), waiting: p.waiting, halfDay: p.halfDay })),
  }));
}

/** People's leave as calendar days: each person by name, with their avatar. */
export function peopleDays(
  rows: readonly { employeeId: string; fullName: string; startDate: string; endDate: string; halfDay: boolean; status: "approved" | "pending" }[],
  month: Month,
  holidays: readonly Holiday[] = [],
): CalendarDay[] {
  return offByDay(rows, month, holidays).map((day) => ({
    date: day.date,
    weekend: day.weekend,
    holiday: day.holiday,
    entries: day.people.map((p) => ({ id: p.employeeId, label: p.fullName, waiting: p.waiting, halfDay: p.halfDay })),
  }));
}
