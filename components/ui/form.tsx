"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";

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

type ActionsProps = {
  submitLabel: string;
  /** Said to a screen reader while it sends. */
  pendingLabel?: string;
  cancelLabel: string;
  /** Left out when the form sits inside a page that already has its own way back, such as My profile. */
  cancelHref?: string;
  /** `destructive` for a step that can't be undone, such as an exit. */
  variant?: Exclude<ButtonVariant, "secondary">;
  /** Turns the main button off. Give a `reason` so the person knows why. */
  isDisabled?: boolean;
  /** Why the main button is off, in words. Shown beside the buttons; the space is always kept. */
  reason?: string;
};

/**
 * The button row at the end of every form, in one order: the main button first, then Cancel as a
 * secondary button. On a phone they stack and fill the width. The main button keeps its width while
 * it sends. It must sit inside the `<form>`.
 */
export function FormActions({ submitLabel, pendingLabel, cancelLabel, cancelHref, variant = "primary", isDisabled = false, reason }: ActionsProps) {
  const id = useId();
  const shown = isDisabled && reason ? reason : "";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3 [&>*]:w-full md:[&>*]:w-auto">
        {isDisabled ? (
          <Button type="submit" label={submitLabel} variant={variant} isDisabled aria-describedby={shown ? id : undefined} />
        ) : (
          <SubmitButton label={submitLabel} pendingLabel={pendingLabel} variant={variant} />
        )}
        {cancelHref ? <Button label={cancelLabel} href={cancelHref} variant="secondary" /> : null}
      </div>
      {/* Always drawn, so the line appearing moves nothing. */}
      <span className="block min-h-6">
        <Text as="p" type="supporting" id={id}>
          {shown}
        </Text>
      </span>
    </div>
  );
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

/** A problem in words, with the id of the field it belongs to when there is one. */
export type Problem = string | { message: string; fieldId: string };

type SummaryProps = {
  /** The problems, already in words. Nothing is drawn when there are none. */
  messages: Problem[];
  /** One line above the list when there is more than one problem. */
  title?: string;
  /** Changes each time the action answers, so focus moves here again. */
  answer?: unknown;
};

function focusField(fieldId: string) {
  const field = document.getElementById(fieldId) ?? document.querySelector<HTMLElement>(`[name="${fieldId}"]`);
  field?.focus();
}

/**
 * One banner above a form that lists the problems. Focus moves here when it appears. A problem
 * that names its field is a link that moves focus to that field. A fixed gap keeps it off the
 * first label.
 */
export function ErrorSummary({ messages, title, answer }: SummaryProps) {
  const summary = useRef<HTMLDivElement>(null);
  const hasErrors = messages.length > 0;
  useEffect(() => {
    if (hasErrors) summary.current?.focus();
  }, [answer, hasErrors]);

  if (!hasErrors) return null;
  const text = (problem: Problem) => (typeof problem === "string" ? problem : problem.message);
  const single = messages.length === 1 && !title;
  return (
    <div ref={summary} tabIndex={-1} className="mb-2">
      <Banner
        status="error"
        role="alert"
        title={single ? text(messages[0]) : (title ?? text(messages[0]))}
        description={
          single ? undefined : (
            <ul className="m-0 pl-4">
              {messages.map((problem) => (
                <li key={text(problem)}>
                  {typeof problem === "string" ? (
                    problem
                  ) : (
                    <Link
                      href={`#${problem.fieldId}`}
                      onClick={(event) => {
                        event.preventDefault();
                        focusField(problem.fieldId);
                      }}
                    >
                      {problem.message}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      />
    </div>
  );
}
