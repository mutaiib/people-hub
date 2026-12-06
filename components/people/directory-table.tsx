import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DataList } from "@/components/ui/data-list";
import { formatDate } from "@/components/ui/format";
import { VOCAB } from "@/components/ui/text";
import { PersonCell } from "@/components/ui/person";
import { TextLink } from "@/components/ui/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { NoResults } from "@/components/ui/states";
import { COMMON_TEXT, DIRECTORY_TEXT, exitListLine, exitListParts } from "@/components/people/text";
import type { ExitReason } from "@/lib/domain/exit-input";
import type { EmployeeStatus } from "@/lib/types";

type Row = {
  id: string;
  fullName: string;
  jobTitle: string;
  status: EmployeeStatus;
  joinDate: string;
  /** For an Exited person: the last working day and why (006 Story 11 check 36). */
  exitDate: string | null;
  exitReason: ExitReason | null;
  departmentName: string;
  managerId: string | null;
  managerName: string | null;
};

type Props = {
  rows: Row[];
  /** What was searched, so an empty answer can repeat it. */
  searched: string | null;
  /** Today in the company's zone, so a coming date reads "Joins" and a past one "Joined". */
  today: string;
};

export function DirectoryTable({ rows, searched, today }: Props) {
  if (rows.length === 0) {
    return (
      <NoResults
        title={searched ? DIRECTORY_TEXT.noMatch(searched) : DIRECTORY_TEXT.noMatchFilters}
        action={<Button label={DIRECTORY_TEXT.clearSearchAndFilters} href="/people" variant="secondary" />}
      />
    );
  }

  const { columns } = DIRECTORY_TEXT;

  return (
    <DataList
        inCard
        caption={DIRECTORY_TEXT.caption}
        columns={[
          { key: "name", label: columns.name, isMain: true, width: "20%" },
          { key: "jobTitle", label: columns.jobTitle, width: "20%" },
          { key: "department", label: columns.department, width: "12%", isWide: true },
          { key: "manager", label: columns.manager, width: "16%", isWide: true },
          { key: "joined", label: columns.joined, width: "14%" },
          // Wide enough for "Exited  Left 30 Sept 2025" on one line (Story 12 check 26).
          { key: "status", label: columns.status, width: "18%" },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        // On a phone: name, then "Job title · Department"; a badge only when not Active. Manager and
        // join date are on the profile, one tap away (Story 12 check 11).
        phone={{
          line: (row) =>
            row.status === "exited" && row.exitDate ? exitListLine(row.exitDate, row.exitReason, today) : [row.jobTitle, row.departmentName].filter(Boolean).join(" · "),
          end: (row) => (row.status === "active" ? null : <StatusBadge kind="employee" status={row.status} />),
        }}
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
                <TextLink href={`/people/${row.managerId}`}>{row.managerName}</TextLink>
              ) : (
                <Text type="supporting">{COMMON_TEXT.noManager}</Text>
              );
            case "joined":
              return `${row.joinDate > today ? `${VOCAB.joined(row.joinDate, today)} ` : ""}${formatDate(row.joinDate)}`;
            default:
              // An Exited person also says when they left and why, as their profile does: the badge
              // and the day on one line, why on the next (Story 12 check 26).
              if (row.status === "exited" && row.exitDate) {
                const { left, why } = exitListParts(row.exitDate, row.exitReason, today);
                return (
                  <VStack gap={1}>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <StatusBadge kind="employee" status={row.status} />
                      <span className="whitespace-nowrap">
                        <Text type="supporting">{left}</Text>
                      </span>
                    </HStack>
                    {why ? <Text type="supporting">{why}</Text> : null}
                  </VStack>
                );
              }
              return (
                <StatusBadge kind="employee" status={row.status} />
              );
          }
        }}
    />
  );
}
