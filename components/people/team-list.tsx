import { HStack } from "@astryxdesign/core/HStack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { COMMON_TEXT, MY_TEAM_TEXT, teamCount } from "@/components/people/text";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { PersonCell } from "@/components/ui/person";
import { companyToday } from "@/components/ui/today";
import { EmptyList } from "@/components/ui/states";

export type TeamRow = {
  id: string;
  fullName: string;
  jobTitle: string;
  today: "working" | "on_leave";
  /** Their next approved leave, or null (006 Story 10 check 1). */
  nextLeave: { startDate: string; endDate: string; halfDay: boolean } | null;
};

const TODAY = {
  working: { variant: "success", label: COMMON_TEXT.working },
  on_leave: { variant: "warning", label: COMMON_TEXT.onLeave },
} as const;

/** The asker's direct reports. It decides nothing about access: it shows what it is handed. */
export function TeamList({ rows }: { rows: TeamRow[] }) {
  if (rows.length === 0) {
    return <EmptyList title={MY_TEAM_TEXT.empty} why={MY_TEAM_TEXT.emptyWhy} />;
  }

  const { columns } = MY_TEAM_TEXT;
  return (
    <VStack gap={2}>
      <Text as="p">{teamCount(rows.length)}</Text>
      <DataList
        inCard
        caption={MY_TEAM_TEXT.caption}
        columns={[
          { key: "name", label: columns.name, isMain: true },
          { key: "jobTitle", label: columns.jobTitle },
          { key: "today", label: columns.today },
          { key: "nextLeave", label: columns.nextLeave },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        renderCell={(row, key) => {
          switch (key) {
            case "name":
              return <PersonCell name={row.fullName} href={`/people/${row.id}`} />;
            case "jobTitle":
              return row.jobTitle;
            case "nextLeave":
              return row.nextLeave
                ? <DateText start={row.nextLeave.startDate} end={row.nextLeave.endDate} halfDay={row.nextLeave.halfDay} today={companyToday()} />
                : MY_TEAM_TEXT.noNextLeave;
            default: {
              // The dot and the word together: colour never carries the status alone.
              const { variant, label } = TODAY[row.today];
              return (
                <HStack gap={2} vAlign="center">
                  <StatusDot variant={variant} label={label} />
                  <Text type="body">{label}</Text>
                </HStack>
              );
            }
          }
        }}
      />
    </VStack>
  );
}
