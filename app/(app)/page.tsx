import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { formatDateLine, greeting } from "@/components/ui/format";
import { ApprovalsPart } from "@/app/(app)/_home/approvals-part";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { FiguresPart } from "@/app/(app)/_home/figures-part";
import { PartBoundary } from "@/components/home/part-boundary";
import { ChangesPart } from "@/app/(app)/_home/changes-part";
import { MyLeavePart } from "@/app/(app)/_home/my-leave-part";
import { WelcomePart } from "@/app/(app)/_home/welcome-part";
import { loadMyChecklistProgress } from "@/app/(app)/_home/reads";
import { MyTasksPart } from "@/app/(app)/_home/my-tasks-part";
import { OnboardingPart } from "@/app/(app)/_home/onboarding-part";
import { taskHref } from "@/components/onboarding/text";
import { Part } from "@/components/home/part";
import { HOME_TEXT, MY_TASKS_TEXT } from "@/components/home/text";
import { WhosOffPart } from "@/app/(app)/_home/whos-off-part";
import { DIRECTORY_TEXT, firstName } from "@/components/people/text";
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
  // Today in the company's time zone, worked out once and handed to every part.
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());

  // A new hire's welcome (their own checklist progress, check 10), my tasks and the notice are
  // independent reads, so they run together.
  const isNewHire = user.status === "onboarding";
  const [progress, myTasks, approval] = await Promise.all([
    isNewHire && target
      ? authorize("onboarding.view", target).then((own) => (own.ok ? loadMyChecklistProgress(own.grant, today) : null))
      : null,
    tasks.ok ? listMyTasks(tasks.grant, today) : null,
    approvalNotice(searchQuery, "home"),
  ]);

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
  const notice = approval ?? <Notice text={leaveNotice} tone="success" />;
  const { headings } = HOME_TEXT;

  const myLeave = leave?.ok ? (
    <Part heading={headings.myLeave} isSelfFramed className="order-4 lg:order-none">
      <MyLeavePart grant={leave.grant} today={today} />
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
              today={today}
              grants={{
                approvals: approvals.ok ? approvals.grant : null,
                onboarding: onboarding?.ok ? onboarding.grant : null,
                offWeek: offWeek.ok ? offWeek.grant : null,
              }}
            />
        </PartBoundary>
      ) : null}
      {/*
        Two columns from desktop width. On a phone the columns dissolve (\`contents\`) and each card's
        order puts what needs me first: approvals and tasks, then My leave, then Who's off, then the
        rest (Story 11 check 32). Empty cards stay off Home.
      */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[2fr_1fr] lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          {approvals.ok ? (
            <Part heading={headings.approvals} isSelfFramed mayHide className="order-1 lg:order-none">
              <ApprovalsPart grant={approvals.grant} />
            </Part>
          ) : null}
          {progress ? (
            <Part heading={headings.welcome} isSelfFramed className="order-2 lg:order-none">
              <WelcomePart firstName={firstName(user.fullName)} progress={progress} />
            </Part>
          ) : null}
          {tasks.ok ? (
            <Part heading={headings.myTasks} isSelfFramed className="order-3 lg:order-none">
              <MyTasksPart tasks={myTasks ?? []} selected={typeof searchQuery.tasks === "string" ? searchQuery.tasks : undefined} />
            </Part>
          ) : null}
          {/* Who's off needs the wide column for its month; My leave then sits on the right. */}
          {offWeek.ok ? (
            <Part heading={headings.whosOff} isSelfFramed mayHide id="whos-off" className="order-5 lg:order-none">
              <WhosOffPart grant={offWeek.grant} today={today} params={searchQuery} />
            </Part>
          ) : null}
          {offWeek.ok ? null : myLeave}
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          {onboarding?.ok ? (
            <Part heading={headings.onboarding} isSelfFramed className="order-7 lg:order-none">
              <OnboardingPart grant={onboarding.grant} today={today} />
            </Part>
          ) : null}
          {offWeek.ok ? myLeave : null}
          {changes.ok ? (
            <Part heading={headings.changes} isSelfFramed mayHide className="order-6 lg:order-none">
              <ChangesPart grant={changes.grant} />
            </Part>
          ) : null}
        </div>
      </div>
    </Page>
  );
}
