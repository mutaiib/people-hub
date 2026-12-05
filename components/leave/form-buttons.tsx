"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";

/** A submit button that shows its own pending state and label while the form's action runs. */
export function SubmitButton({
  label,
  pendingLabel,
  variant = "primary",
  size,
  accessibleName,
}: {
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "destructive";
  size?: "sm" | "md";
  /** A longer name for a screen reader, such as "Approve Sara's request". */
  accessibleName?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      label={pending ? pendingLabel : label}
      aria-label={pending ? undefined : accessibleName}
      type="submit"
      variant={variant}
      size={size}
      isLoading={pending}
    />
  );
}

/**
 * The button row at the end of a form: the way back, then the one main button. On a phone the
 * buttons stack and fill the width, main one first; from `md` they sit at the right.
 */
export function FormButtons({
  submit,
  cancelLabel,
  cancelHref,
}: {
  submit: React.ReactNode;
  cancelLabel: string;
  cancelHref: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 md:flex-row md:items-center md:justify-end md:gap-3 [&>*]:w-full md:[&>*]:w-auto">
      <Button label={cancelLabel} href={cancelHref} variant="secondary" />
      {submit}
    </div>
  );
}
