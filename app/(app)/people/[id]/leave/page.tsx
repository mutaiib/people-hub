import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { approveFromPersonLeaveAction } from "@/app/(app)/approvals/actions";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { ApproveButton } from "@/components/leave/approve-button";
import { requestDays } from "@/components/leave/calendar-days";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { ViewSwitch, readView } from "@/components/ui/view-switch";
import { ApproveNoteDialog, CancelDialog, EndDialog, RejectDialog, type RequestFacts } from "@/components/leave/request-dialogs";
import { BalanceCards } from "@/components/leave/balance-cards";
import { RequestGroups } from "@/components/leave/request-groups";
import { isInProgress } from "@/components/leave/request-table";
import {
  BALANCE_TEXT,
  YEAR_TEXT,
  PERSON_LEAVE_TEXT,
  TAB_TITLES,
  firstName,
} from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { LeaveMeterKey } from "@/components/ui/leave-meter";
import { Notice } from "@/components/ui/notice";
import { Switch } from "@/components/ui/switch";
import { Page } from "@/components/ui/page";
import { PEOPLE_CRUMB, readFrom, rootCrumb, trail, withFrom } from "@/components/ui/crumbs";
import { authorize, employeeTarget, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getLeaveOverview } from "@/lib/data/leave";
import { getProfile } from "@/lib/data/people";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// A person's leave: /people/[id]/leave (contracts/routes.md, "A person's leave"). The target comes
// from employeeTarget(), and each data function gets only the grant for its own action. 006 Story 10:
// an approver approves or rejects a waiting request here (check 5); HR records leave for the person
// and cancels theirs (check 6). Each button only shows: its action asks the guard again.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  // Refused: no title, so the tab shows "PeopleHub".
  const viewGate = await authorize("leave.view", target);
  if (!viewGate.ok) return {};
  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return {};
  const person = await getProfile(profileGate.grant);
  if (!person) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.personLeave(person.fullName) };
}

export default async function PersonLeavePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const viewGate = await authorize("leave.view", target);
  if (!viewGate.ok) return <NoAccess />;
  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return <NoAccess />;
  const person = await getProfile(profileGate.grant);
  if (!person) notFound();

  const query = await searchParams;
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const view = readView(query.view);
  // The calendar shows the month in the address and reads that month's year (Story 11 check 33).
  const month = calendarMonth(query.month, today);
  const { thisYear, nextYear, year: askedYear } = parseYear(query.year, today);
  const year = view === "calendar" ? Number(month.key.slice(0, 4)) : askedYear;
  const { cards, requests, approverName } = await getLeaveOverview(viewGate.grant, year);
  const recordGate = await authorize("leave.record", target);

  const first = firstName(person.fullName);
  const profileHref = `/people/${target.employeeId}`;
  const from = readFrom(query.from);
  const user = viewGate.user;

  // What each request offers this viewer, asked of the guard one request at a time. Approve and
  // Reject on a waiting request they may decide; HR's Cancel on someone else's leave, while it may
  // still be cancelled (the rule decides again).
  const actions = new Map<string, React.ReactNode>();
  for (const request of requests) {
    const inProgress = isInProgress(request, today);
    const open = request.status === "pending" || (request.status === "approved" && request.startDate > today);
    if (!open && !inProgress) continue;
    const requestTarget = await leaveRequestTarget(request.id);
    if (!requestTarget) continue;
    // Only the facts the dialogs show go to the browser, not the whole row.
    const facts: RequestFacts = {
      requestId: requestTarget.requestId,
      fullName: person.fullName,
      typeName: request.typeName,
      startDate: request.startDate,
      endDate: request.endDate,
      halfDay: request.halfDay,
      workingDays: request.workingDays,
      reason: request.reason,
    };
    if (request.status === "pending" && (await authorize("leave.approve", requestTarget)).ok) {
      actions.set(
        request.id,
        <ApproveButton
          action={approveFromPersonLeaveAction.bind(null, requestTarget.requestId)}
          fullName={person.fullName}
        >
          <RejectDialog request={facts} from="person" />
          <ApproveNoteDialog request={facts} from="person" />
        </ApproveButton>,
      );
    } else if (inProgress) {
      // HR ends someone's leave in progress early (006 Story 10 check 13).
      if (requestTarget.employeeId !== user.id && (await authorize("leave.end_early", requestTarget)).ok) {
        actions.set(
          request.id,
<EndDialog request={facts} from="person" forFirst={first} />,
        );
      }
    } else if (requestTarget.employeeId !== user.id && (await authorize("leave.cancel", requestTarget)).ok) {
      actions.set(
        request.id,
<CancelDialog request={facts} from="person" forFirst={first} />,
      );
    }
  }

  const notice =
    (await approvalNotice(query, "person")) ??
    (query.notice === "recorded" ? (
      <Notice text={PERSON_LEAVE_TEXT.recorded} tone="success" />
    ) : query.notice === "cancelled" ? (
      <Notice text={PERSON_LEAVE_TEXT.cancelled} tone="neutral" />
    ) : query.notice === "ended" ? (
      <Notice text={PERSON_LEAVE_TEXT.ended} tone="neutral" />
    ) : null);

  return (
    <Page
      tabs={{
        label: "This person",
        value: "leave",
        items: [
          { value: "profile", label: "Profile", href: withFrom(profileHref, from) },
          { value: "leave", label: "Leave", href: withFrom(`${profileHref}/leave`, from) },
        ],
      }}
      title={PERSON_LEAVE_TEXT.title(person.fullName)}
      breadcrumbs={trail(rootCrumb(from, PEOPLE_CRUMB), { label: person.fullName, href: withFrom(profileHref, from) }, { label: "Leave" })}
      notice={notice}
      action={
        recordGate.ok ? (
          <Button
            label={PERSON_LEAVE_TEXT.recordButton(first)}
            href={withFrom(`${profileHref}/leave/record`, from)}
            variant="primary"
            size="sm"
          />
        ) : undefined
      }
    >
      <VStack gap={8}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <Heading level={2}>{BALANCE_TEXT.heading(year)}</Heading>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <ViewSwitch defaultLabel={PERSON_LEAVE_TEXT.listView} value={view} />
              {view === "default" ? (
                <Switch
                  label={YEAR_TEXT.switchLabel}
                  param="year"
                  defaultValue={String(thisYear)}
                  value={String(year)}
                  size="sm"
                  choices={[
                    { value: String(thisYear), label: String(thisYear) },
                    { value: String(nextYear), label: String(nextYear) },
                  ]}
                />
              ) : null}
            </HStack>
          </HStack>
          <BalanceCards cards={cards} />
          <LeaveMeterKey />
        </VStack>
        {view === "calendar" ? (
          <LeaveCalendar
            month={month}
            days={requestDays(requests, month)}
            today={today}
            nav={calendarNav(`${profileHref}/leave`, query, month, today)}
          />
        ) : (
        <RequestGroups
          requests={requests}
          today={today}
          waitingFor={{ approverName }}
          rowAction={actions.size > 0 ? (request) => actions.get(request.id) ?? null : undefined}
        />
        )}
      </VStack>
    </Page>
  );
}
