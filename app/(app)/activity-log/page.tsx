import type { Metadata } from "next";
import { describeEntry } from "@/components/activity/describe";
import { LogFilters } from "@/components/activity/log-filters";
import { LogTable } from "@/components/activity/log-table";
import { ACTIVITY_TEXT } from "@/components/activity/text";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { PAGE_SIZE as ACTIVITY_PAGE_SIZE, listActivity, listLogActors, listLogPeople } from "@/lib/data/activity";
import { parseLogFilters } from "@/lib/domain/activity";
import { SECTIONS } from "@/lib/domain/sections";
import { PendingRegion } from "@/components/ui/view-change";

// Activity log: /activity-log (contracts/routes.md, "Activity log"). Read only.

const section = SECTIONS.find(({ id }) => id === "activity_log")!;

export const metadata: Metadata = { title: section.label };

export default async function ActivityLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "activity_log" });
  if (!gate.ok) return <NoAccess />;
  const logGate = await authorize("activity_log.view", { kind: "none" });
  if (!logGate.ok) return <NoAccess />;

  const filters = parseLogFilters(await searchParams);
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const [log, actors, people] = await Promise.all([
    listActivity(logGate.grant, filters, timeZone),
    listLogActors(logGate.grant),
    listLogPeople(logGate.grant),
  ]);
  const entries = log.rows.map((row) => describeEntry(row, log.names, timeZone));

  return (
    <Page title={ACTIVITY_TEXT.title} help={ACTIVITY_TEXT.help}>
      <LogFilters
        key={[filters.actorId, filters.aboutId, filters.kind, filters.from, filters.to].join(" ")}
        actors={actors}
        people={people}
        filters={filters}
      />
      {/* The filters and the pager drive the log: it dims while it loads (check 35). */}
      <PendingRegion>
        <LogTable entries={entries} page={filters.page} hasOlder={log.hasOlder} filters={filters} timeZone={timeZone} total={log.total} pageSize={ACTIVITY_PAGE_SIZE} />
      </PendingRegion>
    </Page>
  );
}
