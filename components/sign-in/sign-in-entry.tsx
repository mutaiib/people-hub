"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { signIn } from "@/app/sign-in/actions";
import { ROLE_LABELS } from "@/components/shell/person-badge";
import type { Role } from "@/lib/types";

type Props = { id: string; fullName: string; role: Role; note: string | null; tryText?: string };

/**
 * One sample person: a button that signs in as them, a line saying why to pick them, and what to try
 * as them (006 Story 9 check 2).
 */
export function SignInEntry({ id, fullName, role, note, tryText }: Props) {
  const firstName = fullName.split(" ")[0];
  const noteId = note ? `sign-in-note-${id}` : undefined;
  const tryId = tryText ? `sign-in-try-${id}` : undefined;
  const describedBy = [noteId, tryId].filter(Boolean).join(" ") || undefined;

  return (
    <form action={signIn}>
      <input type="hidden" name="employeeId" value={id} />
      <HStack gap={3} vAlign="center" hAlign="between">
        <VStack gap={1}>
          <Text weight="semibold">
            {fullName}, {ROLE_LABELS[role]}
          </Text>
          {note ? (
            <Text as="p" type="supporting" id={noteId}>
              {note}
            </Text>
          ) : null}
          {tryText ? (
            <Text as="p" type="supporting" id={tryId}>
              {tryText}
            </Text>
          ) : null}
        </VStack>
        <div className="shrink-0">
          <Submit label={`Sign in as ${firstName}, ${ROLE_LABELS[role]}`} describedBy={describedBy} />
        </div>
      </HStack>
    </form>
  );
}

// Inside the form, so it can tell when the form is being sent.
function Submit({ label, describedBy }: { label: string; describedBy: string | undefined }) {
  const { pending } = useFormStatus();
  return <Button type="submit" label="Sign in" aria-label={label} aria-describedby={describedBy} isLoading={pending} variant="secondary" />;
}
