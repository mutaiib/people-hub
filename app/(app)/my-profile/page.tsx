import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TextLink } from "@/components/ui/link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { editOwnContactAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { ContactDialog } from "@/components/people/contact-dialog";
import { COMMON_TEXT, MY_PROFILE_TEXT, PROFILE_TEXT, noticeText, firstName, titleWithDepartment } from "@/components/people/text";
import { formatDate } from "@/components/ui/format";
import { companyToday } from "@/components/ui/today";
import { VOCAB } from "@/components/ui/text";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { PetLookSetting } from "@/components/shell/pet-look-setting";
import { StatusBadge } from "@/components/ui/status-badge";
import { authorize, employeeTarget, requireUser } from "@/lib/auth/guard";
import { getContact, getProfile } from "@/lib/data/people";
import { getChecklist } from "@/lib/data/onboarding";
import { templateTaskKey } from "@/lib/domain/onboarding";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// My profile: /my-profile (006 Story 10 check 17; ER-3; check 39). The signed-in person's details,
// phone and emergency contact in one card; "Edit contact details" opens a dialog
// (`?edit=contact` opens it at once). The menu's My profile link and the new
// hire's contact task open it. The old contact page is gone (check 18). The save has the same guard
// (employee.edit_own_contact, self only); for a new hire it also does the contact task (check 15).

/** The label column of the Details lists: wide enough for "Emergency contact" on one line. */
const DETAIL_LABEL = { position: "start" as const, width: "10rem" };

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

  // A new hire whose own task is to add these: the form says both are needed to finish it (006
  // Story 12 check 22). Read under the guard's onboarding.view, as the checklist itself.
  const checklistGate = person.status === "onboarding" ? await authorize("onboarding.view", target) : null;
  const checklist = checklistGate?.ok ? await getChecklist(checklistGate.grant, companyToday()) : null;
  const forTask = checklist?.tasks.some((task) => templateTaskKey(task) === "contact_details" && task.doneBy === null) ?? false;

  const query = await searchParams;
  const value = query.notice;
  const notice = CONTACT_NOTICES.find((key) => key === value);

  return (
    <Page
      title={MY_PROFILE_TEXT.title}
      media={<PersonAvatar name={person.fullName} size="lg" />}
      titleAside={<StatusBadge kind="employee" status={person.status} />}
      help={titleWithDepartment(person.jobTitle, person.departmentName)}
      notice={<Notice text={notice ? noticeText(notice, firstName(person.fullName)) : undefined} tone="success" />}
    >
      <SectionCard title={MY_PROFILE_TEXT.detailsHeading}>
        <VStack gap={4}>
          {/* One label width for both lists, so values line up when they stack on a phone; gap-y-2 keeps the rows' own rhythm. */}
          <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
            <MetadataList label={DETAIL_LABEL}>
              <MetadataListItem label={MY_PROFILE_TEXT.name}>{person.fullName}</MetadataListItem>
              <MetadataListItem label={PROFILE_TEXT.manager}>
                {person.managerId ? (
                  <TextLink href={`/people/${person.managerId}`}>{person.managerName}</TextLink>
                ) : (
                  COMMON_TEXT.noManager
                )}
              </MetadataListItem>
              <MetadataListItem label={VOCAB.joined(person.joinDate, companyToday())}>{formatDate(person.joinDate)}</MetadataListItem>
            </MetadataList>
            {contact ? (
              <MetadataList label={DETAIL_LABEL}>
                <MetadataListItem label={PROFILE_TEXT.phone}>{contact.phone ?? COMMON_TEXT.notAdded}</MetadataListItem>
                <MetadataListItem label={PROFILE_TEXT.emergencyContact}>{contact.emergencyContact ?? COMMON_TEXT.notAdded}</MetadataListItem>
              </MetadataList>
            ) : null}
          </div>
          {contact ? (
            <HStack>
              <ContactDialog
                title={MY_PROFILE_TEXT.editContact}
                triggerLabel={MY_PROFILE_TEXT.editContact}
                startOpen={query.edit === "contact"}
                action={editOwnContactAction.bind(null, target.employeeId)}
                initial={{ phone: contact.phone ?? "", emergencyContact: contact.emergencyContact ?? "" }}
                submitLabel={MY_PROFILE_TEXT.save}
                forTask={forTask}
              />
            </HStack>
          ) : null}
        </VStack>
      </SectionCard>
      {/* Biscuit's look, Pup or Orb, kept on this device (check 39). */}
      <PetLookSetting />
      {/* Room under the last card, so Biscuit in the corner never covers its button (Story 12). */}
      <div aria-hidden="true" className="h-24 md:h-16" />
    </Page>
  );
}
