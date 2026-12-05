import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { approveFromPersonLeaveAction } from "@/app/(app)/approvals/actions";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { ApproveButton } from "@/components/leave/approve-button";
import { BalanceCards } from "@/components/leave/balance-cards";
import { RequestTable, isInProgress } from "@/components/leave/request-table";
import {
  APPROVALS_TEXT,
  APPROVE_NOTE_TEXT,
  BALANCE_TEXT,
  END_TEXT,
  PERSON_LEAVE_TEXT,
  REQUEST_TABLE_TEXT,
  TAB_TITLES,
  firstName,
} from "@/components/leave/text";
import { YearSwitch } from "@/components/leave/year-switch";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { formatRequestDates } from "@/components/ui/format";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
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
  const { year, thisYear, nextYear } = parseYear(query.year, today);
  const { cards, requests, approverName } = await getLeaveOverview(viewGate.grant, year);
  const recordGate = await authorize("leave.record", target);

  const first = firstName(person.fullName);
  const profileHref = `/people/${target.employeeId}`;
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
    const dates = formatRequestDates(request.startDate, request.endDate, request.halfDay);
    if (request.status === "pending" && (await authorize("leave.approve", requestTarget)).ok) {
      actions.set(
        request.id,
        <ApproveButton
          action={approveFromPersonLeaveAction.bind(null, requestTarget.requestId)}
          fullName={person.fullName}
          emphasis="secondary"
        >
          <Link
            href={`/approvals/${requestTarget.requestId}/reject?from=person`}
            label={APPROVALS_TEXT.rejectLabel(person.fullName)}
            isStandalone
            hasUnderline
          >
            {APPROVALS_TEXT.reject}
          </Link>
          <Link
            href={`/approvals/${requestTarget.requestId}/approve?from=person`}
            label={APPROVE_NOTE_TEXT.linkLabel(person.fullName)}
            isStandalone
            hasUnderline
          >
            {APPROVE_NOTE_TEXT.link}
          </Link>
        </ApproveButton>,
      );
    } else if (inProgress) {
      // HR ends someone's leave in progress early (006 Story 10 check 13).
      if (requestTarget.employeeId !== user.id && (await authorize("leave.end_early", requestTarget)).ok) {
        actions.set(
          request.id,
          <Link
            href={`/my-leave/requests/${requestTarget.requestId}/end`}
            label={END_TEXT.linkLabel(request.typeName, dates)}
            hasUnderline
          >
            {END_TEXT.link}
          </Link>,
        );
      }
    } else if (requestTarget.employeeId !== user.id && (await authorize("leave.cancel", requestTarget)).ok) {
      actions.set(
        request.id,
        <Link
          href={`/my-leave/requests/${requestTarget.requestId}/cancel`}
          label={PERSON_LEAVE_TEXT.cancelLabel(request.typeName, dates)}
          hasUnderline
        >
          {REQUEST_TABLE_TEXT.cancelLink}
        </Link>,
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
    ) : (
      <Notice tone="success" />
    ));

  return (
    <Page
      title={PERSON_LEAVE_TEXT.title(person.fullName)}
      back={{ label: PERSON_LEAVE_TEXT.back(first), href: profileHref }}
      notice={notice}
      action={
        recordGate.ok ? (
          <Button
            label={PERSON_LEAVE_TEXT.recordButton(first)}
            href={`${profileHref}/leave/record`}
            variant="primary"
          />
        ) : undefined
      }
    >
      <VStack gap={6}>
        <VStack gap={3}>
          <Heading level={2}>{BALANCE_TEXT.heading(year)}</Heading>
          <YearSwitch basePath={`${profileHref}/leave`} year={year} thisYear={thisYear} nextYear={nextYear} />
          <BalanceCards cards={cards} />
        </VStack>
        <VStack gap={3}>
          <Heading level={2}>{PERSON_LEAVE_TEXT.requestsHeading}</Heading>
          <RequestTable
            requests={requests}
            caption={PERSON_LEAVE_TEXT.caption}
            emptyText={PERSON_LEAVE_TEXT.noRequests(first)}
            waitingFor={{ approverName }}
            rowAction={actions.size > 0 ? (request) => actions.get(request.id) ?? null : undefined}
            showCancel={false}
          />
        </VStack>
      </VStack>
    </Page>
  );
}
