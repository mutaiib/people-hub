import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { completeTaskAction } from "@/app/(app)/onboarding/actions";
import { NoAccess } from "@/components/no-access";
import { Checklist } from "@/components/onboarding/checklist";
import { CompleteButton } from "@/components/onboarding/complete-button";
import { CHECKLIST_TEXT, NOTICE_TEXT, TAB_TITLES, joinLine, taskHref } from "@/components/onboarding/text";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize, employeeTarget, filterCompletable } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getChecklist } from "@/lib/data/onboarding";
import { todayInZone } from "@/lib/domain/dates";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// One person's checklist: /onboarding/[id] (contracts/routes.md, "One person's checklist"). The
// target comes from employeeTarget(), and the data function gets only the grant, never the id.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const viewGate = await authorize("onboarding.view", target);
  // Refused: no title, so the tab shows "PeopleHub".
  if (!viewGate.ok) return {};
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const checklist = await getChecklist(viewGate.grant, today);
  if (!checklist) return { title: COMMON_TEXT.pageNotFound };
  const own = target.employeeId === viewGate.user.id;
  return { title: own ? TAB_TITLES.myChecklist : TAB_TITLES.checklist(checklist.person.fullName) };
}

/** The notice to show: one of the known values, or nothing. "added" comes from Add employee (006 Story 1). */
function readNotice(value: string | string[] | undefined, fullName: string): string | undefined {
  return value === "done" || value === "all_done" || value === "added" ? NOTICE_TEXT[value](fullName) : undefined;
}

export default async function ChecklistPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const viewGate = await authorize("onboarding.view", target);
  if (!viewGate.ok) return <NoAccess />;
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const today = todayInZone(timeZone, new Date());
  const checklist = await getChecklist(viewGate.grant, today);
  if (!checklist) notFound();

  const { person, tasks, progress } = checklist;
  const own = target.employeeId === viewGate.user.id;
  const title = own ? TAB_TITLES.myChecklist : TAB_TITLES.checklist(person.fullName);
  const sectionGate = await authorize("section.view", { kind: "section", section: "onboarding" });
  const notice = readNotice((await searchParams).notice, person.fullName);

  let statusLine: string | undefined;
  if (person.status === "exited") statusLine = CHECKLIST_TEXT.exitedLine(person.fullName);
  else if (person.status === "active" && tasks.length > 0) statusLine = CHECKLIST_TEXT.finishedLine(person.fullName);

  // The tasks with a "Mark as done" button. The action asks the guard again.
  const completable =
    person.status === "onboarding"
      ? new Set(filterCompletable(viewGate.user, tasks).map((task) => task.taskId))
      : undefined;

  return (
    <VStack gap={4} padding={6}>
      {/* Always on the page, so a screen reader hears a notice that arrives without a new page. */}
      <VisuallyHidden as="div" role="status">
        {notice}
      </VisuallyHidden>
      <VStack gap={3}>
        <Link href={sectionGate.ok ? "/onboarding" : "/"} isStandalone hasUnderline>
          {sectionGate.ok ? CHECKLIST_TEXT.backToOnboarding : CHECKLIST_TEXT.backToHome}
        </Link>
        <Heading level={1}>{title}</Heading>
        {notice ? <Banner status="success" title={notice} /> : null}
        <Text as="p">{joinLine(person.joinDate, today)}</Text>
        {statusLine ? <Text as="p">{statusLine}</Text> : null}
      </VStack>
      <Checklist
        tasks={tasks}
        progress={progress}
        caption={title}
        emptyText={
          person.status === "onboarding" ? CHECKLIST_TEXT.noTasksOnboarding : CHECKLIST_TEXT.noChecklist(person.fullName)
        }
        timeZone={timeZone}
        // The new hire's own contact and policy tasks link to where they are done (006 Story 10).
        taskHref={own ? (task) => taskHref(task.title, target.employeeId) : undefined}
        renderAction={
          completable
            ? (task) =>
                task.doneBy === null && completable.has(task.taskId) ? (
                  <CompleteButton action={completeTaskAction.bind(null, task.taskId)} title={task.title} />
                ) : null
            : undefined
        }
      />
    </VStack>
  );
}
