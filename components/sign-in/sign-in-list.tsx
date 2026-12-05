import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SignInEntry } from "@/components/sign-in/sign-in-entry";
import { SIGN_IN_TEXT as TEXT, TRY_TEXT, tryFor } from "@/components/sign-in/text";
import type { Role } from "@/lib/types";

type Person = { id: string; fullName: string; role: Role; demoLoginNote: string | null; addedInApp: boolean };

function Entries({ people }: { people: Person[] }) {
  return (
    <VStack gap={4}>
      {people.map((person) => (
        <SignInEntry
          key={person.id}
          id={person.id}
          fullName={person.fullName}
          role={person.role}
          note={person.demoLoginNote}
          tryText={person.addedInApp ? undefined : tryFor(person.fullName)}
        />
      ))}
    </VStack>
  );
}

/** The sample people in their set order, then the people added in the app under their own heading. */
export function SignInList({ people }: { people: Person[] }) {
  if (people.length === 0) {
    return <EmptyState title={TEXT.empty} headingLevel={2} />;
  }

  const seeded = people.filter((person) => !person.addedInApp);
  const added = people.filter((person) => person.addedInApp);

  return (
    <VStack gap={6}>
      {seeded.length > 0 ? <Entries people={seeded} /> : null}
      {added.length > 0 ? (
        <VStack as="section" gap={3} aria-labelledby="sign-in-added">
          <VStack gap={1}>
            <Heading level={2} id="sign-in-added">
              {TEXT.addedHeading}
            </Heading>
            <Text as="p" type="supporting">
              {TEXT.addedHelp}
            </Text>
            <Text as="p" type="supporting">
              {TRY_TEXT.added}
            </Text>
          </VStack>
          <Entries people={added} />
        </VStack>
      ) : null}
    </VStack>
  );
}
