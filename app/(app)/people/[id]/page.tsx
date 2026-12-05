import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Notice as NoticeToast } from "@/components/ui/notice";
import { PROFILE_LINK_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { ONBOARDING_LINK_TEXT } from "@/components/onboarding/text";
import { PersonPage } from "@/components/people/person-page";
import { MoreMenu } from "@/components/ui/more-menu";
import { Profile } from "@/components/people/profile";
import { readFrom, withFrom } from "@/components/ui/crumbs";
import { COMMON_TEXT, NOTICES, PROFILE_TEXT, firstName, noticeText, type Notice } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getContact, getExitDetails, getProfile, listReportsOnLeave } from "@/lib/data/people";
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
    ownContactGate.ok ? { label: PROFILE_TEXT.editContactButton, href: "/my-profile?edit=contact" } : null,
    // Leave is a link on every profile, where leave.view allows it (check 38); the leave page's breadcrumbs lead back.
    leaveGate.ok ? { label: PROFILE_LINK_TEXT.viewLeave, href: leaveGate.user.id === target.employeeId ? leaveHref : withFrom(leaveHref, from) } : null,
    onboardingGate.ok && person.status === "onboarding"
      ? { label: ONBOARDING_LINK_TEXT.viewChecklist, href: withFrom(`/onboarding/${target.employeeId}`, from) }
      : null,
    historyGate.ok ? { label: PROFILE_TEXT.historyButton, href: `/activity-log?about=${target.employeeId}` } : null,
  ].filter((button) => button !== null);
  // Record exit sits in "More" beside Edit and History, only when the guard allows it (006 Story 11 check 37).
  const moreItems = exitGate.ok && !isExited ? [{ label: PROFILE_TEXT.exitButton, href: withFrom(`${profileHref}/exit`, from) }] : [];
  // On a phone: the main button and one More menu with the rest, so the header is one row (phone
  // review, 5 Dec). Every link stays one tap away inside More.
  const phoneMore = [...buttons.slice(1), ...moreItems];
  const actions = (
    <>
      <div className="hidden flex-wrap items-center gap-2 md:flex">
        {buttons.map((button, i) => (
          <Button key={button.href} label={button.label} href={button.href} variant={i === 0 ? "primary" : "secondary"} />
        ))}
        {moreItems.length > 0 ? <MoreMenu items={moreItems} /> : null}
      </div>
      <div className="flex items-center gap-2 md:hidden">
        {buttons[0] ? <Button label={buttons[0].label} href={buttons[0].href} variant="primary" /> : null}
        {phoneMore.length > 0 ? <MoreMenu items={phoneMore} /> : null}
      </div>
    </>
  );

  return (
    <PersonPage
      personId={target.employeeId}
      person={person}
      from={from}
      active="profile"
      notice={<NoticeToast tone="success" text={notice ? noticeText(notice, firstName(person.fullName)) : undefined} />}
      action={buttons.length > 0 || moreItems.length > 0 ? actions : undefined}
    >
      <Profile person={person} contact={contact} onLeaveIds={onLeaveIds} exitDetails={exitDetails} />
    </PersonPage>
  );
}
