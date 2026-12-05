import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { DepartmentList } from "@/components/people/department-list";
import { DirectoryFilters } from "@/components/people/directory-filters";
import { DirectoryPager } from "@/components/people/directory-pager";
import { DirectoryTable } from "@/components/people/directory-table";
import { DIRECTORY_TEXT, PAGE_SIZES, peopleCount, worksHere } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { listDepartmentCounts, listDepartments, listDirectory } from "@/lib/data/people";
import { parseDirectoryQuery } from "@/lib/domain/directory-query";

export const metadata: Metadata = { title: DIRECTORY_TEXT.title };

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "people" });
  if (!gate.ok) return <NoAccess />;
  const listGate = await authorize("employee.list", { kind: "none" });
  if (!listGate.ok) return <NoAccess />;

  // Only decides whether the button shows: /people/new and its action ask the guard again.
  const addGate = await authorize("employee.create", { kind: "none" });

  const departments = await listDepartments(listGate.grant);
  const query = parseDirectoryQuery(
    await searchParams,
    departments.map(({ id }) => id),
  );
  // With no search or filter the page lists nobody, so it reads only the department numbers (B12).
  const found = query.isFiltered ? await listDirectory(listGate.grant, query) : null;
  const counts = found ? null : await listDepartmentCounts(listGate.grant);
  const total = found ? found.total : counts!.reduce((sum, { count }) => sum + count, 0);
  // Paging slices the rows already read. The page and size come from the address.
  const params = await searchParams;
  const num = (value: string | string[] | undefined) => Number(Array.isArray(value) ? value[0] : value);
  const requestedSize = num(params.size);
  const pageSize = PAGE_SIZES.includes(requestedSize) ? requestedSize : PAGE_SIZES[0];
  const rowCount = found ? found.rows.length : 0;
  const lastPage = Math.max(1, Math.ceil(rowCount / pageSize));
  const requestedPage = Math.floor(num(params.page));
  const page = Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.min(requestedPage, lastPage) : 1;
  const pageRows = found ? found.rows.slice((page - 1) * pageSize, page * pageSize) : [];
  const results = found ? (
    <>
      <DirectoryTable rows={pageRows} total={found.total} fetched={rowCount} />
      {rowCount > 0 ? <DirectoryPager page={page} pageSize={pageSize} totalItems={rowCount} /> : null}
    </>
  ) : (
    <DepartmentList departments={counts!} />
  );

  // The CSV link carries the same search and filters. /people/export asks the guard again.
  const exportParams = new URLSearchParams();
  if (query.q !== null) exportParams.set("q", query.q);
  if (query.departmentId !== null) exportParams.set("department", query.departmentId);
  if (query.status !== null) exportParams.set("status", query.status);
  const exportHref = `/people/export${exportParams.size > 0 ? `?${exportParams}` : ""}`;

  return (
    <Page
      title={DIRECTORY_TEXT.title}
      help={found ? peopleCount(total) : worksHere(total)}
      action={
        <HStack gap={2} vAlign="center" wrap="wrap">
          {addGate.ok ? <Button label={DIRECTORY_TEXT.downloadCsv} href={exportHref} variant="secondary" size="sm" /> : null}
          {addGate.ok ? <Button label={DIRECTORY_TEXT.addButton} href="/people/new" variant="primary" size="sm" /> : null}
        </HStack>
      }
    >
      <DirectoryFilters
        key={JSON.stringify(query)}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        q={query.q}
        departmentId={query.departmentId}
        status={query.status}
        isFiltered={query.isFiltered}
      />
      {results}
    </Page>
  );
}
