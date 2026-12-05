import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Notice as NoticeToast } from "@/components/ui/notice";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { PROFILE_LINK_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { ONBOARDING_LINK_TEXT } from "@/components/onboarding/text";
import { Profile } from "@/components/people/profile";
import { Page } from "@/components/ui/page";
import { PEOPLE_CRUMB, readFrom, rootCrumb, trail, withFrom } from "@/components/ui/crumbs";
import { PersonAvatar } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { COMMON_TEXT, NOTICES, PROFILE_TEXT, firstName, noticeText, type Notice } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getContact, getExitDetails, getProfile, listReportsOnLeave } from "@/lib/data/people";
import { formatDate } from "@/components/ui/format";
import { companyToday } from "@/components/ui/today";
import { VOCAB } from "@/components/ui/text";
import { todayInZone } from "@/lib/domain/dates";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Profile: /people/[id] (contracts/routes.md, "Profile"). Every target comes from employeeTarget(),
// and each data function gets only the grant for its own action, never the id from the address.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const viewGate = await authorize("employee.view", target);
  // Refused: no title, so the tab shows "PeopleHub".
  if (!viewGate.ok) return {};
  const person = await getProfile(viewGate.grant);
  if (!person) return { title: COMMON_TEXT.pageNotFound };
  return { title: person.fullName };
}

/** The notice to show: one of the four known values, or nothing. */
function readNotice(value: string | string[] | undefined): Notice | undefined {
  return NOTICES.find((notice) => notice === value);
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const viewGate = await authorize("employee.view", target);
  if (!viewGate.ok) return <NoAccess />;
  const person = await getProfile(viewGate.grant);
  if (!person) notFound();

  const contactGate = await authorize("employee.view_contact", target);
  const contact = contactGate.ok ? ((await getContact(contactGate.grant)) ?? undefined) : undefined;

  let onLeaveIds: string[] | undefined;
  if (person.directReports.length > 0) {
    // The same target: the profile person, whose direct reports are listed.
    const teamGate = await authorize("employee.view_team_today", target);
    if (teamGate.ok) {
      const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
      onLeaveIds = await listReportsOnLeave(teamGate.grant, today);
    }
  }

  const query = await searchParams;
  const notice = readNotice(query.notice);
  const from = readFrom(query.from);

  // These only decide whether each button shows: each page and its action ask the guard again.
  const isExited = person.status === "exited";
  const editGate = await authorize("employee.edit", target);
  const exitGate = await authorize("employee.exit", target);
  // Why someone left and HR's note (006 Story 11 check 36): read only with HR's own employee.exit grant.
  const exitDetails = isExited && exitGate.ok ? await getExitDetails(exitGate.grant) : undefined;
  const ownContactGate = await authorize("employee.edit_own_contact", target);
  const leaveGate = await authorize("leave.view", target);
  const onboardingGate = await authorize("onboarding.view", target);
  const historyGate = await authorize("activity_log.view", { kind: "none" });
  const profileHref = `/people/${target.employeeId}`;
  const leaveHref = leaveGate.user.id === target.employeeId ? "/my-leave" : `${profileHref}/leave`;
  // The page's one main action comes first and is the only primary button: Edit for HR, My profile
  // for the person themselves, else Leave. The rest are normal secondary buttons.
  const buttons: { label: string; href: string }[] = [
    editGate.ok && !isExited ? { label: PROFILE_TEXT.editButton, href: withFrom(`${profileHref}/edit`, from) } : null,
    ownContactGate.ok ? { label: PROFILE_TEXT.editContactButton, href: "/my-profile" } : null,
    // Leave is a tab for anyone else; the person themselves has no tab, so the button stays.
    leaveGate.ok && leaveGate.user.id === target.employeeId ? { label: PROFILE_LINK_TEXT.viewLeave, href: leaveGate.user.id === target.employeeId ? leaveHref : withFrom(leaveHref, from) } : null,
    onboardingGate.ok && person.status === "onboarding"
      ? { label: ONBOARDING_LINK_TEXT.viewChecklist, href: withFrom(`/onboarding/${target.employeeId}`, from) }
      : null,
    historyGate.ok ? { label: PROFILE_TEXT.historyButton, href: `/activity-log?about=${target.employeeId}` } : null,
  ].filter((button) => button !== null);
  const actions =
    buttons.length > 0 ? (
      <HStack gap={2} wrap="wrap" vAlign="center">
        {buttons.map((button, i) => (
          <Button key={button.href} label={button.label} href={button.href} variant={i === 0 ? "primary" : "secondary"} />
        ))}
      </HStack>
    ) : undefined;

  // Recording an exit sits apart from Edit: a plain button at the end of the page.
  const exitButton =
    exitGate.ok && !isExited ? (
      <VStack gap={3}>
        <Divider />
        <HStack>
          <Button label={PROFILE_TEXT.exitButton} href={withFrom(`${profileHref}/exit`, from)} variant="secondary" />
        </HStack>
      </VStack>
    ) : null;

  const ownProfile = leaveGate.user.id === target.employeeId;
  const tabs =
    leaveGate.ok && !ownProfile
      ? {
          label: "This person",
          value: "profile",
          items: [
            { value: "profile", label: "Profile", href: withFrom(profileHref, from) },
            { value: "leave", label: "Leave", href: withFrom(`${profileHref}/leave`, from) },
          ],
        }
      : undefined;

  return (
    <Page
      tabs={tabs}
      title={person.fullName}
      help={`${person.jobTitle} · ${person.departmentName} · ${VOCAB.joined(person.joinDate, companyToday())} ${formatDate(person.joinDate)}`}
      breadcrumbs={trail(rootCrumb(from, PEOPLE_CRUMB), { label: person.fullName })}
      notice={<NoticeToast tone="success" text={notice ? noticeText(notice, firstName(person.fullName)) : undefined} />}
      media={<PersonAvatar name={person.fullName} size="lg" />}
      titleAside={<StatusBadge kind="employee" status={person.status} />}
      action={actions}
    >
      <Profile person={person} contact={contact} onLeaveIds={onLeaveIds} exitDetails={exitDetails} />
      {exitButton}
    </Page>
  );
}
