import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { StatusBadge } from "@/components/ui/status-badge";
import { COMMON_TEXT, PROFILE_TEXT, ROLE_LABELS, STATUS_LABELS, firstName, noticeText, type Notice } from "@/components/people/text";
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
  notice?: Notice;
  /** The buttons under the heading. */
  actions?: React.ReactNode;
  /** The "Contact details" section shows only when this is given. */
  contact?: { phone: string | null; emergencyContact: string | null };
  /** "Working" or "On leave" shows beside each direct report only when this is given. */
  onLeaveIds?: string[];
};

/** One person's profile. It decides nothing about access: it shows what it is handed. */
export function Profile({ person, notice, actions, contact, onLeaveIds }: Props) {
  const first = firstName(person.fullName);

  return (
    <VStack gap={6} padding={6}>
      <VStack gap={3}>
        <Link href="/people" isStandalone hasUnderline>
          {COMMON_TEXT.backToPeople}
        </Link>
        <VStack gap={1}>
          <Heading level={1}>{person.fullName}</Heading>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text>{person.jobTitle}</Text>
            <StatusBadge kind="employee" status={person.status} />
          </HStack>
        </VStack>
        {notice ? <Banner status="success" title={noticeText(notice, first)} /> : null}
        {actions}
      </VStack>

      <VStack gap={3}>
        <Heading level={2}>{PROFILE_TEXT.jobDetails}</Heading>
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
      </VStack>

      {contact ? (
        <VStack gap={3}>
          <Heading level={2}>{PROFILE_TEXT.contactDetails}</Heading>
          <MetadataList>
            <MetadataListItem label={PROFILE_TEXT.phone}>{contact.phone ?? COMMON_TEXT.notAdded}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.emergencyContact}>
              {contact.emergencyContact ?? COMMON_TEXT.notAdded}
            </MetadataListItem>
          </MetadataList>
        </VStack>
      ) : null}

      <VStack gap={3}>
        <Heading level={2}>{PROFILE_TEXT.directReports}</Heading>
        {person.directReports.length === 0 ? (
          <Text as="p">{PROFILE_TEXT.noReports(first)}</Text>
        ) : (
          <VStack maxWidth={640}>
            <List hasDividers edge="flush">
              {person.directReports.map((report) => (
                <ListItem
                  key={report.id}
                  label={
                    <Link href={`/people/${report.id}`} hasUnderline>
                      {report.fullName}
                    </Link>
                  }
                  description={<Text type="supporting">{report.jobTitle}</Text>}
                  endContent={onLeaveIds ? <Today isOnLeave={onLeaveIds.includes(report.id)} /> : undefined}
                />
              ))}
            </List>
          </VStack>
        )}
      </VStack>
    </VStack>
  );
}

function Today({ isOnLeave }: { isOnLeave: boolean }) {
  return isOnLeave ? (
    <Badge variant="warning" label={COMMON_TEXT.onLeave} />
  ) : (
    <Badge variant="neutral" label={COMMON_TEXT.working} />
  );
}
