import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DataList } from "@/components/ui/data-list";
import { PersonCell } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { COMMON_TEXT, DIRECTORY_TEXT, directoryCount } from "@/components/people/text";
import type { EmployeeStatus } from "@/lib/types";

type Row = {
  id: string;
  fullName: string;
  jobTitle: string;
  status: EmployeeStatus;
  departmentName: string;
  managerId: string | null;
  managerName: string | null;
};

export function DirectoryTable({ rows, total }: { rows: Row[]; total: number }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title={DIRECTORY_TEXT.noResults}
        headingLevel={2}
        actions={
          <Link href="/people" isStandalone hasUnderline>
            {DIRECTORY_TEXT.clearSearch}
          </Link>
        }
      />
    );
  }

  const { columns } = DIRECTORY_TEXT;

  return (
    <VStack gap={2}>
      <Text as="p">{directoryCount(rows.length, total)}</Text>
      <DataList
        inCard
        caption={DIRECTORY_TEXT.caption}
        columns={[
          { key: "name", label: columns.name, isMain: true },
          { key: "jobTitle", label: columns.jobTitle },
          { key: "department", label: columns.department },
          { key: "manager", label: columns.manager },
          { key: "status", label: columns.status },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        renderCell={(row, key) => {
          switch (key) {
            case "name":
              return <PersonCell name={row.fullName} href={`/people/${row.id}`} />;
            case "jobTitle":
              return row.jobTitle;
            case "department":
              return row.departmentName;
            case "manager":
              return row.managerId ? (
                <Link href={`/people/${row.managerId}`} hasUnderline>
                  {row.managerName}
                </Link>
              ) : (
                COMMON_TEXT.noManager
              );
            default:
              return <StatusBadge kind="employee" status={row.status} />;
          }
        }}
      />
    </VStack>
  );
}
