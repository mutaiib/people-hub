import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { PeopleEmpty } from "@/components/people/empty";
import { DirectoryFilters } from "@/components/people/directory-filters";
import { DirectoryPager } from "@/components/people/directory-pager";
import { OrgChart } from "@/components/people/org-chart";
import { Switch } from "@/components/ui/switch";
import { DirectoryTable } from "@/components/people/directory-table";
import { DIRECTORY_TEXT, ORG_TEXT, PAGE_SIZES, directoryHelp } from "@/components/people/text";
import { companyToday } from "@/components/ui/today";
import { authorize } from "@/lib/auth/guard";
import { listDepartmentCounts, listDirectory, listOrgChart } from "@/lib/data/people";
import { directoryLastPage, parseDirectoryPage, parseDirectoryQuery } from "@/lib/domain/directory-query";
import { PendingRegion } from "@/components/ui/view-change";

export const metadata: Metadata = { title: DIRECTORY_TEXT.title };

function PeopleViewSwitch({ value }: { value: "list" | "org" }) {
  return (
    <Switch
      label={ORG_TEXT.switchLabel}
      param="view"
      defaultValue="list"
      value={value}
      choices={[
        { value: "list", label: ORG_TEXT.list },
        { value: "org", label: ORG_TEXT.orgChart },
      ]}
    />
  );
}

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "people" });
  if (!gate.ok) return <NoAccess />;
  const listGate = await authorize("employee.list", { kind: "none" });
  if (!listGate.ok) return <NoAccess />;

  // Decides whether the buttons show (/people/new and its action ask the guard again), and lets the
  // list carry why an Exited person left, which only HR sees (006 Story 11 check 36).
  const addGate = await authorize("employee.create", { kind: "none" });

  const params = await searchParams;
  const isOrg = params.view === "org";
  if (isOrg) {
    // The org chart has no search, filters or pages: everyone who has not left, under their manager.
    const chart = await listOrgChart(listGate.grant);
    return (
      <Page
        title={DIRECTORY_TEXT.title}
        help={ORG_TEXT.help}
        // The same two buttons as the list, in the same place, so switching views moves nothing. The
        // chart has no filters, so the CSV holds everyone; /people/export asks the guard again.
        action={
          addGate.ok ? (
            <HStack gap={2} vAlign="center" wrap="wrap">
              {/* A plain link (as="a"): a file, so the page never fetches it ahead (owner audit, 6 Dec 2026). */}
              <Button label={DIRECTORY_TEXT.downloadCsv} href="/people/export" as="a" variant="secondary" />
              <Button label={DIRECTORY_TEXT.addButton} href="/people/new" variant="primary" />
            </HStack>
          ) : undefined
        }
      >
        <VStack gap={3}>
          {/* The switch keeps the place it has on the list: the right end of the top row. */}
          <div className="flex items-start md:justify-end">
            <PeopleViewSwitch value="org" />
          </div>
          <PendingRegion>
            <OrgChart rows={chart} />
          </PendingRegion>
        </VStack>
      </Page>
    );
  }
  const departments = await listDepartmentCounts(listGate.grant);
  const query = parseDirectoryQuery(
    params,
    departments.map(({ id }) => id),
  );
  const window = parseDirectoryPage(params, PAGE_SIZES);
  // Everyone, A to Z, a page at a time; search and filters narrow the same list (Story 11 check 1).
  // Why an Exited person left shows to HR only (006 Story 11 check 36): HR's grant goes beside the list's.
  const { rows, total } = await listDirectory(
    listGate.grant,
    query,
    { offset: window.offset, limit: window.pageSize },
    addGate.ok ? addGate.grant : undefined,
  );

  // The CSV link carries the same search and filters. /people/export asks the guard again.
  const exportParams = new URLSearchParams();
  if (query.q !== null) exportParams.set("q", query.q);
  if (query.departmentId !== null) exportParams.set("department", query.departmentId);
  if (query.status !== null) exportParams.set("status", query.status);
  const exportHref = `/people/export${exportParams.size > 0 ? `?${exportParams}` : ""}`;

  // A page past the last one (an old link, or a shorter list) goes to the last page.
  const lastPage = directoryLastPage(total, window.pageSize);
  if (window.page > lastPage) {
    const back = new URLSearchParams(exportParams);
    if (lastPage > 1) back.set("page", String(lastPage));
    if (window.pageSize !== PAGE_SIZES[0]) back.set("size", String(window.pageSize));
    redirect(back.size > 0 ? `/people?${back}` : "/people");
  }

  const everyone = departments.reduce((sum, { count }) => sum + count, 0);
  const hasPeople = query.isFiltered || everyone > 0;

  return (
    <Page
      title={DIRECTORY_TEXT.title}
      help={directoryHelp(total, query.isFiltered)}
      action={
        <HStack gap={2} vAlign="center" wrap="wrap">
          {/* Why Download CSV is off, beside it (Story 12 check 28). */}
          {addGate.ok && total === 0 ? (
            <Text as="span" type="supporting" id="csv-off-reason">
              {DIRECTORY_TEXT.csvOffReason}
            </Text>
          ) : null}
          {addGate.ok ? (
            // A plain link (as="a"), not Next's: a file, so the page never fetches it ahead (owner audit, 6 Dec 2026).
            <Button label={DIRECTORY_TEXT.downloadCsv} href={exportHref} as="a" variant="secondary" isDisabled={total === 0} aria-describedby={total === 0 ? "csv-off-reason" : undefined} />
          ) : null}
          {addGate.ok ? <Button label={DIRECTORY_TEXT.addButton} href="/people/new" variant="primary" /> : null}
        </HStack>
      }
    >
      {hasPeople ? (
        <VStack gap={3}>
          {/* On a phone the switch has its own row; from md up it sits at the end of the search row. */}
          <div className="md:hidden">
            <PeopleViewSwitch value="list" />
          </div>
          <DirectoryFilters
            viewSwitch={<PeopleViewSwitch value="list" />}
            departments={departments}
            q={query.q}
            departmentId={query.departmentId}
            status={query.status}
            // The empty answer has its own "Clear search and filters", so the toolbar one steps aside (it keeps its room).
            isFiltered={query.isFiltered && rows.length > 0}
          />
          {/* Search, filters, the switch and the pager drive the list: it dims while it loads (check 35). */}
          <PendingRegion>
            <DirectoryTable rows={rows} searched={query.q} today={companyToday()} />
          </PendingRegion>
          {/* No pager when the list fits on the smallest page: there is nothing to page or resize. */}
          {total > PAGE_SIZES[0] || window.page > 1 ? <DirectoryPager page={window.page} pageSize={window.pageSize} totalItems={total} /> : null}
        </VStack>
      ) : (
        <PeopleEmpty title={DIRECTORY_TEXT.empty} />
      )}
    </Page>
  );
}
