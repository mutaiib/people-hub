"use client";

import { useState, useTransition } from "react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/HStack";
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
 * Reset demo data: a quiet button at the bottom of the page and one confirm dialog. The dialog calls
 * the same `resetDemoData` action; the server decides again whether it may run.
 */
export function ResetConfirm({ startOpen = false }: { startOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(startOpen);
  const [problem, setProblem] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /** Closing the dialog also drops ?step=reset, so the address matches what is on screen. */
  function setOpen(open: boolean) {
    setIsOpen(open);
    if (open) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("step") !== "reset") return;
    url.searchParams.delete("step");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function reset() {
    startTransition(async () => {
      const state = await resetDemoData();
      if (state.formError) {
        setProblem(errorText(state));
        setOpen(false);
      }
    });
  }

  return (
    <VStack gap={2}>
      {problem ? (
        <InlineBanner status="error" role="alert" title={problem} />
      ) : null}
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Text type="supporting">{RESET_TEXT.heading}?</Text>
        <Link
          href="/sign-in?step=reset#reset-demo"
          isStandalone
          onClick={(event) => {
            event.preventDefault();
            setIsOpen(true);
          }}
        >
          <Text type="supporting">{RESET_TEXT.open}</Text>
        </Link>
      </HStack>
      <AlertDialog
        isOpen={isOpen}
        onOpenChange={setOpen}
        title={RESET_TEXT.confirm}
        description={`${RESET_TEXT.what} ${RESET_TEXT.removed}`}
        actionLabel={RESET_TEXT.submit}
        cancelLabel={RESET_TEXT.cancel}
        onAction={reset}
        isActionLoading={isPending}
      />
    </VStack>
  );
}
