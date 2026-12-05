import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDateLine } from "@/components/ui/format";
import { companyToday } from "@/components/ui/today";
import { ApprovalsPart } from "@/app/(app)/_home/approvals-part";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { ChangesPart } from "@/app/(app)/_home/changes-part";
import { BalancesPart } from "@/app/(app)/_home/balances-part";
import { HeadcountPart } from "@/app/(app)/_home/headcount-part";
import { MyTasksPart } from "@/app/(app)/_home/my-tasks-part";
import { OffWeekPart } from "@/app/(app)/_home/off-week-part";
import { OnboardingPart } from "@/app/(app)/_home/onboarding-part";
import { RequestsPart } from "@/app/(app)/_home/requests-part";
import { Part } from "@/components/home/part";
import { HOME_TEXT, MY_TASKS_TEXT, OFF_WEEK_TEXT } from "@/components/home/text";
import { DIRECTORY_TEXT } from "@/components/people/text";
import { MY_LEAVE_TEXT } from "@/components/leave/text";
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
  const gate = await authorize("section.view", { kind: "section", section: "home" });
  if (!gate.ok) return <NoAccess />;
  const user = gate.user;

  const approvals = await authorize("leave.list_pending", { kind: "none" });
  const tasks = await authorize("onboarding.list_my_tasks", { kind: "none" });
  const target = await employeeTarget(user.id);
  const leave = target ? await authorize("leave.view", target) : null;
  const offWeek = await authorize("leave.list_off_week", { kind: "none" });
  const company = await authorize("home.view_company", { kind: "none" });
  const onboarding = company.ok ? await authorize("onboarding.list", { kind: "none" }) : null;
  const changes = await authorize("home.view_changes", { kind: "none" });

  const myTasks = tasks.ok
    ? await listMyTasks(tasks.grant, todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()))
    : null;
  const applyGate = target ? await authorize("leave.apply", target) : null;

  // The one main action. HR adds an employee; an approver approves on each row; a new hire opens
  // the first task; everyone else applies for leave. Each button only shows: its page asks the guard.
  const addGate = await authorize("employee.create", { kind: "none" });
  const firstTask = myTasks?.[0];
  let action: React.ReactNode = null;
  if (addGate.ok) {
    action = <Button label={DIRECTORY_TEXT.addButton} href="/people/new" variant="primary" />;
  } else if (!approvals.ok && firstTask) {
    action = <Button label={MY_TASKS_TEXT.firstTask} href={`/onboarding/${firstTask.employeeId}`} variant="primary" />;
  } else if (!approvals.ok && applyGate?.ok) {
    action = <Button label={MY_LEAVE_TEXT.applyButton} href="/my-leave/apply" variant="primary" />;
  }

  // Approved (with its dates and Undo), or an undo's answer (006 Story 10 check 1).
  const notice = (await approvalNotice(await searchParams, "home")) ?? <Notice tone="success" />;
  const { headings } = HOME_TEXT;

  const today = companyToday();

  return (
    <Page title={section.label} eyebrow={formatDateLine(today)} notice={notice} action={action}>
      <Grid columns={{ minWidth: 420, max: 2 }} gap={4} align="start">
        <VStack gap={4}>
          {approvals.ok ? (
            <Part heading={headings.approvals} seeAll={{ label: "See all", href: "/approvals" }}>
              <ApprovalsPart grant={approvals.grant} emphasis={action ? "secondary" : "primary"} />
            </Part>
          ) : null}
          {/* Near the top, under the page's main action: the button above, or an approver's rows. */}
          {changes.ok ? (
            <Part heading={headings.changes}>
              <ChangesPart grant={changes.grant} />
            </Part>
          ) : null}
          {tasks.ok ? (
            <Part heading={headings.myTasks} seeAll={{ label: "Onboarding", href: "/onboarding" }}>
              <MyTasksPart tasks={myTasks ?? []} />
            </Part>
          ) : null}
          {leave?.ok ? (
            <Part heading={headings.requests} seeAll={{ label: "See all", href: "/my-leave" }}>
              <RequestsPart grant={leave.grant} />
            </Part>
          ) : null}
        </VStack>
        <VStack gap={4}>
          {onboarding?.ok ? (
            <Part heading={headings.onboarding} seeAll={{ label: "See all", href: "/onboarding" }}>
              <OnboardingPart grant={onboarding.grant} />
            </Part>
          ) : null}
          {offWeek.ok ? (
            <Part heading={headings.offWeek}>
              <OffWeekPart
                grant={offWeek.grant}
                emptyText={user.role === "hr_admin" ? OFF_WEEK_TEXT.emptyHr : OFF_WEEK_TEXT.emptyManager}
              />
            </Part>
          ) : null}
          {company.ok ? (
            <Part heading={headings.headcount}>
              <HeadcountPart grant={company.grant} />
            </Part>
          ) : null}
          {leave?.ok ? (
            <Part heading={headings.balances} seeAll={{ label: "Open", href: "/my-leave" }}>
              <BalancesPart grant={leave.grant} />
            </Part>
          ) : null}
        </VStack>
      </Grid>
    </Page>
  );
}
