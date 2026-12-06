import { VStack } from "@astryxdesign/core/VStack";
import { RequestGroupList, firstTabWithRows, splitRequests, type RequestGroup } from "@/components/leave/request-groups";
import { REQUEST_GROUP_TEXT } from "@/components/leave/text";
import type { RequestRow } from "@/components/leave/request-table";
import { PageTabs } from "@/components/ui/page-tabs";
import { viewHref } from "@/components/ui/one-time";
import { PendingRegion } from "@/components/ui/view-change";

type Query = Record<string, string | string[] | undefined>;
type Groups = Omit<React.ComponentProps<typeof RequestGroupList>, "group" | "rows"> & { requests: RequestRow[] };

const TABS = ["waiting", "coming", "closed", "calendar"] as const;
type RequestTab = (typeof TABS)[number];

/**
 * The requests of My leave and a person's leave (006 Story 11 check 38): tabs Waiting | Coming |
 * Closed | Calendar, kept in the address as `?tab=`, with the counts in the labels. With no `?tab=`
 * it opens on the first tab with something in it, else Coming (owner audit, 6 Dec 2026). The calendar is the page's own node, so
 * each page decides whose leave it shows. The tab strip is the same on every tab.
 */
export function RequestsView({
  path,
  query,
  calendar,
  requests,
  ...rest
}: { path: string; query: Query; calendar: React.ReactNode } & Groups) {
  const split = splitRequests(requests, rest.today);
  const asked = TABS.find((value) => value === query.tab);
  const tab: RequestTab = asked ?? firstTabWithRows(split);
  const label = (key: RequestGroup) => `${REQUEST_GROUP_TEXT[key].heading} · ${split[key].length}`;
  const labels: Record<RequestTab, string> = { waiting: label("waiting"), coming: label("coming"), closed: label("closed"), calendar: "Calendar" };
  // The default depends on the rows, so every tab writes its name: nothing jumps when a count changes.
  return (
    <VStack gap={4}>
      <PageTabs
        label="Requests shown"
        region="requests"
        value={tab}
        tabs={TABS.map((value) => ({ value, label: labels[value], href: viewHref(path, query, "tab", value, "") }))}
      />
      {/* The tabs drive the panel under them: it dims while another tab loads (check 35). */}
      <PendingRegion region="requests">{tab === "calendar" ? calendar : <RequestGroupList {...rest} group={tab} rows={split[tab]} />}</PendingRegion>
    </VStack>
  );
}
