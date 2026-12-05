import { SectionCard } from "@/components/ui/section-card";
import { loadOverview } from "@/app/(app)/_home/overview";
import { HOME_LEAVE_TEXT, HOME_TEXT } from "@/components/home/text";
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
  if (requests.length === 0) return null;

  return (
    <SectionCard title={HOME_TEXT.headings.requests} seeAll={{ label: HOME_TEXT.seeAll, href: "/my-leave" }}>
      <RequestTable
        requests={requests.slice(0, SHOWN)}
        caption={HOME_LEAVE_TEXT.caption}
        emptyText={HOME_LEAVE_TEXT.noRequests}
        waitingFor={{ approverName }}
        showCancel={false}
      />
    </SectionCard>
  );
}
