"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Link } from "@astryxdesign/core/Link";

const CloseContext = createContext<(() => void) | null>(null);

/** The close function of the dialog a component sits in, or null outside a dialog (`FormActions` uses it for its Cancel button). */
export function useActionDialogClose(): (() => void) | null {
  return useContext(CloseContext);
}

type Props = {
  /** The visible title, also the dialog's spoken name: "Reject this request". */
  title: string;
  /** The button on the page that opens the dialog. Leave it out when something else opens it (`isOpen` + `onOpenChange`). */
  trigger?: {
    label: string;
    /** "link" draws it as a standalone text link (a task's title in a list), still a button. */
    variant?: "primary" | "secondary" | "destructive" | "ghost" | "link";
    size?: "sm" | "md";
    /** A longer name for a screen reader, such as "Reject Sara's request". */
    accessibleName?: string;
  };
  /** The form of the action. It stays mounted only while the dialog is open, so it starts empty each time. */
  children: React.ReactNode;
  /** Opened from outside, for example from a split button's menu. Give both, and no `trigger`. */
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
};

/**
 * A small action in a dialog over the page the person is on (Story 11 check 18). A button opens it;
 * the form inside posts to the existing server action and shows its errors in the dialog; a save
 * redirects to the page it opened on with a notice, which closes it, and the page shows the result. Astryx's dialog traps focus, closes on Escape,
 * labels itself with the title and returns focus to the button. On a phone it is a bottom sheet as
 * tall as its content, kept above the on-screen keyboard, with a 44 px close button (globals.css).
 * See README, "Small actions in a dialog".
 */
export function ActionDialog({ title, trigger, children, isOpen: controlledOpen, onOpenChange }: Props) {
  const [ownOpen, setOwnOpen] = useState(false);
  const isOpen = controlledOpen ?? ownOpen;
  const setIsOpen = useCallback(
    (open: boolean) => {
      setOwnOpen(open);
      onOpenChange?.(open);
    },
    [onOpenChange],
  );
  // A save redirects to the same page with a notice. Client state survives that, so the dialog
  // closes itself whenever the address changes.
  const address = `${usePathname()}?${useSearchParams().toString()}`;
  const opened = useRef(address);
  useEffect(() => {
    if (isOpen && opened.current !== address) setIsOpen(false);
    if (!isOpen) opened.current = address;
  }, [address, isOpen, setIsOpen]);
  // While it is open, the height the on-screen keyboard takes goes to --ph-keyboard on the page, so
  // the phone sheet sits above the keyboard. The keyboard shrinks only the visible area, not 100dvh.
  useEffect(() => {
    const view = window.visualViewport;
    if (!isOpen || !view) return;
    const root = document.documentElement;
    const fit = () => root.style.setProperty("--ph-keyboard", `${Math.max(0, window.innerHeight - view.height - view.offsetTop)}px`);
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
      root.style.removeProperty("--ph-keyboard");
    };
  }, [isOpen]);
  const close = () => setIsOpen(false);
  return (
    <>
      {trigger?.variant === "link" ? (
        // A button that looks like the one text link (TextLink): it opens, it does not go anywhere.
        <span className="ph-link">
          <Link isStandalone label={trigger.accessibleName} onClick={() => setIsOpen(true)}>
            {trigger.label}
          </Link>
        </span>
      ) : trigger ? (
        <Button label={trigger.label} aria-label={trigger.accessibleName} variant={trigger.variant ?? "secondary"} size={trigger.size} onClick={() => setIsOpen(true)} />
      ) : null}
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        width="min(32rem, 100vw)"
        // The top edge stays put, so errors that grow the form push only its bottom down (check 15).
        position={{ top: "12vh", start: "max(0px, calc(50vw - 16rem))" }}
        purpose="form"
        padding={0}
      >
        <div className="ph-action-dialog">
          {/* The header pulls itself up 8 px to centre the close button on the title, so the top gets 8 px more than the sides. */}
          <div className="px-4 pt-6 md:px-6 md:pt-8">
            <DialogHeader title={title} onOpenChange={(open) => { if (!open) close(); }} />
          </div>
          <div className="p-4 md:p-6">
            {isOpen ? <CloseContext.Provider value={close}>{children}</CloseContext.Provider> : null}
          </div>
        </div>
      </Dialog>
    </>
  );
}
