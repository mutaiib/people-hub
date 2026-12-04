import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { ApprovalsPart } from "@/app/(app)/_home/approvals-part";
import { BalancesPart } from "@/app/(app)/_home/balances-part";
import { HeadcountPart } from "@/app/(app)/_home/headcount-part";
import { MyTasksPart } from "@/app/(app)/_home/my-tasks-part";
import { OffWeekPart } from "@/app/(app)/_home/off-week-part";
import { OnboardingPart } from "@/app/(app)/_home/onboarding-part";
import { RequestsPart } from "@/app/(app)/_home/requests-part";
import { Part } from "@/components/home/part";
import { HOME_TEXT, OFF_WEEK_TEXT } from "@/components/home/text";
import { APPROVALS_NOTICES } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { authorize, employeeTarget } from "@/lib/auth/guard";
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

  const notice = (await searchParams).notice === "approved" ? APPROVALS_NOTICES.approved : undefined;
  const { headings } = HOME_TEXT;

  return (
    <VStack gap={6} padding={6}>
      {/* Always on the page, so a screen reader hears a notice that arrives without a new page. */}
      <VisuallyHidden as="div" role="status">
        {notice}
      </VisuallyHidden>
      <VStack gap={3}>
        {notice ? <Banner status="success" title={notice} /> : null}
        <Heading level={1}>{section.label}</Heading>
      </VStack>
      {approvals.ok ? (
        <Part heading={headings.approvals}>
          <ApprovalsPart grant={approvals.grant} />
        </Part>
      ) : null}
      {tasks.ok ? (
        <Part heading={headings.myTasks}>
          <MyTasksPart grant={tasks.grant} />
        </Part>
      ) : null}
      {leave?.ok ? (
        <>
          <Part heading={headings.balances}>
            <BalancesPart grant={leave.grant} />
          </Part>
          <Part heading={headings.requests}>
            <RequestsPart grant={leave.grant} />
          </Part>
        </>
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
      {onboarding?.ok ? (
        <Part heading={headings.onboarding}>
          <OnboardingPart grant={onboarding.grant} />
        </Part>
      ) : null}
    </VStack>
  );
}
