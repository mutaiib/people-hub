import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Button } from "@astryxdesign/core/Button";
import { loadOverview } from "@/app/(app)/_home/overview";
import { MoreRow } from "@/app/(app)/_home/more-row";
import { EMPLOYEE_HOME_TEXT, HOME_TEXT } from "@/components/home/text";
import { formatDays, formatShortRange } from "@/components/ui/format";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyList } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Grant } from "@/lib/auth/guard";
import { yearOf } from "@/lib/domain/leave-days";

/** Rows shown; the rest are a "+ N more" link to My leave. */
const SHOWN = 3;

/**
 * Home, "Your requests" (006 Story 11 check 39), for people without Who's off: their coming and
 * waiting requests, soonest first, one row each. It reads the same cached overview as the leave
 * cards, with the same grant. With none it invites an application, if they may apply.
 */
export async function MyRequestsPart({ grant, today, canApply }: { grant: Grant; today: string; canApply: boolean }) {
  const { requests } = await loadOverview(grant, yearOf(today));
  const coming = requests
    .filter((r) => (r.status === "pending" || r.status === "approved") && r.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return (
    <SectionCard title={HOME_TEXT.headings.yourRequests} href="/my-leave" linkLabel={EMPLOYEE_HOME_TEXT.openRequests}>
      {coming.length === 0 ? (
        <EmptyList
          title={EMPLOYEE_HOME_TEXT.noRequests}
          icon="calendar"
          action={canApply ? <Button label={EMPLOYEE_HOME_TEXT.apply} href="/my-leave/apply" variant="secondary" /> : undefined}
        />
      ) : (
        <VStack gap={3}>
          <VStack as="ul" gap={4}>
            {coming.slice(0, SHOWN).map((r) => (
              // The status sits beside the leave type on a phone and centred on the right from tablet
              // width, so it is in the same place on every row (check 34).
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <Text weight="semibold">{r.typeName}</Text>
                <span className="col-start-2 row-start-1 justify-self-end md:row-span-2">
                  <StatusBadge kind="request" status={r.status} />
                </span>
                <span className="col-span-2 md:col-span-1">
                  <Text type="supporting" hasTabularNumbers>{`${formatShortRange(r.startDate, r.endDate, r.halfDay, today)} · ${formatDays(r.workingDays)}`}</Text>
                </span>
              </li>
            ))}
          </VStack>
          {coming.length > SHOWN ? <MoreRow href="/my-leave" count={coming.length - SHOWN} /> : null}
        </VStack>
      )}
    </SectionCard>
  );
}
