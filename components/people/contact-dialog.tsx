"use client";

import { useState } from "react";
import { ActionDialog } from "@/components/ui/action-dialog";
import { ContactForm } from "@/components/people/contact-form";

type Props = React.ComponentProps<typeof ContactForm> & {
  title: string;
  triggerLabel: string;
  /** Opens at once, for the new hire's contact task (`/my-profile?edit=contact`). */
  startOpen?: boolean;
};

/** "Edit contact details": the person's own phone and emergency contact, in a dialog (check 39). */
export function ContactDialog({ title, triggerLabel, startOpen = false, ...form }: Props) {
  const [isOpen, setIsOpen] = useState(startOpen);
  return (
    <ActionDialog title={title} trigger={{ label: triggerLabel, variant: "secondary" }} isOpen={isOpen} onOpenChange={setIsOpen}>
      <ContactForm {...form} inDialog />
    </ActionDialog>
  );
}
