"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";

type Props = {
  /** The visible title, also the dialog's spoken name: "Reject this request". */
  title: string;
  /** The button on the page that opens the dialog. */
  trigger: { label: string; variant?: "primary" | "secondary" | "destructive" | "ghost"; size?: "sm" | "md" };
  /** The form of the action. It stays mounted only while the dialog is open, so it starts empty each time. */
  children: React.ReactNode;
  /** Called when the dialog closes, however it closed. */
  onClose?: () => void;
};

const CloseContext = createContext<(() => void) | null>(null);

/** The close function of the dialog around this form, or `null` on a full page. */
export function useCloseDialog(): (() => void) | null {
  return useContext(CloseContext);
}

/**
 * Closes the dialog the moment `done` turns true. Call it in the form with the action's result
 * (`useCloseWhen(state.ok)`). On a full page there is no dialog, so it does nothing.
 */
export function useCloseWhen(done: boolean): void {
  const close = useCloseDialog();
  useEffect(() => {
    if (done) close?.();
  }, [done, close]);
}

/**
 * A small action in a dialog over the page the person is on (Story 11 check 18). A button opens it;
 * the form inside posts to the existing server action and shows its errors in the dialog; success
 * closes it and the page underneath shows the result. Astryx's dialog traps focus, closes on Escape,
 * labels itself with the title and returns focus to the button. On a phone it is a full-height sheet
 * with a 44 px close button. See README, "Small actions in a dialog".
 */
export function ActionDialog({ title, trigger, children, onClose }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => {
    setIsOpen(false);
    onClose?.();
  };
  return (
    <>
      <Button label={trigger.label} variant={trigger.variant ?? "secondary"} size={trigger.size} onClick={() => setIsOpen(true)} />
      <Dialog
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (open) setIsOpen(true);
          else close();
        }}
        width="min(32rem, 100vw)"
        purpose="form"
        padding={0}
      >
        <div className="ph-action-dialog">
          <DialogHeader title={title} onOpenChange={(open) => { if (!open) close(); }} />
          <div className="p-4 md:p-6">
            <CloseContext.Provider value={close}>{isOpen ? children : null}</CloseContext.Provider>
          </div>
        </div>
      </Dialog>
    </>
  );
}
