import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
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

/** One person's profile. It decides nothing about access: it shows what it is handed. */
export function Profile({ person, contact, onLeaveIds }: Props) {
  return (
    <>
      <VStack gap={3}>
        <SectionCard title={PROFILE_TEXT.jobDetails}>
          <MetadataList>
            <MetadataListItem label={PROFILE_TEXT.workEmail}>
              {person.workEmail}
            </MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.department}>
              {person.departmentName}
            </MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.role}>
              {ROLE_LABELS[person.role]}
            </MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.joinDate}>
              {formatDate(person.joinDate)}
            </MetadataListItem>
            {person.status === "exited" && person.exitDate ? (
              <MetadataListItem label={PROFILE_TEXT.exitDate}>
                {formatDate(person.exitDate)}
              </MetadataListItem>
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
            {contact ? (
              <>
                <MetadataListItem label={PROFILE_TEXT.phone}>
                  {contact.phone ?? COMMON_TEXT.notAdded}
                </MetadataListItem>
                <MetadataListItem label={PROFILE_TEXT.emergencyContact}>
                  {contact.emergencyContact ?? COMMON_TEXT.notAdded}
                </MetadataListItem>
              </>
            ) : null}
          </MetadataList>
        </SectionCard>

        <SectionCard
          title={PROFILE_TEXT.directReports}
          count={person.directReports.length}
        >
          {person.directReports.length === 0 ? (
            <Text as="p" type="supporting">
              {PROFILE_TEXT.noReports}
            </Text>
          ) : (
            <ListRows
              rows={person.directReports.map((report) => ({
                key: report.id,
                middle: (
                  <HStack gap={2} vAlign="center">
                    <PersonAvatar name={report.fullName} />
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Link href={`/people/${report.id}`} isStandalone>
                        {report.fullName}
                      </Link>
                      <Text type="supporting">{report.jobTitle}</Text>
                    </HStack>
                  </HStack>
                ),
                end: onLeaveIds ? (
                  <Today isOnLeave={onLeaveIds.includes(report.id)} />
                ) : undefined,
              }))}
            />
          )}
        </SectionCard>
      </VStack>
    </>
  );
}

function Today({ isOnLeave }: { isOnLeave: boolean }) {
  return (
    <Text type="supporting">
      {isOnLeave ? COMMON_TEXT.onLeave : COMMON_TEXT.working}
    </Text>
  );
}
