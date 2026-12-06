import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/VStack";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { ApproveButton } from "@/components/leave/approve-button";
import { requestDays } from "@/components/leave/calendar-days";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { CancelDialog, EndDialog, RejectDialog, type RequestFacts } from "@/components/leave/request-dialogs";
import { isInProgress } from "@/components/leave/request-table";
import {
  PERSON_LEAVE_TEXT,
  TAB_TITLES,
  firstName,
} from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { BalancesSection } from "@/components/leave/balances-section";
import { RequestsView } from "@/components/leave/requests-view";
import { PersonPage } from "@/components/people/person-page";
import { personTabs } from "@/app/(app)/people/[id]/person-tabs";
import { Notice } from "@/components/ui/notice";
import { readFrom, withFrom } from "@/components/ui/crumbs";
import { authorize, employeeTarget, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getLeaveOverview, listHolidaysInMonth } from "@/lib/data/leave";
import { getProfile } from "@/lib/data/people";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";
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
  // The balances read the year asked for; the calendar shows the month in the address (Story 11 check 33).
  const month = calendarMonth(query.month, today);
  const { thisYear, nextYear, year } = parseYear(query.year, today);
  const { cards, requests, approverName } = await getLeaveOverview(viewGate.grant, year);
  const monthHolidays = await listHolidaysInMonth(viewGate.grant, month);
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
    // The days-left line in Approve and Reject, as on Approvals (check 28): read from the card of
    // the year shown. A waiting request is already in the card's waiting days, so its days left are
    // the card's; it could still be approved while the days used and this one fit what was given.
    const card = request.status === "pending" && yearOf(request.startDate) === year
      ? cards.find((c) => c.leaveTypeId === request.leaveTypeId)
      : undefined;
    if (card) {
      facts.available = card.available;
      facts.leftAfter = card.allocated === null ? null : card.allocated - card.used - request.workingDays;
    }
    if (request.status === "pending" && (await authorize("leave.approve", requestTarget)).ok) {
      actions.set(
        request.id,
        <ApproveButton request={facts} from="person">
          <RejectDialog request={facts} from="person" />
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
    <PersonPage
      personId={target.employeeId}
      person={person}
      from={from}
      active="leave"
      tabs={await personTabs(target, from)}
      notice={notice}
      action={recordGate.ok ? <Button label={PERSON_LEAVE_TEXT.recordButton} href={withFrom(`${profileHref}/leave/record`, from)} variant="primary" /> : undefined}
    >
      <VStack gap={8}>
        <BalancesSection cards={cards} year={year} thisYear={thisYear} nextYear={nextYear} />
        <RequestsView
          path={`${profileHref}/leave`}
          query={query}
          calendar={<LeaveCalendar month={month} days={requestDays(requests, month, monthHolidays)} today={today} nav={calendarNav(`${profileHref}/leave`, query, month, today)} />}
          requests={requests}
          today={today}
          waitingFor={{ approverName }}
          rowAction={actions.size > 0 ? (request) => actions.get(request.id) ?? null : undefined}
        />
      </VStack>
    </PersonPage>
  );
}
