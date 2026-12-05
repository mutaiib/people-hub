"use client";

import { createContext, useActionState, useContext, useEffect } from "react";
import { useFormStatus } from "react-dom";
import type { CompleteState } from "@/app/(app)/onboarding/actions";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { CHECKLIST_TEXT, messageText } from "@/components/onboarding/text";

type Look = "tick" | "primary";

/** How a CompleteButton draws itself: a round tick in a step row, a primary button in the Next card. */
const LookContext = createContext<Look>("tick");

/** Draws the CompleteButtons inside it as the primary "Mark as done" button (the Next card). */
export function PrimaryLook({ children }: { children: React.ReactNode }) {
  return <LookContext.Provider value="primary">{children}</LookContext.Provider>;
}

type Props = {
  action: (previous: CompleteState, formData: FormData) => Promise<CompleteState>;
  /** The task's title, for the screen reader label. */
  title: string;
};

/**
 * "Mark as done" for one task. It posts at once. As a tick it fills navy and draws its check while
 * the action posts; as a button it keeps its label and width. A refusal shows as a toast, so
 * nothing in the row moves.
 */
export function CompleteButton({ action, title }: Props) {
  const look = useContext(LookContext);
  const [state, formAction] = useActionState(action, {});
  const showToast = useToast();

  useEffect(() => {
    if (!state.formError) return;
    return showToast({ body: messageText(state.formError, state.details), uniqueID: `complete-${title}-${state.formError}` });
    // One toast for each answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction}>
      {look === "primary" ? <PrimarySubmit title={title} /> : <TickSubmit title={title} />}
    </form>
  );
}

function PrimarySubmit({ title }: { title: string }) {
  const { pending } = useFormStatus();
  return (
    <Button label={CHECKLIST_TEXT.markDoneLabel(title)} type="submit" variant="primary" isLoading={pending}>
      {CHECKLIST_TEXT.markDone}
    </Button>
  );
}

/** The round 28 px tick. While it posts it shows as done and ignores a second press. */
function TickSubmit({ title }: { title: string }) {
  const { pending } = useFormStatus();
  return (
    <span className="ph-tick" data-pending={pending ? "" : undefined} aria-busy={pending || undefined}>
      <Button
        label={CHECKLIST_TEXT.markDoneLabel(title)}
        type="submit"
        variant="ghost"
        size="sm"
        isIconOnly
        icon={<TickMark />}
        onClick={(event) => {
          if (pending) event.preventDefault();
        }}
      />
    </span>
  );
}

/** The circle and its check. The CSS draws the check (stroke-dashoffset) when the tick is pressed or done. */
export function TickMark() {
  return (
    <svg className="ph-tick-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <circle className="ph-tick-circle" cx="14" cy="14" r="12.5" />
      <path className="ph-tick-check" d="M8.5 14.5 L12.3 18.2 L19.5 10.5" pathLength={1} />
    </svg>
  );
}
