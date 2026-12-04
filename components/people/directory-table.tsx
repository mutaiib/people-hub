import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { StatusBadge } from "@/components/people/status-badge";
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

export function DirectoryTable({
  rows,
  total,
  isFiltered,
}: {
  rows: Row[];
  total: number;
  isFiltered: boolean;
}) {
  if (rows.length === 0) {
    return isFiltered ? (
      <EmptyState
        title={DIRECTORY_TEXT.noResults}
        headingLevel={2}
        actions={
          <Link href="/people" isStandalone hasUnderline>
            {DIRECTORY_TEXT.clearSearch}
          </Link>
        }
      />
    ) : (
      <EmptyState title={DIRECTORY_TEXT.empty} headingLevel={2} />
    );
  }

  const { columns } = DIRECTORY_TEXT;

  return (
    <VStack gap={2}>
      <Text as="p">{directoryCount(rows.length, total)}</Text>
      <Table hasHover>
        <VisuallyHidden as="caption">{DIRECTORY_TEXT.caption}</VisuallyHidden>
        <TableHeader>
          <TableRow>
            <TableHeaderCell>{columns.name}</TableHeaderCell>
            <TableHeaderCell>{columns.jobTitle}</TableHeaderCell>
            <TableHeaderCell>{columns.department}</TableHeaderCell>
            <TableHeaderCell>{columns.manager}</TableHeaderCell>
            <TableHeaderCell>{columns.status}</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Link href={`/people/${row.id}`} hasUnderline>{row.fullName}</Link>
              </TableCell>
              <TableCell>{row.jobTitle}</TableCell>
              <TableCell>{row.departmentName}</TableCell>
              <TableCell>
                {row.managerId ? (
                  <Link href={`/people/${row.managerId}`} hasUnderline>{row.managerName}</Link>
                ) : (
                  COMMON_TEXT.noManager
                )}
              </TableCell>
              <TableCell>
                <StatusBadge status={row.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </VStack>
  );
}
