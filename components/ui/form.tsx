"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { AppIcon } from "@/components/ui/app-icon";
import { useActionDialogClose } from "@/components/ui/action-dialog";
import { UI_TEXT } from "@/components/ui/text";

type ButtonVariant = "primary" | "secondary" | "destructive";

/**
 * A submit button that shows its own pending state while the form's action runs. The label stays
 * the same while it sends, so the button keeps its width and nothing beside it moves.
 */
export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  size,
  accessibleName,
}: {
  label: string;
  /** Said to a screen reader while the action runs ("Saving…"). It is not drawn, so the width holds. */
  pendingLabel?: string;
  variant?: ButtonVariant;
  /** `decision` is the Approve and Reject size: 44 px tall on a phone. */
  size?: "sm" | "md" | "decision";
  /** A longer name for a screen reader, such as "Approve Sara's request". */
  accessibleName?: string;
}) {
  const { pending } = useFormStatus();
  const button = (
    <Button
      label={label}
      aria-label={pending ? (pendingLabel ?? label) : accessibleName}
      type="submit"
      variant={variant}
      size={size === "decision" ? "md" : size}
      isLoading={pending}
    />
  );
  return size === "decision" ? <DecisionTarget>{button}</DecisionTarget> : button;
}

/** Wraps an Approve or Reject button so it is 44 px tall at phone width (the `decision` size). */
export function DecisionTarget({ children }: { children: React.ReactNode }) {
  return <span className="ph-decision inline-flex">{children}</span>;
}

/** A problem in words, with the field it belongs to when there is one (`label` names it in the summary). */
export type Problem = string | { message: string; fieldId: string; label?: string };

/** The Cancel button and where it goes. Left out in a dialog (it has its own close button) and on a page that already has its own way back, such as My profile. */
type CancelProps = { cancelLabel: string; cancelHref: string; closesDialog?: undefined } | { cancelLabel: string; cancelHref?: undefined; /** Inside a dialog: Cancel closes it. */ closesDialog: true } | { cancelLabel?: undefined; cancelHref?: undefined; closesDialog?: undefined };

type ActionsProps = CancelProps & {
  submitLabel: string;
  /** Said to a screen reader while it sends. */
  pendingLabel?: string;
  /** `destructive` for a step that can't be undone, such as an exit. */
  variant?: Exclude<ButtonVariant, "secondary">;
  /** Turns the main button off. Give a `reason` so the person knows why. */
  isDisabled?: boolean;
  /** Why the main button is off, in words. Shown beside the buttons; the space is always kept. */
  reason?: string;
  /** The problems after Send. They show under the buttons, in the space kept there, so nothing moves. */
  problems?: Problem[];
  /** Changes each time the form is checked or the action answers, so focus moves to the first field with a problem again. */
  answer?: unknown;
};

/** Splits the problems into the fields to link to and the messages that belong to no field. */
export function summarize(problems: Problem[]): { fields: { fieldId: string; label: string }[]; others: string[] } {
  const fields: { fieldId: string; label: string }[] = [];
  const others: string[] = [];
  for (const problem of problems) {
    if (typeof problem === "string") others.push(problem);
    else if (!fields.some((field) => field.fieldId === problem.fieldId)) fields.push({ fieldId: problem.fieldId, label: problem.label ?? problem.message });
  }
  return { fields, others };
}

const focusable = '[aria-invalid="true"], input:not([type="hidden"]), textarea, button, [role="combobox"]';

/**
 * The control a person types in for a field. A picker posts from a hidden input, so the control is
 * the element beside it (the Selector's trigger before it, the date input after it).
 */
function fieldControl(form: ParentNode, fieldId: string): HTMLElement | null {
  const named = document.getElementById(fieldId) ?? form.querySelector<HTMLElement>(`[name="${CSS.escape(fieldId)}"]`);
  if (!named || !(named instanceof HTMLInputElement && named.type === "hidden")) return named;
  for (const sibling of [named.previousElementSibling, named.nextElementSibling]) {
    if (!sibling) continue;
    if (sibling.matches(focusable)) return sibling as HTMLElement;
    const inner = sibling.querySelector<HTMLElement>(focusable);
    if (inner) return inner;
  }
  return null;
}

/**
 * The button row at the end of every form, in one order: the main button first, then Cancel as a
 * secondary button. On a phone they sit at the left, 44 px tall. The main button keeps its width while
 * it sends. Under the buttons is a line whose space is always kept: why the main button is off, and
 * after Send the problems ("2 fields need attention: Manager, Role"), each field a link to it. Focus
 * moves to the first field with a problem, and a screen reader hears the line. It must sit inside the
 * `<form>`.
 */
