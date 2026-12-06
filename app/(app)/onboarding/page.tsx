import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { completeTaskAction, reopenTaskAction } from "@/app/(app)/onboarding/actions";
import { one, readNotice } from "@/app/(app)/onboarding/checklist-notice";
import { offersReopen, templateTaskKey } from "@/lib/domain/onboarding";
import { NoAccess } from "@/components/no-access";
import { Checklist } from "@/components/onboarding/checklist";
import { taskOpener, type TaskPlaces } from "@/components/onboarding/task-opener";
import { readTaskPlaces } from "@/app/(app)/onboarding/task-places";
import { CompleteButton } from "@/components/onboarding/complete-button";
import { ReopenButton } from "@/components/onboarding/reopen-button";
import { NewHiresTable } from "@/components/onboarding/new-hires-table";
import { CHECKLIST_TEXT, ONBOARDING_TEXT, TAB_TITLES, taskHref } from "@/components/onboarding/text";
import { NewHiresPager } from "@/components/onboarding/new-hires-pager";
import { Switch } from "@/components/ui/switch";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { Page } from "@/components/ui/page";
import { authorize, employeeTarget, filterCompletable, filterReopenable } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getChecklist, listNewHires } from "@/lib/data/onboarding";
import { todayInZone } from "@/lib/domain/dates";
import { SECTIONS } from "@/lib/domain/sections";
import { PendingRegion } from "@/components/ui/view-change";

// Onboarding: /onboarding (contracts/routes.md, "Onboarding").

const section = SECTIONS.find(({ id }) => id === "onboarding")!;

export const metadata: Metadata = { title: section.label };

