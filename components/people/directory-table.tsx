import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { DataList } from "@/components/ui/data-list";
import { PersonCell } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { NoResults } from "@/components/ui/states";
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

export function DirectoryTable({ rows, total, fetched }: { rows: Row[]; total: number; fetched: number }) {
  if (rows.length === 0) {
    return (
      <NoResults
        title={DIRECTORY_TEXT.noResults}
        action={
          <Link href="/people" isStandalone hasUnderline>
            {DIRECTORY_TEXT.clearSearch}
          </Link>
        }
      />
    );
  }

  const { columns } = DIRECTORY_TEXT;

  return (
    <>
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
                <Text type="supporting">{COMMON_TEXT.noManager}</Text>
              );
            default:
              return <StatusBadge kind="employee" status={row.status} />;
          }
        }}
      />
      {total > fetched ? (
        <Text as="p" type="supporting">
          {directoryCount(fetched, total)}
        </Text>
      ) : null}
    </>
  );
}
