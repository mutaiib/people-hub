import { loadOverview } from "@/app/(app)/_home/overview";
import { HOME_TEXT, NEXT_LEAVE_TEXT } from "@/components/home/text";
import { LeaveStrip, type StripRow } from "@/components/ui/leave-strip";
import { SectionCard } from "@/components/ui/section-card";
import { companyToday } from "@/components/ui/today";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { weekOf } from "@/lib/domain/home";
import { yearOf } from "@/lib/domain/leave-days";
import { addDays } from "@/lib/domain/dates";

const WEEKS = 6;

/**
 * Home, "My next leave": the person's own approved and waiting leave over the coming weeks as one
 * strip. Nothing coming: the card stays off Home.
 */
export async function NextLeavePart({ grant }: { grant: Grant }) {
  const today = companyToday();
  const { requests } = await loadOverview(grant, yearOf(todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())));
  const from = weekOf(today).start;
  const last = addDays(from, WEEKS * 7 - 1);
  const rows: StripRow[] = requests
    .filter((r) => (r.status === "approved" || r.status === "pending") && r.endDate >= today && r.startDate <= last)
    .map((r) => ({ id: r.id, start: r.startDate, end: r.endDate, halfDay: r.halfDay, status: r.status === "approved" ? "approved" : "waiting" }));
  if (rows.length === 0) return null;

  return (
    <SectionCard title={HOME_TEXT.headings.nextLeave} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
      <LeaveStrip mode="weeks" from={from} weeks={WEEKS} today={today} rows={rows} label={NEXT_LEAVE_TEXT.label} />
    </SectionCard>
  );
}