/** New hires per page. */
const PAGE_SIZE = 10;

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const gate = await authorize("section.view", { kind: "section", section: "onboarding" });
  if (!gate.ok) return <NoAccess />;

  const user = gate.user;
  const timeZone = getConfig().COMPANY_TIME_ZONE;
  const today = todayInZone(timeZone, new Date());

  // A person who is onboarding sees their own checklist first.
  let own: NonNullable<Awaited<ReturnType<typeof getChecklist>>> | undefined;
  // The tasks of that checklist with a "Mark as done" button. The action asks the guard again.
  let completable = new Set<string>();
  // Their own done marks with a quiet "Reopen" (006 Story 12 check 17).
  let reopenable = new Set<string>();
  // What their own policy and contact tasks need to open in place (Story 12 check 40).
  let places: TaskPlaces | null = null;
  if (user.status === "onboarding") {
    const target = await employeeTarget(user.id);
    if (!target) notFound();
    const viewGate = await authorize("onboarding.view", target);
    if (!viewGate.ok) return <NoAccess />;
    own = (await getChecklist(viewGate.grant, today)) ?? undefined;
    if (!own) notFound();
    places = await readTaskPlaces(own.tasks, user.id);
    if (own.person.status === "onboarding") {
      completable = new Set(filterCompletable(viewGate.user, own.tasks).map((task) => task.taskId));
    }
    const status = own.person.status;
    reopenable = new Set(
      filterReopenable(viewGate.user, own.tasks)
        .filter((task) => offersReopen(task, status, { id: viewGate.user.id, isHr: viewGate.user.role === "hr_admin" }))
        .map((task) => task.taskId),
    );
  }

  // After the new hire marks one of their own tasks they come back here, with the notice and Undo
  // (check 39 QA): Undo only for the task just marked, by them, never the contact task.
  let notice: React.ReactNode = null;
  if (own) {
    const justMarked = own.tasks.find((task) => task.taskId === one(params.task));
    const undoTaskId =
      justMarked && justMarked.doneBy === user.id && templateTaskKey(justMarked) !== "contact_details" ? justMarked.taskId : null;
    const reopened = one(params.notice) === "reopened" && justMarked && justMarked.doneBy === null ? justMarked : null;
    notice = readNotice(params, own.person.fullName, undoTaskId, reopened ? { taskId: reopened.taskId, title: reopened.title } : null, justMarked?.title);
  }

  const listGate = await authorize("onboarding.list", { kind: "none" });
  let newHires: Awaited<ReturnType<typeof listNewHires>> | undefined;
  if (listGate.ok) {
    const rows = await listNewHires(listGate.grant, today);
    // Their own checklist is already on the page.
    newHires = (own ? rows.filter((row) => row.employeeId !== user.id) : rows).toSorted(
      (a, b) => b.progress.overdue - a.progress.overdue,
    );
  }

  // Plain view logic on the rows already read: the switch, then the page (a page past the last goes to the last).
  const show = params.show === "overdue" ? "overdue" : "all";
  const all = newHires ?? [];
  const overdueCount = all.filter((row) => row.progress.overdue > 0).length;
  const filtered = show === "overdue" ? all.filter((row) => row.progress.overdue > 0) : all;
  const requested = Number.parseInt(typeof params.page === "string" ? params.page : "1", 10);
  const lastPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(Number.isFinite(requested) ? requested : 1, 1), lastPage);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Page
      notice={notice}
      // The new hire's own page has one heading, "My checklist" (check 39).
      title={own ? ONBOARDING_TEXT.myChecklistHeading : ONBOARDING_TEXT.title}
      help={
        newHires && newHires.length > 0
          ? `${newHires.length} new ${newHires.length === 1 ? "hire" : "hires"}`
          : undefined
      }
    >
      {own ? (
        <VStack gap={3}>
          <Checklist
            tasks={own.tasks}
            progress={own.progress}
            caption={TAB_TITLES.myChecklist}
            emptyText={CHECKLIST_TEXT.noTasksOnboarding}
            timeZone={timeZone}
            celebrate={one(params.notice) === "all_done"}
            people={{ newHire: own.person.fullName, manager: own.person.managerName, isOwn: true }}
            taskHref={(task) => taskHref(task)}
            renderOpener={(task, variant) =>
              task.doneBy === null
                ? taskOpener(task, places, {
                    variant,
                    label: variant === "primary" ? CHECKLIST_TEXT.goToTask : task.title,
                    canComplete: completable.has(task.taskId),
                  })
                : null
            }
            renderDoneAction={(task) =>
              reopenable.has(task.taskId) ? <ReopenButton action={reopenTaskAction} taskId={task.taskId} title={task.title} /> : null
            }
            renderAction={
              own.person.status === "onboarding"
                ? (task) =>
                    // The contact task is done by the contact form, as on /onboarding/[id]: its
                    // title and the Next card link there (check 39). The server refuses a mark too.
                    task.doneBy === null && completable.has(task.taskId) && templateTaskKey(task) !== "contact_details" ? (
                      <CompleteButton action={completeTaskAction.bind(null, task.taskId)} title={task.title} hireName={own.person.fullName} />
                    ) : null
                : undefined
            }
          />
        </VStack>
      ) : null}
      {newHires ? (
        <VStack gap={3}>
          {own ? <Heading level={2}>{`${ONBOARDING_TEXT.newHiresHeading} · ${newHires.length}`}</Heading> : null}
          {newHires.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Switch
                label={ONBOARDING_TEXT.showLabel}
                param="show"
                defaultValue="all"
                value={show}
                size="sm"
                resets={["page"]}
                choices={[
                  { value: "all", label: ONBOARDING_TEXT.showAll },
                  { value: "overdue", label: ONBOARDING_TEXT.showOverdue, count: overdueCount },
                ]}
              />
            </div>
          ) : null}
          <PendingRegion>
          <NewHiresTable
            rows={visible}
            showManager={user.role === "hr_admin"}
            emptyText={
              newHires.length > 0
                ? ONBOARDING_TEXT.emptyOverdue
                : user.role === "hr_admin"
                  ? ONBOARDING_TEXT.emptyHr
                  : ONBOARDING_TEXT.emptyManager
            }
          />
          </PendingRegion>
          {/* Under the list at the right, as on every list (Story 12 check 31). */}
          {filtered.length > PAGE_SIZE ? <NewHiresPager page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} /> : null}
        </VStack>
      ) : null}
    </Page>
  );
}
