import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { personTabs } from "@/app/(app)/people/[id]/person-tabs";
import { describeEntry } from "@/components/activity/describe";
import { LogTable } from "@/components/activity/log-table";
import { NoAccess } from "@/components/no-access";
import { PersonPage } from "@/components/people/person-page";
import { COMMON_TEXT, PROFILE_TEXT } from "@/components/people/text";
import { readFrom } from "@/components/ui/crumbs";
import { PendingRegion } from "@/components/ui/view-change";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { PAGE_SIZE, listActivity } from "@/lib/data/activity";
import { getProfile } from "@/lib/data/people";
import { historyFilters } from "@/lib/domain/activity";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// A person's History: /people/[id]/history (006 Story 12 check 41, T205). The Activity log's rows
// about this person, as the log's "About" filter lists them, to the same people: the guard asks
// can() for activity_log.view, the log's own check (HR). The person comes from employeeTarget(),
// never the address; listActivity gets only that grant. Read only.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const [profileGate, logGate] = await Promise.all([authorize("employee.view", target), authorize("activity_log.view", { kind: "none" })]);
  // Refused: no title, so the tab shows "PeopleHub".
  if (!profileGate.ok || !logGate.ok) return {};
  const person = await getProfile(profileGate.grant);
  if (!person) return { title: COMMON_TEXT.pageNotFound };
  return { title: PROFILE_TEXT.historyTitle(person.fullName) };
}

export default async function PersonHistoryPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return <NoAccess />;
  const logGate = await authorize("activity_log.view", { kind: "none" });
  if (!logGate.ok) return <NoAccess />;
  const person = await getProfile(profileGate.grant);
  if (!person) notFound();

  const query = await searchParams;
  const from = readFrom(query.from);
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const filters = historyFilters(target.employeeId, query);
  const [log, tabs] = await Promise.all([listActivity(logGate.grant, filters, timeZone), personTabs(target, from)]);
  const entries = log.rows.map((row) => describeEntry(row, log.names, timeZone));

  return (
    <PersonPage personId={target.employeeId} person={person} from={from} active="history" tabs={tabs}>
      {/* The pager drives the list: it dims while the next page loads (check 35). */}
      <PendingRegion>
        <LogTable
          entries={entries}
          page={filters.page}
          hasOlder={log.hasOlder}
          filters={filters}
          timeZone={timeZone}
          total={log.total}
          pageSize={PAGE_SIZE}
          emptyTitle={PROFILE_TEXT.historyEmpty}
        />
      </PendingRegion>
    </PersonPage>
  );
}
