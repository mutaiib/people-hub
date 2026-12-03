"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { signIn } from "@/app/sign-in/actions";
import { ROLE_LABELS } from "@/components/shell/person-badge";
import type { Role } from "@/lib/types";

type Props = { id: string; fullName: string; role: Role; note: string | null };

/** One sample person: a button that signs in as them, and a line saying why to pick them. */
export function SignInEntry({ id, fullName, role, note }: Props) {
  const firstName = fullName.split(" ")[0];
  const noteId = note ? `sign-in-note-${id}` : undefined;

  return (
    <form action={signIn}>
      <input type="hidden" name="employeeId" value={id} />
      <VStack gap={1}>
        <Submit label={`Sign in as ${firstName}, ${ROLE_LABELS[role]}`} describedBy={noteId} />
        {note ? (
          <Text as="p" type="supporting" id={noteId}>
            {note}
          </Text>
        ) : null}
      </VStack>
    </form>
  );
}

// Inside the form, so it can tell when the form is being sent.
function Submit({ label, describedBy }: { label: string; describedBy: string | undefined }) {
  const { pending } = useFormStatus();
  return <Button type="submit" label={label} aria-describedby={describedBy} isLoading={pending} />;
}
