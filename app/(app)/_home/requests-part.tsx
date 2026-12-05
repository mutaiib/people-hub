import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOverview } from "@/app/(app)/_home/overview";
import { HOME_LEAVE_TEXT } from "@/components/home/text";
import { RequestTable } from "@/components/leave/request-table";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

const SHOWN = 5;

/** Home, "My leave requests": the first few, as My leave orders them. */
export async function RequestsPart({ grant }: { grant: Grant }) {
  const thisYear = yearOf(todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
  const { requests, approverName } = await loadOverview(grant, thisYear);

  return (
    <VStack gap={3}>
      <RequestTable
        requests={requests.slice(0, SHOWN)}
        caption={HOME_LEAVE_TEXT.caption}
        emptyText={HOME_LEAVE_TEXT.noRequests}
        waitingFor={{ approverName }}
        showCancel={false}
      />
      <Link href="/my-leave" isStandalone hasUnderline>
        {HOME_LEAVE_TEXT.seeAll}
      </Link>
    </VStack>
  );
}