export function FormActions({
  submitLabel,
  pendingLabel,
  cancelLabel,
  cancelHref,
  closesDialog,
  variant = "primary",
  isDisabled = false,
  reason,
  problems = [],
  answer,
}: ActionsProps) {
  const id = useId();
  const closeDialog = useActionDialogClose();
  const slot = useRef<HTMLDivElement>(null);
  const shown = isDisabled && reason ? reason : "";
  const { fields, others } = summarize(problems);
  const firstField = fields[0]?.fieldId;
  const answerCount = useAnswerCount(answer);

  // On Send with problems, focus goes to the first field that shows one, in the order of the form.
  // Only a new answer moves it: a problem clearing as its field is fixed never does (check 25).
  const hasField = firstField !== undefined;
  useEffect(() => {
    if (!hasField) return;
    const form = slot.current?.closest("form");
    if (!form) return;
    (form.querySelector<HTMLElement>('[aria-invalid="true"]') ?? (firstField ? fieldControl(form, firstField) : null))?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- firstField changes as fields are fixed; that must not move focus.
  }, [answer, hasField]);

  const submit = isDisabled ? (
    <Button type="submit" label={submitLabel} variant={variant} isDisabled aria-describedby={shown ? id : undefined} />
  ) : (
    <SubmitButton label={submitLabel} pendingLabel={pendingLabel} variant={variant} />
  );
  const inDialog = Boolean(closesDialog && closeDialog);
  // In a dialog each field already shows its problem in its own kept line, and focus moves to the
  // first one, so the line above the buttons names no fields: the buttons never move (check 39).
  const listed = inDialog ? [] : fields;
  // Always drawn, so a screen reader hears each answer. It sits under the buttons, so a line
  // appearing moves nothing above it. It keeps no height while it is empty, so a form's card ends
  // close under its buttons (owner audit, 6 Dec 2026: an empty band of about 50 px).
  const hasWords = shown !== "" || listed.length > 0 || others.length > 0;
  const line = (
    <div ref={slot} className="flex flex-col gap-1" aria-live="polite">
      <Text as="p" type="supporting" id={id}>
        {shown}
      </Text>
      {listed.length > 0 || others.length > 0 ? (
        <div key={answerCount} className="flex flex-col gap-1">
          {listed.length > 0 ? (
            <ProblemLine>
              {UI_TEXT.fieldsNeedAttention(listed.length)}{" "}
              {listed.map((field, index) => (
                // The comma stays with its link, so a line never starts with one (owner audit, 6 Dec 2026).
                <Fragment key={field.fieldId}>
                <span className="whitespace-nowrap">
                  <Link
                    href={`#${field.fieldId}`}
                    onClick={(event) => {
                      event.preventDefault();
                      const form = slot.current?.closest("form");
                      if (form) fieldControl(form, field.fieldId)?.focus();
                    }}
                  >
                    {field.label}
                  </Link>
                  {index < listed.length - 1 ? "," : null}
                </span>
                {index < listed.length - 1 ? " " : null}
                </Fragment>
              ))}
            </ProblemLine>
          ) : null}
          {others.map((message) => (
            <ProblemLine key={message}>{message}</ProblemLine>
          ))}
        </div>
      ) : null}
    </div>
  );

  // In a dialog: the kept line first, then the buttons at the bottom right, Cancel before the main
  // button. On a phone the dialog is a bottom sheet and the two buttons share its width, Cancel
  // then the main button, nearest the thumb (Story 12 check 7). Elsewhere: buttons first, then the line.
  if (inDialog) {
    return (
      <div className="flex flex-col gap-2">
        {line}
        <div className="ph-button-row flex flex-row flex-wrap items-center justify-start gap-3 md:justify-end">
          <span className="inline-flex">
            <Button type="button" label={cancelLabel ?? ""} variant="secondary" onClick={closeDialog ?? undefined} />
          </span>
          <span className="inline-flex">{submit}</span>
        </div>
      </div>
    );
  }

  // On a phone the button row is pinned to the bottom of the screen, with a hairline above it
  // (globals.css). The kept line sits after it, outside the pinned bar, so a problem never makes the
  // bar grow and the buttons stay put. A fragment: the bar's parent is the form's own column, which
  // is what lets it stay pinned while the form scrolls.
  return (
    <>
      <div className="ph-form-bar">
        <div className="ph-button-row flex flex-row flex-wrap items-center justify-start gap-3">
          {submit}
          {cancelHref ? <Button label={cancelLabel} href={cancelHref} variant="secondary" /> : null}
        </div>
      </div>
      {/* Empty, it is taken out of the flow (still there for a screen reader), so a stack's gap
          adds no band under the buttons. */}
      <div className={hasWords ? "mt-2" : "absolute"}>{line}</div>
    </>
  );
}

