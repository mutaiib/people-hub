import { HStack } from "@astryxdesign/core/HStack";
import { TextLink } from "@/components/ui/link";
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
  exitWhen,
} from "@/components/people/text";
import { DEFAULT_COMPANY_TIME_ZONE, todayInZone } from "@/lib/domain/dates";
import type { ExitReason } from "@/lib/domain/exit-input";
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
  /** Why they left and HR's note. The page gives them only to HR (getExitDetails, employee.exit grant). */
  exitDetails?: { reason: ExitReason | null; note: string | null };
};

/** One person's profile. It decides nothing about access: it shows what it is handed. */
export function Profile({ person, contact, onLeaveIds, exitDetails }: Props) {
  return (
    <>
      <VStack gap={3}>
        <SectionCard title={PROFILE_TEXT.jobDetails}>
          <MetadataList>
            <MetadataListItem label={PROFILE_TEXT.workEmail}>
              {person.workEmail}
            </MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.role}>
              {ROLE_LABELS[person.role]}
            </MetadataListItem>
            {person.status === "exited" && person.exitDate ? (
              <ExitDetails exitDate={person.exitDate} details={exitDetails} />
            ) : null}
            <MetadataListItem label={PROFILE_TEXT.manager}>
              {person.managerId ? (
                <TextLink href={`/people/${person.managerId}`}>{person.managerName}</TextLink>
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

        {person.directReports.length === 0 ? (
          <Text as="p" type="supporting">
            {PROFILE_TEXT.noReports}
          </Text>
        ) : (
          <SectionCard title={PROFILE_TEXT.directReports} count={person.directReports.length}>
            <ListRows
              rows={person.directReports.map((report) => ({
                key: report.id,
                middle: (
                  <HStack gap={2} vAlign="center">
                    <PersonAvatar name={report.fullName} />
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <TextLink href={`/people/${report.id}`}>{report.fullName}</TextLink>
                      <Text type="supporting">{report.jobTitle}</Text>
                    </HStack>
                  </HStack>
                ),
                end: onLeaveIds ? <Today isOnLeave={onLeaveIds.includes(report.id)} /> : undefined,
              }))}
            />
          </SectionCard>
        )}
      </VStack>
    </>
  );
}

/**
 * "Left on Fri 4 Dec" for everyone; " · Resigned" and HR's note only when the page handed them over,
 * which it does for HR alone (006 Story 11 check 36; ER-1 red line of 5 Dec 2026).
 */
function ExitDetails({ exitDate, details }: { exitDate: string; details?: { reason: ExitReason | null; note: string | null } }) {
  // The same today formatDate uses, so the year shows only when it is not this year.
  const today = todayInZone(DEFAULT_COMPANY_TIME_ZONE, new Date());
  return (
    <>
      <MetadataListItem label={PROFILE_TEXT.leftOn}>{exitWhen(exitDate, details?.reason ?? null, today)}</MetadataListItem>
      {details?.note ? <MetadataListItem label={PROFILE_TEXT.exitNote}>{details.note}</MetadataListItem> : null}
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
