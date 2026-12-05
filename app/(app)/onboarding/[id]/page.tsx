import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Notice } from "@/components/ui/notice";
import { PersonAvatar } from "@/components/ui/person";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { completeTaskAction, undoTaskAction } from "@/app/(app)/onboarding/actions";
import { NoAccess } from "@/components/no-access";
import { Checklist } from "@/components/onboarding/checklist";
import { CompleteButton } from "@/components/onboarding/complete-button";
import { CHECKLIST_TEXT, NOTICE_TEXT, TAB_TITLES, joinLine, messageText, taskHref } from "@/components/onboarding/text";
import { COMMON_TEXT } from "@/components/people/text";
import { Page } from "@/components/ui/page";
import { readFrom, rootCrumb, trail } from "@/components/ui/crumbs";
import { StatusBadge } from "@/components/ui/status-badge";
import { authorize, employeeTarget, filterCompletable } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getChecklist } from "@/lib/data/onboarding";
import { todayInZone } from "@/lib/domain/dates";
import { templateTaskKey, type OnboardingMessageKey } from "@/lib/domain/onboarding";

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

/** The refusals an Undo can come back with, so `why` from the address is never shown as it is. */
const UNDO_REFUSALS: readonly OnboardingMessageKey[] = [
  "task_not_found",
  "no_access",
  "task_not_done",
  "contact_task",
  "not_your_mark",
  "hire_exited",
  "hire_not_onboarding",
  "checklist_changed",
];

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

/**
 * The notice to show: one of the known values, or nothing. "added" comes from Add employee (006
 * Story 1). After "done" or "all_done", Undo shows when `undoTaskId` is given (006 Story 10 check 16).
 */
function readNotice(
  params: Record<string, string | string[] | undefined>,
  fullName: string,
  undoTaskId: string | null,
): React.ReactNode {
  const value = params.notice;
  if (value === "done" || value === "all_done") {
    return (
      <Notice
        text={NOTICE_TEXT[value](fullName)}
        tone="success"
        undo={
          undoTaskId
            ? { label: NOTICE_TEXT.undo, action: undoTaskAction, fields: { task: undoTaskId } }
            : undefined
        }
      />
    );
  }
  if (value === "added") return <Notice text={NOTICE_TEXT.added(fullName)} tone="success" />;
  if (value === "undone") return <Notice text={NOTICE_TEXT.undone()} tone="neutral" />;
  if (value === "undone_onboarding") return <Notice text={NOTICE_TEXT.undone_onboarding(fullName)} tone="neutral" />;
  if (value === "undo_refused") {
    const why = one(params.why) as OnboardingMessageKey;
    return (
      <Notice text={messageText(UNDO_REFUSALS.includes(why) ? why : "task_not_found", { fullName })} tone="neutral" />
    );
  }
  return <Notice tone="success" />;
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
  // Undo shows only for the task just marked, done by the person looking. The action asks the
  // guard and the rule again, including whether the mark is still the latest change.
  const query = await searchParams;
  const justMarked = tasks.find((task) => task.taskId === one(query.task));
  const undoTaskId =
    justMarked && justMarked.doneBy === viewGate.user.id && templateTaskKey(justMarked) !== "contact_details"
      ? justMarked.taskId
      : null;
  const notice = readNotice(query, person.fullName, undoTaskId);

  let statusLine: string | undefined;
  if (person.status === "exited") statusLine = CHECKLIST_TEXT.exitedLine(person.fullName);
  else if (person.status === "active" && tasks.length > 0) statusLine = CHECKLIST_TEXT.finishedLine(person.fullName);

  // The tasks with a "Mark as done" button. The action asks the guard again.
  const completable =
    person.status === "onboarding"
      ? new Set(filterCompletable(viewGate.user, tasks).map((task) => task.taskId))
      : undefined;

  return (
    <Page
      title={own ? title : person.fullName}
      breadcrumbs={trail(
        rootCrumb(readFrom(query.from), sectionGate.ok ? { label: "Onboarding", href: "/onboarding" } : { label: "Home", href: "/" }),
        { label: person.fullName },
      )}
      notice={notice}
      media={<PersonAvatar name={person.fullName} size="lg" />}
      titleAside={<StatusBadge kind="employee" status={person.status} />}
      help={joinLine(person.joinDate, today)}
    >
      {statusLine ? <Text as="p">{statusLine}</Text> : null}
      <Checklist
        tasks={tasks}
        progress={progress}
        caption={title}
        emptyText={
          person.status === "onboarding" ? CHECKLIST_TEXT.noTasksOnboarding : CHECKLIST_TEXT.noChecklist(person.fullName)
        }
        timeZone={timeZone}
        // The new hire's own contact and policy tasks link to where they are done (006 Story 10).
        taskHref={own ? (task) => taskHref(task) : undefined}
        renderAction={
          completable
            ? (task) => {
                if (task.doneBy !== null || !completable.has(task.taskId)) return null;
                // The contact-details task has no Mark as done: saving the contact form does it
                // (006 Story 10 check 15). The server refuses a mark too.
                if (templateTaskKey(task) === "contact_details") {
                  return (
                    <Link href="/my-profile" hasUnderline>
                      {CHECKLIST_TEXT.addContact}
                    </Link>
                  );
                }
                return <CompleteButton action={completeTaskAction.bind(null, task.taskId)} title={task.title} />;
              }
            : undefined
        }
      />
    </Page>
  );
}
