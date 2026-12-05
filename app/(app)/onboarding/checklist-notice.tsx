// The notice a checklist shows after a task is marked done or undone (006 Story 10 check 16).
// Shared by a hire's checklist page and the new hire's own checklist on /onboarding (check 39 QA).

import { Notice } from "@/components/ui/notice";
import { undoReopenAction, undoTaskAction } from "@/app/(app)/onboarding/actions";
import { NOTICE_TEXT, messageText } from "@/components/onboarding/text";
import type { OnboardingMessageKey } from "@/lib/domain/onboarding";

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
  "reopen_changed",
  "task_already_done",
];

/** The refusals a Reopen can come back with (006 Story 12 check 17). */
const REOPEN_REFUSALS: readonly OnboardingMessageKey[] = [
  "task_not_found",
  "no_access",
  "task_open",
  "contact_task",
  "reopen_not_allowed",
  "hire_exited",
  "checklist_finished",
];

export function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

/**
 * The notice to show: one of the known values, or nothing. "added" comes from Add employee (006
 * Story 1). After "done" or "all_done", Undo shows when `undoTaskId` is given (006 Story 10 check 16).
 */
export function readNotice(
  params: Record<string, string | string[] | undefined>,
  fullName: string,
  undoTaskId: string | null,
  /** After "reopened": the task, still open, so the notice names it and offers Undo (Story 12 check 17). */
  reopened: { taskId: string; title: string } | null = null,
  /** The task just marked done, to name it in the notice. */
  taskTitle?: string,
): React.ReactNode {
  const value = params.notice;
  if (value === "reopened" && reopened) {
    return (
      <Notice
        text={NOTICE_TEXT.reopened(reopened.title)}
        tone="success"
        undo={{ label: NOTICE_TEXT.undo, action: undoReopenAction, fields: { task: reopened.taskId } }}
      />
    );
  }
  if (value === "reopen_undone") return <Notice text={NOTICE_TEXT.reopen_undone()} tone="neutral" />;
  if (value === "reopen_refused") {
    const why = one(params.why) as OnboardingMessageKey;
    return <Notice text={messageText(REOPEN_REFUSALS.includes(why) ? why : "task_not_found", { fullName })} tone="neutral" />;
  }
  if (value === "done" || value === "all_done") {
    return (
      <Notice
        text={value === "done" ? NOTICE_TEXT.done(fullName, taskTitle) : NOTICE_TEXT.all_done(fullName)}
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
  return null;
}

