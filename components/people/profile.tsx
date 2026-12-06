import { TextLink } from "@/components/ui/link";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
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

/**
 * One person's profile (006 Story 11 checks 37 and 39): a Details card and a Reporting line card
 * side by side from desktop width, stacked on a phone. The manager shows once, in the reporting
 * line. It decides nothing about access: it shows what it is handed.
 */
export function Profile({ person, contact, onLeaveIds, exitDetails }: Props) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <SectionCard title={PROFILE_TEXT.jobDetails}>
        <MetadataList>
          <MetadataListItem label={PROFILE_TEXT.workEmail}>
            {/* Wraps only after the "@" or before a dot, never mid-word (check 39; owner audit, 6 Dec 2026). */}
            <span className="break-normal [overflow-wrap:normal]">{emailWithBreaks(person.workEmail)}</span>
          </MetadataListItem>
          <MetadataListItem label={PROFILE_TEXT.role}>{ROLE_LABELS[person.role]}</MetadataListItem>
          {person.status === "exited" && person.exitDate ? (
            <ExitDetails exitDate={person.exitDate} details={exitDetails} />
          ) : null}
          {contact ? (
            <>
              <MetadataListItem label={PROFILE_TEXT.phone}>{contact.phone ?? COMMON_TEXT.notAdded}</MetadataListItem>
              <MetadataListItem label={PROFILE_TEXT.emergencyContact}>{contact.emergencyContact ?? COMMON_TEXT.notAdded}</MetadataListItem>
            </>
          ) : null}
        </MetadataList>
      </SectionCard>
      <SectionCard title={PROFILE_TEXT.reportingLine}>
        <ReportingLine person={person} onLeaveIds={onLeaveIds} />
      </SectionCard>
    </div>
  );
}

/**
 * Manager above, the person, direct reports below, joined by one quiet line: who reports to whom
 * at a glance (ER-3 red line of 5 Dec 2026). Every other name is a link to that profile.
 */
function ReportingLine({ person, onLeaveIds }: { person: Person; onLeaveIds?: string[] }) {
  const line = "border-l-2 border-[var(--color-border)]";
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      <li className="flex items-center gap-3 pb-3">
        {person.managerId && person.managerName ? (
          <>
            <PersonAvatar name={person.managerName} size="md" />
            <span className="flex min-w-0 flex-col">
              <TextLink href={`/people/${person.managerId}`}>{person.managerName}</TextLink>
              <Text type="supporting">{PROFILE_TEXT.manager}</Text>
            </span>
          </>
        ) : (
          <Text type="supporting">{COMMON_TEXT.noManager}</Text>
        )}
      </li>
      <li className={`ml-5 ${line} pl-6`}>
        <div className="flex items-center gap-3 rounded-md bg-[var(--color-background-secondary,#f3f5f9)] px-3 py-2">
          <PersonAvatar name={person.fullName} size="md" />
          <span className="flex min-w-0 flex-col">
            <Text weight="semibold">{person.fullName}</Text>
            <Text type="supporting">{person.jobTitle}</Text>
          </span>
        </div>
        {person.directReports.length === 0 ? (
          <p className="m-0 py-3">
            <Text type="supporting">{PROFILE_TEXT.noReportsLine}</Text>
          </p>
        ) : (
          <ul className={`m-0 ml-5 mt-3 flex list-none flex-col gap-3 ${line} p-0 pl-6`} aria-label={PROFILE_TEXT.directReports}>
            {person.directReports.map((report) => (
              <li key={report.id} className="flex items-center gap-3">
                <PersonAvatar name={report.fullName} size="sm" />
                <span className="flex min-w-0 flex-col">
                  <TextLink href={`/people/${report.id}`}>{report.fullName}</TextLink>
                  <Text type="supporting">
                    {report.jobTitle}
                    {onLeaveIds?.includes(report.id) ? ` · ${COMMON_TEXT.onLeave}` : ""}
                  </Text>
                </span>
              </li>
            ))}
          </ul>
        )}
      </li>
    </ol>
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

/** A work email that may wrap only after its "@" or before a dot: "aarav.bose@" / "peoplehub" / ".example". */
function emailWithBreaks(email: string): React.ReactNode[] {
  return email.split(/(?<=@)|(?=\.)/).flatMap((part, i) => (i === 0 ? [part] : [<wbr key={i} />, part]));
}
