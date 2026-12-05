"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";

type Props = {
  submitLabel: string;
  /** The label while the action runs ("Saving…"). */
  pendingLabel: string;
  isPending: boolean;
  cancelLabel: string;
  cancelHref?: string;
  variant?: "primary" | "destructive";
};

/** The button row of a People form: the way back, then the one main button at the end, loading while it runs. */
export function FormButtons({ submitLabel, pendingLabel, isPending, cancelLabel, cancelHref, variant = "primary" }: Props) {
  return (
    <HStack gap={3} vAlign="center" hAlign="end" wrap="wrap">
      {cancelHref ? (
        <Link href={cancelHref} isStandalone hasUnderline>
          {cancelLabel}
        </Link>
      ) : null}
      <Button
        label={isPending ? pendingLabel : submitLabel}
        type="submit"
        variant={variant}
        isLoading={isPending}
        isDisabled={isPending}
      />
    </HStack>
  );
}
