import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { NoAccess } from "@/components/no-access";
import { DepartmentList } from "@/components/people/department-list";
import { DirectoryFilters } from "@/components/people/directory-filters";
import { DirectoryTable } from "@/components/people/directory-table";
import { DIRECTORY_TEXT } from "@/components/people/text";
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
  const results = query.isFiltered ? (
    <DirectoryTable {...await listDirectory(listGate.grant, query)} />
  ) : (
    <DepartmentList departments={await listDepartmentCounts(listGate.grant)} />
  );

  // The CSV link carries the same search and filters. /people/export asks the guard again.
  const exportParams = new URLSearchParams();
  if (query.q !== null) exportParams.set("q", query.q);
  if (query.departmentId !== null) exportParams.set("department", query.departmentId);
  if (query.status !== null) exportParams.set("status", query.status);
  const exportHref = `/people/export${exportParams.size > 0 ? `?${exportParams}` : ""}`;

  return (
    <VStack gap={4} padding={6}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Heading level={1}>{DIRECTORY_TEXT.title}</Heading>
        <HStack gap={4} vAlign="center" wrap="wrap">
          {addGate.ok ? (
            <Link href={exportHref} download isStandalone hasUnderline>
              {DIRECTORY_TEXT.downloadCsv}
            </Link>
          ) : null}
          {addGate.ok ? <Button label={DIRECTORY_TEXT.addButton} href="/people/new" variant="primary" /> : null}
        </HStack>
      </HStack>
      <DirectoryFilters
        key={JSON.stringify(query)}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        q={query.q}
        departmentId={query.departmentId}
        status={query.status}
        isFiltered={query.isFiltered}
      />
      {results}
    </VStack>
  );
}
