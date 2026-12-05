import { loadOffMonth } from "@/app/(app)/_home/reads";
import { LeaveMonth } from "@/components/home/leave-month";
import type { Grant } from "@/lib/auth/guard";
import { monthOf } from "@/lib/domain/off-month";

/** Home, "Who is off this month": reads the month the address asks for (this month when it is missing or not allowed). */
export async function MonthPart({
  grant,
  monthText,
  today,
  params,
}: {
  grant: Grant;
  monthText: string | undefined;
  today: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const key = (monthOf(monthText ?? "", today) ?? monthOf(today.slice(0, 7), today)!).key;
  const { month, days } = await loadOffMonth(grant, key, today);
  return <LeaveMonth month={month} days={days} today={today} params={params} />;
}
