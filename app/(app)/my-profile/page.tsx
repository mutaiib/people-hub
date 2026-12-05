import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { editOwnContactAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { ContactForm } from "@/components/people/contact-form";
import { COMMON_TEXT, MY_PROFILE_TEXT, PROFILE_TEXT, noticeText, firstName } from "@/components/people/text";
import { formatDate } from "@/components/ui/format";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { authorize, employeeTarget, requireUser } from "@/lib/auth/guard";
import { getContact, getProfile } from "@/lib/data/people";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// My profile: /my-profile (006 Story 10 check 17; ER-3). The signed-in person's own details, and
// their phone and emergency contact to edit right here. The menu's My profile link and the new
// hire's contact task open it. The save is the contact page's action, with the same guard
// (employee.edit_own_contact, self only); for a new hire it also does the contact task (check 15).

export const metadata: Metadata = { title: MY_PROFILE_TEXT.title };

/** The notices a contact save lands with. */
const CONTACT_NOTICES = ["contact_saved", "contact_task_done", "contact_all_done", "contact_unchanged"] as const;

export default async function MyProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  // The target comes from the guard's own lookup of the signed-in person, as for any profile.
  const target = await employeeTarget(user.id);
  if (!target) notFound();

  const viewGate = await authorize("employee.view", target);
  if (!viewGate.ok) return <NoAccess />;
  const person = await getProfile(viewGate.grant);
  if (!person) notFound();

  const contactGate = await authorize("employee.edit_own_contact", target);
  const contact = contactGate.ok ? await getContact(contactGate.grant) : null;

  const value = (await searchParams).notice;
  const notice = CONTACT_NOTICES.find((key) => key === value);

  return (
    <Page
      title={MY_PROFILE_TEXT.title}
      media={<PersonAvatar name={person.fullName} size="lg" />}
      titleAside={<StatusBadge kind="employee" status={person.status} />}
      help={`${person.jobTitle} · ${person.departmentName}`}
      notice={<Notice text={notice ? noticeText(notice, firstName(person.fullName)) : undefined} tone="success" />}
    >
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SectionCard title={MY_PROFILE_TEXT.detailsHeading}>
          <MetadataList>
            <MetadataListItem label={MY_PROFILE_TEXT.name}>{person.fullName}</MetadataListItem>
            <MetadataListItem label={MY_PROFILE_TEXT.jobTitle}>{person.jobTitle}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.department}>{person.departmentName}</MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.manager}>
              {person.managerId ? (
                <Link href={`/people/${person.managerId}`} isStandalone>
                  {person.managerName}
                </Link>
              ) : (
                COMMON_TEXT.noManager
              )}
            </MetadataListItem>
            <MetadataListItem label={PROFILE_TEXT.joinDate}>{formatDate(person.joinDate)}</MetadataListItem>
          </MetadataList>
        </SectionCard>

        {contact ? (
          <SectionCard title={MY_PROFILE_TEXT.contactHeading}>
            <ContactForm
              action={editOwnContactAction.bind(null, target.employeeId)}
              initial={{ phone: contact.phone ?? "", emergencyContact: contact.emergencyContact ?? "" }}
              submitLabel={MY_PROFILE_TEXT.save}
              from="my_profile"
            />
          </SectionCard>
        ) : null}
      </div>
    </Page>
  );
}
