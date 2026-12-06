"use client";

import { useState, useTransition } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { resetDemoData, type ResetState } from "@/app/sign-in/actions";
import { RESET_TEXT } from "@/components/sign-in/text";
import { InlineBanner } from "@/components/ui/banner";

function errorText(state: ResetState): string {
  return state.formError === "too_soon"
    ? RESET_TEXT.tooSoon(state.waitSeconds ?? 60)
    : RESET_TEXT.failed;
}

/**
 * Reset demo data: a quiet link that opens the confirm by a click only (no address opens it) at the bottom of the page and one confirm dialog. The dialog calls
 * the same `resetDemoData` action; the server decides again whether it may run.
 */
export function ResetConfirm() {
  const [isOpen, setIsOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reset() {
    startTransition(async () => {
      const state = await resetDemoData();
      if (state.formError) {
        setProblem(errorText(state));
        setIsOpen(false);
      }
    });
  }

  return (
    <VStack gap={2}>
      {problem ? (
        <InlineBanner status="error" role="alert" title={problem} />
      ) : null}
      {/* One line of text with the link inside it, so both words share one baseline. */}
      <Text type="supporting" as="p">
        {RESET_TEXT.heading}?{" "}
        <Link
          href="#"
          type="supporting"
          onClick={(event) => {
            event.preventDefault();
            setIsOpen(true);
          }}
        >
          {RESET_TEXT.open}
        </Link>
      </Text>
      <AlertDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title={RESET_TEXT.confirm}
        description={`${RESET_TEXT.what} ${RESET_TEXT.removed}`}
        actionLabel={RESET_TEXT.submit}
        cancelLabel={RESET_TEXT.cancel}
        // The solid danger button (the theme's destructive); "Keep the data" is a bordered secondary (Story 12 check 24).
        actionVariant="destructive"
        onAction={reset}
        isActionLoading={isPending}
      />
    </VStack>
  );
}
