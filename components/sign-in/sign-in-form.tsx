"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { signIn } from "@/app/sign-in/actions";
import { ROLE_LABELS } from "@/components/shell/person-badge";
import { SIGN_IN_TEXT as TEXT, TRY_AS, TRY_AS_ROLE } from "@/components/sign-in/text";
import { PersonAvatar } from "@/components/ui/person";
import type { Role } from "@/lib/types";

export type SignInPerson = { id: string; fullName: string; role: Role; demoLoginNote: string | null; addedInApp: boolean };

/**
 * One card for each person. A card is its own form that posts that person's `employeeId` to the
 * same `signIn` action; the server check is unchanged.
 */
export function SignInForm({ people }: { people: SignInPerson[] }) {
  const seeded = people.filter((person) => !person.addedInApp);
  const added = people.filter((person) => person.addedInApp);

  return (
    <VStack gap={5}>
      <Group title={added.length > 0 ? TEXT.sampleHeading : undefined} people={seeded} />
      {added.length > 0 ? <Group title={TEXT.addedHeading} people={added} /> : null}
    </VStack>
  );
}

function Group({ title, people }: { title?: string; people: SignInPerson[] }) {
  if (people.length === 0) return null;
  return (
    <VStack gap={2}>
      {title ? <Heading level={2}>{title}</Heading> : null}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {people.map((person) => (
          <li key={person.id}>
            <form action={signIn}>
              <input type="hidden" name="employeeId" value={person.id} />
              <PersonCard person={person} />
            </form>
          </li>
        ))}
      </ul>
    </VStack>
  );
}

// Inside the form, so it can tell when this card's form is being sent.
function PersonCard({ person }: { person: SignInPerson }) {
  const { pending } = useFormStatus();
  const hint = person.addedInApp ? undefined : (TRY_AS[person.fullName] ?? TRY_AS_ROLE[person.role]);
  return (
    <Button
      type="submit"
      variant="secondary"
      width="100%"
      isDisabled={pending}
      label={TEXT.signInAs(person.fullName)}
      style={{ height: "auto", minHeight: 56, justifyContent: "flex-start", textAlign: "left", whiteSpace: "normal", paddingBlock: 12 }}
    >
      <HStack gap={3} vAlign="center">
        <PersonAvatar name={person.fullName} size="md" />
        <VStack gap={0}>
          <Text weight="semibold">{person.fullName}</Text>
          <Text type="supporting">{ROLE_LABELS[person.role]}</Text>
          {hint ? <Text type="supporting">{hint}</Text> : null}
        </VStack>
      </HStack>
    </Button>
  );
}