/**
 * A short labelled group of fields ("Dates", "Person"): a small heading, then the fields in the form's
 * even rhythm. A `fieldset`, so a screen reader hears the group's name with its first field.
 */
export function FormGroup({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={`ph-form-group ${className}`}>
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

/** One line of problems: a warning icon, so it never reads by colour alone, then the words. */
function ProblemLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="ph-problem-line flex items-start gap-1.5">
      <span className="mt-0.5 inline-flex shrink-0">
        <AppIcon name="warning" size="sm" color="error" />
      </span>
      <Text as="p" type="supporting">
        {children}
      </Text>
    </div>
  );
}

/**
 * Counts a form action's answers. Used as a key, so fields start again from the returned values and
 * the problem line is put in again each time (a screen reader hears it again).
 */
export function useAnswerCount(answer: unknown): number {
  const [seen, setSeen] = useState(answer);
  const [count, setCount] = useState(0);
  if (seen !== answer) {
    setSeen(answer);
    setCount(count + 1);
  }
  return count;
}

/**
 * Problems that clear as each field is fixed (006 Story 12 check 25). After an answer, a field the
 * person fills in again no longer shows its problem, and `open` leaves it out of the line under the
 * buttons, so "2 fields need attention" counts down as they go. Emptying the field brings it back.
 * The next answer (Send) starts again; the server still checks everything.
 *
 * Put `onChange` on the `<form>`: it hears every typed field and radio by its `name`. A picker that
 * posts from a hidden input calls `edit(field, value)` from its own onChange.
 */
export function useFixing(answer: unknown) {
  const [seen, setSeen] = useState(answer);
  const [fixed, setFixed] = useState<ReadonlySet<string>>(() => new Set());
  let current = fixed;
  if (seen !== answer) {
    setSeen(answer);
    current = new Set();
    setFixed(current);
  }
  const edit = (field: string, value: string) => {
    const filled = value.trim() !== "";
    setFixed((previous) => {
      if (previous.has(field) === filled) return previous;
      const next = new Set(previous);
      if (filled) next.add(field);
      else next.delete(field);
      return next;
    });
  };
  const onChange = (event: React.FormEvent<HTMLFormElement>) => {
    const target = event.target as Partial<HTMLInputElement>;
    if (typeof target.name === "string" && target.name !== "" && typeof target.value === "string") edit(target.name, target.value);
  };
  return {
    /** True once the field holds something again since the last answer: its problem is hidden. */
    isFixed: (field: string) => current.has(field),
    edit,
    onChange,
    /** The problems still open, for `FormActions`. */
    open: (problems: Problem[]) => problems.filter((problem) => typeof problem === "string" || !current.has(problem.fieldId)),
  };
}

/**
 * Finds the required fields that are empty. `required` maps a field name to the message to show
 * next to it, the same words the server uses. A pure function: it reads the values it is given.
 */
export function missingFields(values: { get(name: string): unknown }, required: Record<string, string>): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [name, message] of Object.entries(required)) {
    const value = values.get(name);
    if (value === null || value === undefined || (typeof value === "string" && value.trim() === "")) found[name] = message;
  }
  return found;
}

/**
 * Checks required fields in the browser on Send. Put `onSubmit` on the `<form>` (with `noValidate`)
 * and show `errors[name]` next to each field. No browser bubble; the server check stays.
 */
export function useRequiredCheck(required: Record<string, string>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const found = missingFields(new FormData(event.currentTarget), required);
    setErrors(found);
    if (Object.keys(found).length > 0) event.preventDefault();
  };
  return { errors, onSubmit };
}

/**
 * A refusal when only the message is left: the action can't go ahead as it stands, so the form is
 * gone or holds one button (Approve on a row). Focus moves here each time the action answers with
 * it. A form whose fields can be fixed shows its problems under its buttons instead (`FormActions`).
 */
export function ErrorSummary({ message, answer }: { message?: string; answer?: unknown }) {
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message) summary.current?.focus();
  }, [answer, message]);

  if (!message) return null;
  return (
    <div ref={summary} tabIndex={-1}>
      <Banner status="error" role="alert" title={message} />
    </div>
  );
}
