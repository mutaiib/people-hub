import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Grid } from "@astryxdesign/core/Grid";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar, PersonCell } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { COMMON_TEXT, PROFILE_TEXT, ROLE_LABELS, STATUS_LABELS, firstName } from "@/components/people/text";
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

/** One person's profile. It decides nothing about access: it shows what it is handed. */
export function Profile({ person, contact, onLeaveIds }: Props) {
  const first = firstName(person.fullName);

  return (
    <>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <PersonAvatar name={person.fullName} size="lg" />
        <Text>{person.jobTitle}</Text>
        <StatusBadge kind="employee" status={person.status} />
      </HStack>

      <Grid columns={{ minWidth: 380, max: 2 }} gap={4} align="start">
        <SectionCard title={PROFILE_TEXT.jobDetails}>
          <MetadataList>
            <MetadataListItem label={PROFILE_TEXT.workEmail}>{person.workEmail}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.department}>{person.departmentName}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.role}>{ROLE_LABELS[person.role]}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.status}>{STATUS_LABELS[person.status]}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.joinDate}>{formatDate(person.joinDate)}</MetadataListItem>
            {person.status === "exited" && person.exitDate ? (
              <MetadataListItem label={PROFILE_TEXT.exitDate}>{formatDate(person.exitDate)}</MetadataListItem>
            ) : null}
            <MetadataListItem label={PROFILE_TEXT.manager}>
              {person.managerId ? (
                <Link href={`/people/${person.managerId}`} hasUnderline>
                  {person.managerName}
                </Link>
              ) : (
                COMMON_TEXT.noManager
              )}
            </MetadataListItem>
          </MetadataList>
        </SectionCard>

        <VStack gap={4}>
          {contact ? (
            <SectionCard title={PROFILE_TEXT.contactDetails}>
              <MetadataList>
                <MetadataListItem label={PROFILE_TEXT.phone}>{contact.phone ?? COMMON_TEXT.notAdded}</MetadataListItem>
                <MetadataListItem label={PROFILE_TEXT.emergencyContact}>
                  {contact.emergencyContact ?? COMMON_TEXT.notAdded}
                </MetadataListItem>
              </MetadataList>
            </SectionCard>
          ) : null}

          <SectionCard title={PROFILE_TEXT.directReports}>
            {person.directReports.length === 0 ? (
              <Text as="p">{PROFILE_TEXT.noReports(first)}</Text>
            ) : (
              <ListRows
                rows={person.directReports.map((report) => ({
                  key: report.id,
                  start: <PersonAvatar name={report.fullName} />,
                  middle: <PersonCell name={report.fullName} href={`/people/${report.id}`} detail={report.jobTitle} size="xsm" />,
                  end: onLeaveIds ? <Today isOnLeave={onLeaveIds.includes(report.id)} /> : undefined,
                }))}
              />
            )}
          </SectionCard>
        </VStack>
      </Grid>
    </>
  );
}

function Today({ isOnLeave }: { isOnLeave: boolean }) {
  return <Text type="supporting">{isOnLeave ? COMMON_TEXT.onLeave : COMMON_TEXT.working}</Text>;
}
