"use client";

import { useEffect } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";

type Props = {
  /** The message. Without it only the empty status region is drawn. */
  text?: string;
  /** `success` after a save: a dark toast at the bottom. `neutral` for a sensitive change such as an exit or a rejection: a calm banner. */
  tone: "success" | "neutral";
  /** One "Undo" button. It posts `fields` to `action`. */
  /** Keeps the banner's place free while there is no message, for a notice that appears without a page load. */
  reserve?: boolean;
  undo?: { label: string; action: (formData: FormData) => void | Promise<void>; fields: Record<string, string> };
};

function UndoForm({ undo, isOnToast }: { undo: NonNullable<Props["undo"]>; isOnToast: boolean }) {
  return (
    <form action={undo.action}>
      {Object.entries(undo.fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" label={undo.label} variant={isOnToast ? "ghost" : "secondary"} size="sm" />
    </form>
  );
}

/**
 * The message after an action. The status region is always there, so a screen reader hears a new
 * notice. After a save it shows as a toast with "Undo" (006 look); a sensitive change stays a banner.
 */
export function Notice({ text, tone, undo, reserve = false }: Props) {
  const showToast = useToast();
  const isToast = tone === "success" && Boolean(text);

  useEffect(() => {
    if (!isToast || !text) return;
    return showToast({
      body: text,
      uniqueID: `notice-${text}`,
      isAutoHide: !undo,
      endContent: undo ? <UndoForm undo={undo} isOnToast /> : undefined,
    });
    // The toast is shown once for each message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isToast, text]);

  return (
    <>
      <VisuallyHidden as="div" role="status">
        {text}
      </VisuallyHidden>
      {text && !isToast ? (
        <Banner status="info" title={text} endContent={undo ? <UndoForm undo={undo} isOnToast={false} /> : undefined} />
      ) : reserve ? (
        <div aria-hidden className="min-h-14" />
      ) : null}
    </>
  );
}
