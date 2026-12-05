import { HStack } from "@astryxdesign/core/HStack";
import { TextLink } from "@/components/ui/link";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { Grid } from "@astryxdesign/core/Grid";
import { SectionCard } from "@/components/ui/section-card";
import {
  COMMON_TEXT,
  PROFILE_TEXT,
  ROLE_LABELS,
} from "@/components/people/text";
import { formatDate } from "@/components/ui/format";
import type { EmployeeStatus, Role } from "@/lib/types";

type Person = {
  fullName: string;
  workEmail: string;
  jobTitle: string;
  role: Role;
  status: EmployeeStatus;
  joinDate: string;
  exitDate: string | null;
  departmentName: string;
  managerId: string | null;
  managerName: string | null;
  directReports: { id: string; fullName: string; jobTitle: string }[];
};

type Props = {
  person: Person;
  /** The "Contact details" section shows only when this is given. */
  contact?: { phone: string | null; emergencyContact: string | null };
  /** "Working" or "On leave" shows beside each direct report only when this is given. */
  onLeaveIds?: string[];
};

/**
 * One person's profile (006 Story 11 check 37): one Details card, two columns from tablet width
 * up and one on a phone. Direct reports is a row of names, not a second card. It decides nothing
 * about access: it shows what it is handed.
 */
export function Profile({ person, contact, onLeaveIds }: Props) {
  return (
    <SectionCard title={PROFILE_TEXT.jobDetails}>
      <Grid columns={{ minWidth: 320 }} gap={6}>
        <MetadataList>
          <MetadataListItem label={PROFILE_TEXT.workEmail}>{person.workEmail}</MetadataListItem>
          <MetadataListItem label={PROFILE_TEXT.role}>{ROLE_LABELS[person.role]}</MetadataListItem>
          {person.status === "exited" && person.exitDate ? (
            <MetadataListItem label={PROFILE_TEXT.exitDate}>{formatDate(person.exitDate)}</MetadataListItem>
          ) : null}
          <MetadataListItem label={PROFILE_TEXT.manager}>
            {person.managerId ? <TextLink href={`/people/${person.managerId}`}>{person.managerName}</TextLink> : COMMON_TEXT.noManager}
          </MetadataListItem>
        </MetadataList>
        <MetadataList>
          {contact ? (
            <>
              <MetadataListItem label={PROFILE_TEXT.phone}>{contact.phone ?? COMMON_TEXT.notAdded}</MetadataListItem>
              <MetadataListItem label={PROFILE_TEXT.emergencyContact}>{contact.emergencyContact ?? COMMON_TEXT.notAdded}</MetadataListItem>
            </>
          ) : null}
          <MetadataListItem label={PROFILE_TEXT.directReports}>
            {person.directReports.length === 0 ? (
              PROFILE_TEXT.noReports
            ) : (
              <HStack gap={2} wrap="wrap" vAlign="center">
                {person.directReports.map((report) => (
                  <span key={report.id}>
                    <TextLink href={`/people/${report.id}`}>{report.fullName}</TextLink>
                    {onLeaveIds?.includes(report.id) ? <Text type="supporting"> · {COMMON_TEXT.onLeave}</Text> : null}
                  </span>
                ))}
              </HStack>
            )}
          </MetadataListItem>
        </MetadataList>
      </Grid>
    </SectionCard>
  );
}
