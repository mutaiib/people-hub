import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOverview } from "@/app/(app)/_home/overview";
import { HOME_TEXT, MY_LEAVE_PART_TEXT } from "@/components/home/text";
import { BALANCE_TEXT, LABELS } from "@/components/leave/text";
import { formatDays, formatNumber, formatShortRange } from "@/components/ui/format";
import { LeaveMeter, LeaveMeterKey } from "@/components/ui/leave-meter";
import { LeaveStrip, type StripRow } from "@/components/ui/leave-strip";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyList } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Grant } from "@/lib/auth/guard";
import { addDays } from "@/lib/domain/dates";
import { weekOf } from "@/lib/domain/home";
import { yearOf } from "@/lib/domain/leave-days";

/** Weeks the strip shows, from this Monday. */
const WEEKS = 4;
/** Coming requests listed under the strip. */
const SHOWN = 2;

/**
 * Home, "My leave" (Story 11 check 32): one card per person. The days left of each type as meters,
 * then the coming weeks as one strip, then the next two requests with their status words. The arrow
 * opens My leave. It reads the person's leave once (`loadOverview`).
 */
export async function MyLeavePart({ grant, today }: { grant: Grant; today: string }) {
  const { cards, requests } = await loadOverview(grant, yearOf(today));
  const from = weekOf(today).start;
  const last = addDays(from, WEEKS * 7 - 1);
  const coming = requests
    .filter((r) => (r.status === "approved" || r.status === "pending") && r.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const stripRows: StripRow[] = coming
    .filter((r) => r.startDate <= last)
    .map((r) => ({ id: r.id, typeName: r.typeName, start: r.startDate, end: r.endDate, halfDay: r.halfDay, status: r.status === "approved" ? "approved" : "waiting" }));

  return (
    <SectionCard title={HOME_TEXT.headings.myLeave} href="/my-leave" linkLabel={HOME_TEXT.openMyLeave}>
      {cards.length === 0 ? (
        <EmptyList title={BALANCE_TEXT.noTypes} icon="calendar" />
      ) : (
        <VStack gap={4}>
          <VStack as="ul" gap={2}>
            {cards.map((card) => (
              <li key={card.leaveTypeId} className="flex items-center gap-3">
                <span className="w-16 shrink-0">
                  <Text weight="medium">{card.name}</Text>
                </span>
                <span className="min-w-0 flex-1">
                  {card.allocated !== null && card.allocated > 0 ? (
                    <LeaveMeter name={card.name} allocated={card.allocated} used={card.used} pending={card.pending} showNumber />
                  ) : (
                    <HStack hAlign="end">
                      <Text hasTabularNumbers>{card.available === null ? LABELS.noLimit : formatNumber(card.available)}</Text>
                    </HStack>
                  )}
                </span>
              </li>
            ))}
          </VStack>
          <LeaveMeterKey />
          <LeaveStrip mode="weeks" from={from} weeks={WEEKS} today={today} rows={stripRows} label={MY_LEAVE_PART_TEXT.stripLabel} />
          {coming.length > 0 ? (
            <VStack as="ul" gap={2}>
              {coming.slice(0, SHOWN).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0">
                    <Text weight="medium">{r.typeName}</Text>
                    <Text type="supporting" hasTabularNumbers>
                      {` · ${formatShortRange(r.startDate, r.endDate, r.halfDay, today)} · ${formatDays(r.workingDays)}`}
                    </Text>
                  </span>
                  <StatusBadge kind="request" status={r.status} />
                </li>
              ))}
            </VStack>
          ) : (
            <Text type="supporting">{MY_LEAVE_PART_TEXT.nothingComing}</Text>
          )}
        </VStack>
      )}
    </SectionCard>
  );
}
