import { HStack } from "@astryxdesign/core/HStack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { COMMON_TEXT, MY_TEAM_TEXT } from "@/components/people/text";
import { DataList } from "@/components/ui/data-list";
import { formatShortDate } from "@/components/ui/format";
import { SectionCard } from "@/components/ui/section-card";
import { withFrom } from "@/components/ui/crumbs";
import { PersonCell } from "@/components/ui/person";
import { companyToday } from "@/components/ui/today";
import { StatusBadge } from "@/components/ui/status-badge";
import type { EmployeeStatus } from "@/lib/types";
import { PeopleEmpty } from "@/components/people/empty";

export type TeamRow = {
  id: string;
  fullName: string;
  jobTitle: string;
  status: EmployeeStatus;
  today: "working" | "on_leave";
  /** The join date while it is still ahead: the column then says "Starts Mon 14 Dec". */
  startsOn?: string | null;
  /** Their next approved leave, or null (006 Story 10 check 1). */
  nextLeave: { startDate: string; endDate: string; halfDay: boolean; waiting: boolean } | null;
};

const TODAY = {
  working: { variant: "success", label: COMMON_TEXT.working },
  on_leave: { variant: "warning", label: COMMON_TEXT.onLeave },
} as const;

/** The asker's direct reports. It decides nothing about access: it shows what it is handed. */
export function TeamList({ rows }: { rows: TeamRow[] }) {
  if (rows.length === 0) {
    return <PeopleEmpty title={MY_TEAM_TEXT.empty} />;
  }

  const { columns } = MY_TEAM_TEXT;
  return (
    <SectionCard title={MY_TEAM_TEXT.sectionTitle} count={rows.length}>
      <DataList
        caption={MY_TEAM_TEXT.caption}
        columns={[
          { key: "name", label: columns.name, isMain: true },
          { key: "jobTitle", label: columns.jobTitle },
          { key: "today", label: columns.today },
          { key: "nextLeave", label: columns.nextLeave },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        // On a phone: name (with "Off now"), then "Job title · Next leave Mon 14 Dec · waiting"; the
        // Onboarding badge at the right. Today's status shows only when they are off (Story 12 check 11).
        // Someone who hasn't joined yet reads "Job title · Starts Sun 14 Mar", as on a computer (check 16).
        phone={{
          line: (row) =>
            [
              row.jobTitle,
              row.startsOn ? MY_TEAM_TEXT.starts(formatShortDate(row.startsOn, companyToday())) : null,
              row.nextLeave
                ? `${columns.nextLeave} ${[formatShortDate(row.nextLeave.startDate, companyToday()), row.nextLeave.halfDay ? MY_TEAM_TEXT.halfDay : null, row.nextLeave.waiting ? MY_TEAM_TEXT.waiting : null].filter(Boolean).join(" · ")}`
                : null,
            ]
              .filter(Boolean)
              .join(" · "),
          end: (row) => (row.status === "onboarding" ? <StatusBadge kind="employee" status="onboarding" /> : null),
        }}
        renderCell={(row, key) => {
          switch (key) {
            case "name":
              return (
                <PersonCell
                  name={row.fullName}
                  href={withFrom(`/people/${row.id}`, "my_team")}
                  detail={
                    row.today === "on_leave" ? MY_TEAM_TEXT.offNow : undefined
                  }
                />
              );
            case "jobTitle":
              return row.jobTitle;
            case "nextLeave":
              // One line, muted: "Mon 14 Dec · waiting" (006 Story 11 check 38).
              return row.nextLeave ? (
                <span className="whitespace-nowrap">
                  <Text type="supporting" hasTabularNumbers>
                    {[
                      formatShortDate(row.nextLeave.startDate, companyToday()),
                      row.nextLeave.halfDay ? MY_TEAM_TEXT.halfDay : null,
                      row.nextLeave.waiting ? MY_TEAM_TEXT.waiting : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </span>
              ) : (
                <Text type="supporting">{MY_TEAM_TEXT.noNextLeave}</Text>
              );
            default: {
              // The dot and the word together: colour never carries the status alone.
              const { variant, label } = row.startsOn ? { variant: "neutral" as const, label: MY_TEAM_TEXT.starts(formatShortDate(row.startsOn, companyToday())) } : TODAY[row.today];
              return (
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <StatusDot variant={variant} label={label} />
                  <Text>{label}</Text>
                  {row.status === "onboarding" ? <StatusBadge kind="employee" status="onboarding" /> : null}
                </HStack>
              );
            }
          }
        }}
      />
    </SectionCard>
  );
}
