"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { withoutOneTime } from "@/components/ui/one-time";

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

/** The address without its one-time parameters, put in place without a reload (006 Story 12 check 30). */
export function dropOneTime() {
  const url = new URL(window.location.href);
  const kept = withoutOneTime(url.searchParams);
  if (kept.toString() === url.searchParams.toString()) return;
  const text = kept.toString();
  window.history.replaceState(window.history.state, "", `${url.pathname}${text ? `?${text}` : ""}${url.hash}`);
}

/**
 * The message after an action, as a toast (Story 11 check 27). Nothing in the page moves. The
 * Astryx toast viewport is a live region, so a screen reader hears it. A toast with Undo stays until
 * it is closed or the person leaves the page; one without closes after about 6 seconds and pauses
 * while hovered or focused. A save from a dialog lands with a one-time nonce (`n`, see
 * `components/ui/one-time.ts`), so the same message shows again after a second save of the same kind.
 * Once shown, the address drops the message's one-time parameters, so a refresh or a copied link
 * never shows it again (Story 12 check 30); the view the person picked stays.
 */
export function Notice({ text, undo }: Props) {
  const showToast = useToast();
  const nonce = useSearchParams().get("n") ?? "";
  const shown = useRef<string | null>(null);
  const close = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!text) return;
    // Dropping `n` from the address after showing is not a new landing.
    if (nonce === "" && shown.current?.endsWith(`-${text}`)) return;
    const id = `notice-${nonce}-${text}`;
    if (shown.current === id) return;
    shown.current = id;
    close.current?.();
    const dismiss = showToast({
      body: text,
      uniqueID: id,
      isAutoHide: !undo,
      autoHideDuration: 6000,
      endContent: undo ? <UndoForm undo={undo} /> : undefined,
    });
    close.current = typeof dismiss === "function" ? dismiss : null;
    dropOneTime();
    // The toast is shown once for each message and each landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, nonce]);

  // Leaving the page closes a toast that is still open.
  useEffect(() => () => close.current?.(), []);

  return null;
}
