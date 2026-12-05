"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/VStack";
import { signIn } from "@/app/sign-in/actions";
import { ROLE_LABELS } from "@/components/shell/person-badge";
import { SIGN_IN_TEXT as TEXT } from "@/components/sign-in/text";
import { PersonPicker } from "@/components/ui/person-picker";
import type { Role } from "@/lib/types";

export type SignInPerson = { id: string; fullName: string; role: Role; demoLoginNote: string | null; addedInApp: boolean };

/**
 * One searchable list of people (sample people, then the people HR added), and "Sign in". It posts
 * the same `employeeId` field to the same `signIn` action the per-person buttons used.
 */
export function SignInForm({ people }: { people: SignInPerson[] }) {
  const [chosen, setChosen] = useState("");
  const toPerson = (person: SignInPerson) => ({ id: person.id, label: person.fullName, detail: ROLE_LABELS[person.role] });
  const added = people.filter((person) => person.addedInApp).map(toPerson);
  const seeded = people.filter((person) => !person.addedInApp).map(toPerson);

  return (
    <form action={signIn}>
      <VStack gap={3}>
        <PersonPicker
          label={TEXT.personLabel}
          placeholder={TEXT.personPlaceholder}
          htmlName="employeeId"
          people={seeded}
          groups={added.length > 0 ? [{ title: TEXT.sampleHeading, people: seeded }, { title: TEXT.addedHeading, people: added }] : undefined}
          value={chosen}
          onChange={setChosen}
          hasAvatars
        />
        <Submit isReady={chosen !== ""} />
      </VStack>
    </form>
  );
}

// Inside the form, so it can tell when the form is being sent.
function Submit({ isReady }: { isReady: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" label={pending ? TEXT.signingIn : TEXT.submit} variant="primary" width="100%" isLoading={pending} isDisabled={!isReady} />
  );
}
