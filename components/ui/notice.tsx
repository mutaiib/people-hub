"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";

type Props = {
  /** The message. Without it nothing shows. */
  text?: string;
  /** Every message is a toast now, whatever the tone. Callers and the approval notice's tests still pass it. */
  tone: "success" | "neutral";
  /** One "Undo" button. It posts `fields` to `action`; a list posts one value for each item. */
  undo?: { label: string; action: (formData: FormData) => void | Promise<void>; fields: Record<string, string | string[]> };
};

function UndoForm({ undo }: { undo: NonNullable<Props["undo"]> }) {
  return (
    <form action={undo.action}>
      {Object.entries(undo.fields).flatMap(([name, value]) =>
        (Array.isArray(value) ? value : [value]).map((item) => <input key={`${name}-${item}`} type="hidden" name={name} value={item} />),
      )}
      <Button type="submit" label={undo.label} variant="ghost" size="sm" />
    </form>
  );
}

/**
 * The message after an action, as a toast (Story 11 check 27). Nothing in the page moves. The
 * Astryx toast viewport is a live region, so a screen reader hears it. A toast with Undo stays until
 * it is closed or the person leaves the page; one without closes after about 6 seconds and pauses
 * while hovered or focused. A save from a dialog lands with a one-time nonce (`n`, see
 * `components/ui/one-time.ts`), so the same message shows again after a second save of the same kind.
 */
export function Notice({ text, undo }: Props) {
  const showToast = useToast();
  const nonce = useSearchParams().get("n") ?? "";

  useEffect(() => {
    if (!text) return;
    return showToast({
      body: text,
      uniqueID: `notice-${nonce}-${text}`,
      isAutoHide: !undo,
      autoHideDuration: 6000,
      endContent: undo ? <UndoForm undo={undo} /> : undefined,
    });
    // The toast is shown once for each message and each landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, nonce]);

  return null;
}
