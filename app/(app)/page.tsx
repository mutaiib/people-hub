import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDateLine, greeting } from "@/components/ui/format";
import { companyToday } from "@/components/ui/today";
import { ApprovalsPart } from "@/app/(app)/_home/approvals-part";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { FiguresPart } from "@/app/(app)/_home/figures-part";
import { PartBoundary } from "@/components/home/part-boundary";
import { ChangesPart } from "@/app/(app)/_home/changes-part";
import { BalancesPart } from "@/app/(app)/_home/balances-part";
import { NextLeavePart } from "@/app/(app)/_home/next-leave-part";
import { WelcomePart } from "@/app/(app)/_home/welcome-part";
import { loadMyChecklistProgress } from "@/app/(app)/_home/reads";
import { MyTasksPart } from "@/app/(app)/_home/my-tasks-part";
import { OffWeekPart } from "@/app/(app)/_home/off-week-part";
import { OnboardingPart } from "@/app/(app)/_home/onboarding-part";
import { RequestsPart } from "@/app/(app)/_home/requests-part";
import { taskHref } from "@/components/onboarding/text";
import { Part } from "@/components/home/part";
import { HOME_TEXT, MY_TASKS_TEXT, weekLine } from "@/components/home/text";
import { MonthPart } from "@/app/(app)/_home/month-part";
import { weekOf } from "@/lib/domain/home";
import { DIRECTORY_TEXT } from "@/components/people/text";
import { MY_LEAVE_NOTICES, MY_LEAVE_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { listMyTasks } from "@/lib/data/onboarding";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { SECTIONS } from "@/lib/domain/sections";

// Home: / (contracts/routes.md, "Home"). Each part has its own guard call and gets only that
// grant; a part the guard refuses is left out. The person is the signed-in one: their id comes
// from the guard, never from the address.

const section = SECTIONS.find(({ id }) => id === "home")!;

export const metadata: Metadata = { title: section.label };

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", {
    kind: "section",
    section: "home",
  });
  if (!gate.ok) return <NoAccess />;
  const user = gate.user;

  // Every check below is independent, so they run together rather than one after another.
  const [approvals, tasks, target, offWeek, company, changes, addGate] =
    await Promise.all([
      authorize("leave.list_pending", { kind: "none" }),
      authorize("onboarding.list_my_tasks", { kind: "none" }),
      employeeTarget(user.id),
      authorize("leave.list_off_week", { kind: "none" }),
      authorize("home.view_company", { kind: "none" }),
      authorize("home.view_changes", { kind: "none" }),
      authorize("employee.create", { kind: "none" }),
    ]);
  const [leave, applyGate, onboarding] = await Promise.all([
    target ? authorize("leave.view", target) : null,
    target ? authorize("leave.apply", target) : null,
    company.ok ? authorize("onboarding.list", { kind: "none" }) : null,
  ]);

  const searchQuery = await searchParams;
  const todayIso = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());

  // A new hire's welcome: their own checklist progress (check 10).
  const isNewHire = user.status === "onboarding";
  const ownChecklist = isNewHire && target ? await authorize("onboarding.view", target) : null;
  const progress = ownChecklist?.ok ? await loadMyChecklistProgress(ownChecklist.grant, todayIso) : null;

  const myTasks = tasks.ok
    ? await listMyTasks(
        tasks.grant,
        todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()),
      )
    : null;

  // The one main action. HR adds an employee; an approver approves on each row; a new hire opens
  // the first task; everyone else applies for leave. Each button only shows: its page asks the guard.
  const firstTask = myTasks?.[0];
  let action: React.ReactNode = null;
  if (addGate.ok) {
    action = (
      <HStack gap={2} wrap="wrap">
        {applyGate?.ok ? (
          <Button label={MY_LEAVE_TEXT.applyButton} href="/my-leave/apply" />
        ) : null}
        <Button
          label={DIRECTORY_TEXT.addButton}
          href="/people/new"
          variant="primary"
        />
      </HStack>
    );
  } else if (!approvals.ok && firstTask) {
    action = (
      <Button
        label={MY_TASKS_TEXT.openTask}
        href={(firstTask.own && taskHref(firstTask)) || `/onboarding/${firstTask.employeeId}`}
        variant="primary"
      />
    );
  } else if (applyGate?.ok) {
    action = (
      <Button
        label={MY_LEAVE_TEXT.applyButton}
        href="/my-leave/apply"
        variant={approvals.ok ? "secondary" : "primary"}
      />
    );
  }

  // Approved (with its dates and Undo), or an undo's answer (006 Story 10 check 1).
  const leaveNotice =
    searchQuery.notice === "cancelled"
      ? MY_LEAVE_NOTICES.cancelled
      : searchQuery.notice === "ended"
        ? MY_LEAVE_NOTICES.ended
        : undefined;
  const notice =
    (await approvalNotice(searchQuery, "home")) ??
    (leaveNotice ? <Notice text={leaveNotice} tone="success" /> : <Notice tone="success" />);
  const { headings } = HOME_TEXT;

  const today = companyToday();
  const week = weekOf(today);

  const myLeave = leave?.ok ? (
    <Part
      heading={headings.balances}
      href="/my-leave"
      linkLabel={HOME_TEXT.openMyLeave}
    >
      <BalancesPart grant={leave.grant} />
    </Part>
  ) : null;

  return (
    <Page
      title={`${greeting(new Date(), getConfig().COMPANY_TIME_ZONE)}, ${user.fullName.split(" ")[0]}`}
      eyebrow={formatDateLine(today)}
      notice={notice}
      action={action}
    >
      {company.ok ? (
        <PartBoundary>
          <FiguresPart
              today={todayIso}
              grants={{
                approvals: approvals.ok ? approvals.grant : null,
                onboarding: onboarding?.ok ? onboarding.grant : null,
                offWeek: offWeek.ok ? offWeek.grant : null,
              }}
            />
        </PartBoundary>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <VStack gap={4}>
          {/* What needs me, first: requests to decide, then my tasks by when they are due. Empty cards stay off Home. */}
          {approvals.ok ? (
            <Part heading={headings.approvals} isSelfFramed mayHide>
              <ApprovalsPart
                grant={approvals.grant}
                emphasis="primary"
              />
            </Part>
          ) : null}
          {progress ? (
            <Part heading={headings.welcome} isSelfFramed>
              <WelcomePart firstName={user.fullName.split(" ")[0]} progress={progress} />
            </Part>
          ) : null}
          {tasks.ok ? (
            <Part heading={headings.myTasks} isSelfFramed>
              <MyTasksPart tasks={myTasks ?? []} selected={typeof searchQuery.tasks === "string" ? searchQuery.tasks : undefined} />
            </Part>
          ) : null}
          {leave?.ok ? (
            <Part heading={headings.nextLeave} isSelfFramed mayHide>
              <NextLeavePart grant={leave.grant} />
            </Part>
          ) : null}
          {leave?.ok ? (
            <Part heading={headings.requests} isSelfFramed mayHide>
              <RequestsPart grant={leave.grant} />
            </Part>
          ) : null}
          {company.ok ? myLeave : null}
          {changes.ok ? (
            <Part heading={headings.changes} isSelfFramed mayHide>
              <ChangesPart grant={changes.grant} />
            </Part>
          ) : null}
        </VStack>
        <VStack gap={4}>
          {/* The company at a glance. */}
          {onboarding?.ok ? (
            <Part heading={headings.onboarding} isSelfFramed>
              <OnboardingPart grant={onboarding.grant} />
            </Part>
          ) : null}
          {offWeek.ok ? (
            <Part
              heading={headings.offWeek}
              isSelfFramed
              mayHide
              id="off-this-week"
            >
              <OffWeekPart
                grant={offWeek.grant}
                heading={headings.offWeek}
                aside={weekLine(week.start, week.end)}
              />
            </Part>
          ) : null}
          {/* Without the company cards, my leave balances fill this column instead. */}
          {company.ok ? null : myLeave}
        </VStack>
      </div>
      {/* The month at a glance, for managers and HR: whoever may see who is off. */}
      {offWeek.ok ? (
        <Part heading={headings.offMonth} isSelfFramed id="off-this-month">
          <MonthPart
            grant={offWeek.grant}
            monthText={typeof searchQuery.month === "string" ? searchQuery.month : undefined}
            today={todayIso}
            params={searchQuery}
          />
        </Part>
      ) : null}
    </Page>
  );
}
