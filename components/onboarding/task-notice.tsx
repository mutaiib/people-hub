"use client";

import { useEffect, useRef, useTransition } from "react";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { undoReopenAction, undoTaskAction, type CompleteState } from "@/app/(app)/onboarding/actions";
import { NOTICE_TEXT, messageText } from "@/components/onboarding/text";
import { dropOneTime } from "@/components/ui/notice";

// A task action's answer, shown where the person is (006 Story 12 check 41, T205): the app's usual
// toast, with Undo after a mark or a reopen. The page refreshes in place, so its address and scroll
// stay. A toast with Undo stays until closed; others close after about 6 seconds, as Notice does.

/** What the words need: the task's title and the new hire's name, from the page that drew the task. */
export type TaskNoticeFacts = { title?: string; hireName?: string };

type Show = (answer: CompleteState | undefined) => void;


function textOf(answer: CompleteState, facts: TaskNoticeFacts): string | null {
  if (answer.formError) return messageText(answer.formError, answer.details);
  const name = facts.hireName ?? "";
  switch (answer.notice) {
    case "done":
      return NOTICE_TEXT.done(name, facts.title);
    case "all_done":
      return NOTICE_TEXT.all_done(name);
    case "undone":
      return NOTICE_TEXT.undone();
    case "undone_onboarding":
      return NOTICE_TEXT.undone_onboarding(name);
    case "reopened":
      return facts.title ? NOTICE_TEXT.reopened(facts.title) : NOTICE_TEXT.undone();
    case "reopen_undone":
      return NOTICE_TEXT.reopen_undone();
    default:
      return null;
  }
}

/** Shows a task action's answer as a toast, with Undo when the change can be put back. */
export function useTaskNotice(facts: TaskNoticeFacts): Show {
  const showToast = useToast();
  // Each toast's own number (so the same words can show twice) and how to close it, for its Undo.
  const count = useRef(0);
  const closers = useRef(new Map<number, () => void>());
  const show: Show = (answer) => {
    if (!answer) return;
    const text = textOf(answer, facts);
    if (!text) return;
    const undo =
      answer.taskId && (answer.notice === "done" || answer.notice === "all_done")
        ? undoTaskAction
        : answer.taskId && answer.notice === "reopened"
          ? undoReopenAction
          : null;
    count.current += 1;
    const id = count.current;
    const closed = showToast({
      body: text,
      uniqueID: `task-${answer.notice ?? answer.formError}-${id}`,
      isAutoHide: !undo,
      autoHideDuration: 6000,
      endContent:
        undo && answer.taskId ? (
          <UndoButton
            run={async () => {
              const formData = new FormData();
              formData.append("task", answer.taskId as string);
              const next = await undo(formData);
              closers.current.get(id)?.();
              closers.current.delete(id);
              show(next);
            }}
          />
        ) : undefined,
    });
    if (typeof closed === "function") closers.current.set(id, closed);
  };
  return show;
}

function UndoButton({ run }: { run: () => Promise<void> }) {
  const [isPending, startTransition] = useTransition();
  return <Button type="button" label={NOTICE_TEXT.undo} variant="ghost" size="sm" isLoading={isPending} onClick={() => startTransition(run)} />;
}

/**
 * A task notice that came with the page address: the new hire's own last task lands on their
 * finished checklist (`?notice=all_done&task=`). It shows once, with Undo, and the address drops it.
 */
export function TaskLandingNotice({ notice, taskId, title, hireName }: { notice: "done" | "all_done" | "reopened"; taskId: string } & TaskNoticeFacts) {
  const show = useTaskNotice({ title, hireName });
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    show({ notice, taskId });
    dropOneTime();
    // Once for each landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
