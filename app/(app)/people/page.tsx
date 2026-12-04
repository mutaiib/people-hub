import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { NoAccess } from "@/components/no-access";
import { DirectoryFilters } from "@/components/people/directory-filters";
import { DirectoryTable } from "@/components/people/directory-table";
import { DIRECTORY_TEXT } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { listDepartments, listDirectory } from "@/lib/data/people";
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
  const { rows, total } = await listDirectory(listGate.grant, query);

  return (
    <VStack gap={4} padding={6}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Heading level={1}>{DIRECTORY_TEXT.title}</Heading>
        {addGate.ok ? <Button label={DIRECTORY_TEXT.addButton} href="/people/new" variant="primary" /> : null}
      </HStack>
      <DirectoryFilters
        key={JSON.stringify(query)}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        q={query.q}
        departmentId={query.departmentId}
        status={query.status}
        isFiltered={query.isFiltered}
      />
      <DirectoryTable rows={rows} total={total} isFiltered={query.isFiltered} />
    </VStack>
  );
}
