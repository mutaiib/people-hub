import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { one, readNotice } from "@/app/(app)/onboarding/checklist-notice";
import { PersonAvatar } from "@/components/ui/person";
import { Text } from "@astryxdesign/core/Text";
import { completeTaskAction, reopenTaskAction } from "@/app/(app)/onboarding/actions";
import { NoAccess } from "@/components/no-access";
import { Checklist } from "@/components/onboarding/checklist";
import { taskOpener } from "@/components/onboarding/task-opener";
import { readTaskPlaces } from "@/app/(app)/onboarding/task-places";
import { CompleteButton } from "@/components/onboarding/complete-button";
import { ReopenButton } from "@/components/onboarding/reopen-button";
import { CHECKLIST_TEXT, TAB_TITLES, joinLine, taskHref } from "@/components/onboarding/text";
import { COMMON_TEXT } from "@/components/people/text";
import { Page } from "@/components/ui/page";
import { readFrom, rootCrumb, trail } from "@/components/ui/crumbs";
import { StatusBadge } from "@/components/ui/status-badge";
import { authorize, employeeTarget, filterCompletable, filterReopenable } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getChecklist } from "@/lib/data/onboarding";
import { todayInZone } from "@/lib/domain/dates";
import { offersReopen, templateTaskKey } from "@/lib/domain/onboarding";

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
  // Their own policy and contact tasks open in place (Story 12 check 40); no one else's do.
  const places = own ? await readTaskPlaces(tasks, viewGate.user.id) : null;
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
  // After a reopen the notice names the task and offers Undo while it is still open (Story 12 check 17).
  const reopenedTask = one(query.notice) === "reopened" && justMarked && justMarked.doneBy === null ? justMarked : null;
  const notice = readNotice(
    query,
    person.fullName,
    undoTaskId,
    reopenedTask ? { taskId: reopenedTask.taskId, title: reopenedTask.title } : null,
    justMarked?.title,
  );

  let statusLine: string | undefined;
  if (person.status === "exited") statusLine = CHECKLIST_TEXT.exitedLine(person.fullName);
  else if (person.status === "active" && tasks.length > 0) statusLine = CHECKLIST_TEXT.finishedLine(person.fullName);

  // The tasks with a "Mark as done" button. The action asks the guard again.
  const completable =
    person.status === "onboarding"
      ? new Set(filterCompletable(viewGate.user, tasks).map((task) => task.taskId))
      : undefined;

  // The done tasks with a quiet "Reopen" (006 Story 12 check 17): the person who marked it, or HR,
  // while the checklist is in progress. The action asks the guard and the rule again.
  const reopenable = new Set(
    filterReopenable(viewGate.user, tasks)
      .filter((task) => offersReopen(task, person.status, { id: viewGate.user.id, isHr: viewGate.user.role === "hr_admin" }))
      .map((task) => task.taskId),
  );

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
        celebrate={one(query.notice) === "all_done"}
        people={{ newHire: person.fullName, manager: person.managerName, isOwn: own }}
        // The new hire's own contact and policy tasks link to where they are done (006 Story 10).
        taskHref={own ? (task) => taskHref(task) : undefined}
        renderOpener={(task, variant) =>
          own && task.doneBy === null
            ? taskOpener(task, places, {
                variant,
                label: variant === "primary" ? CHECKLIST_TEXT.goToTask : task.title,
                canComplete: completable?.has(task.taskId) ?? false,
              })
            : null
        }
        renderDoneAction={(task) =>
          reopenable.has(task.taskId) ? <ReopenButton action={reopenTaskAction} taskId={task.taskId} title={task.title} /> : null
        }
        renderAction={
          completable
            ? (task) => {
                if (task.doneBy !== null || !completable.has(task.taskId)) return null;
                // The contact-details task has no Mark as done: saving the contact form does it
                // (006 Story 10 check 15). The server refuses a mark too. Its title and the Next
                // card link to the form (check 39), so its tick is the quiet circle.
                if (templateTaskKey(task) === "contact_details") return null;
                return <CompleteButton action={completeTaskAction.bind(null, task.taskId)} title={task.title} hireName={person.fullName} />;
              }
            : undefined
        }
      />
    </Page>
  );
}
