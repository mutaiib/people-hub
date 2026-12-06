import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { formatDateLine, greeting } from "@/components/ui/format";
import { ApprovalsPart } from "@/app/(app)/_home/approvals-part";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { MyLeavePart } from "@/app/(app)/_home/my-leave-part";
import { WelcomePart } from "@/app/(app)/_home/welcome-part";
import { loadMyChecklistProgress } from "@/app/(app)/_home/reads";
import { MyTasksPart } from "@/app/(app)/_home/my-tasks-part";
import { OnboardingPart } from "@/app/(app)/_home/onboarding-part";
import { taskHref } from "@/components/onboarding/text";
import { taskOpener } from "@/components/onboarding/task-opener";
import { readTaskPlaces } from "@/app/(app)/onboarding/task-places";
import { Part } from "@/components/home/part";
import { HOME_TEXT, MY_TASKS_TEXT } from "@/components/home/text";
import { MyRequestsPart } from "@/app/(app)/_home/my-requests-part";
import { HolidaysPart } from "@/app/(app)/_home/holidays-part";
import { WhosOffPart } from "@/app/(app)/_home/whos-off-part";
import { DIRECTORY_TEXT, titleWithDepartment } from "@/components/people/text";
import { MY_LEAVE_NOTICES, MY_LEAVE_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { listMyTasks } from "@/lib/data/onboarding";
import { getProfile } from "@/lib/data/people";
import { HandNote } from "@/components/home/hand-note";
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
  const [approvals, tasks, target, offWeek, company, addGate] =
    await Promise.all([
      authorize("leave.list_pending", { kind: "none" }),
      authorize("onboarding.list_my_tasks", { kind: "none" }),
      employeeTarget(user.id),
      authorize("leave.list_off_week", { kind: "none" }),
      authorize("home.view_company", { kind: "none" }),
            authorize("employee.create", { kind: "none" }),
    ]);
  const [leave, applyGate, onboarding, selfView] = await Promise.all([
    target ? authorize("leave.view", target) : null,
    target ? authorize("leave.apply", target) : null,
    company.ok ? authorize("onboarding.list", { kind: "none" }) : null,
    target ? authorize("employee.view", target) : null,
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
  // The new hire's own policy and contact tasks open in a dialog here (Story 12 check 40).
  const places = myTasks?.some((task) => task.own) ? await readTaskPlaces(myTasks.filter((task) => task.own), user.id) : null;
  // "Go to task": the task's dialog, else where it is done, else its checklist.
  const openFirst = (task: NonNullable<typeof firstTask>) =>
    (task.own && taskOpener(task, places, { variant: "primary", label: MY_TASKS_TEXT.openTask, canComplete: true })) || (
      <Button label={MY_TASKS_TEXT.openTask} href={(task.own && taskHref(task)) || `/onboarding/${task.employeeId}`} variant="primary" />
    );
  // A new hire's Welcome names the next task with its button, so My tasks leaves that task out (check 38).
  // It is the new hire's own task with that title, wherever My tasks sorts it (Story 12 check 41).
  const welcomeTask = progress?.nextTitle ? myTasks?.find((task) => task.own && task.title === progress.nextTitle) : undefined;
  const listedTasks = welcomeTask ? (myTasks ?? []).filter((task) => task.taskId !== welcomeTask.taskId) : (myTasks ?? []);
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
  } else if (!approvals.ok && firstTask && !welcomeTask) {
    action = openFirst(firstTask);
  } else if (applyGate?.ok) {
    action = (
      <Button
        label={MY_LEAVE_TEXT.applyButton}
        href="/my-leave/apply"
        // A new hire's main step is the Welcome card's next task, so Apply steps back (phone review, 5 Dec).
        variant={approvals.ok || welcomeTask ? "secondary" : "primary"}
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
  // The handwritten note beside the greeting: the person's job title and team (owner, 5 Dec).
  const self = selfView?.ok ? await getProfile(selfView.grant) : null;
  const note = self ? titleWithDepartment(self.jobTitle, self.departmentName) : null;

  const { headings } = HOME_TEXT;

  // Managers and HR have Who's off beside it, so My leave is one card in the right column. Everyone
  // else gets two cards, the days left on the left and the month on the right, so no column is empty.
  const leaveCard = (part: "both" | "days" | "calendar", order: string) =>
    leave?.ok ? (
      <Part heading={part === "days" ? headings.daysLeft : part === "calendar" ? headings.leaveMonth : headings.myLeave} isSelfFramed className={`${order} lg:order-none`}>
        <MyLeavePart grant={leave.grant} today={today} params={searchQuery} part={part} isRoomy />
      </Part>
    ) : null;

  return (
    <Page
      title={`${greeting(new Date(), getConfig().COMPANY_TIME_ZONE)}, ${user.fullName.split(" ")[0]}`}
      eyebrow={formatDateLine(today)}
      titleAside={note ? <HandNote text={note} /> : undefined}
      notice={notice}
      action={action}
    >
      {/*
        Two columns from desktop width. On a phone the columns dissolve (\`contents\`) and each card's
        order puts what needs me first: approvals and tasks, then My leave, then Who's off, then the
        rest (Story 11 check 32). Empty cards stay off Home.
      */}
      <div className="flex flex-col gap-4 md:gap-6 lg:grid lg:grid-cols-[2fr_1fr] lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          {approvals.ok ? (
            <Part heading={headings.approvals} isSelfFramed mayHide className="order-1 lg:order-none">
              <ApprovalsPart grant={approvals.grant} />
            </Part>
          ) : null}
          {progress ? (
            <Part heading={headings.welcome} isSelfFramed className="order-2 lg:order-none">
              <WelcomePart progress={progress} nextAction={welcomeTask ? openFirst(welcomeTask) : undefined} />
            </Part>
          ) : null}
          {/* Who's off comes before My tasks (owner, 5 Dec); My leave sits on the right for those who see both. */}
          {offWeek.ok ? (
            <Part heading={headings.whosOff} isSelfFramed mayHide id="whos-off" className="order-3 lg:order-none">
              <WhosOffPart grant={offWeek.grant} today={today} />
            </Part>
          ) : null}
          {tasks.ok ? (
            <Part heading={headings.myTasks} isSelfFramed className="order-3 lg:order-none">
              <MyTasksPart tasks={listedTasks} places={places} selected={typeof searchQuery.tasks === "string" ? searchQuery.tasks : undefined} />
            </Part>
          ) : null}
          {offWeek.ok ? null : leaveCard("days", "order-4")}
          {offWeek.ok || !leave?.ok ? null : (
            <Part heading={headings.yourRequests} isSelfFramed className="order-5 lg:order-none">
              <MyRequestsPart grant={leave.grant} today={today} canApply={applyGate?.ok === true} />
            </Part>
          )}
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          {onboarding?.ok ? (
            <Part heading={headings.onboarding} isSelfFramed className="order-7 lg:order-none">
              <OnboardingPart grant={onboarding.grant} today={today} />
            </Part>
          ) : null}
          {/* On a phone the month card is dropped; the Days left card carries the "See calendar" link (Story 12 check 11). */}
          {offWeek.ok ? leaveCard("both", "order-4") : leaveCard("calendar", "order-6 max-md:hidden")}
          {offWeek.ok || !applyGate?.ok ? null : (
            <Part heading={headings.holidays} isSelfFramed className="order-7 lg:order-none">
              <HolidaysPart grant={applyGate.grant} today={today} />
            </Part>
          )}
        </div>
      </div>
    </Page>
  );
}
