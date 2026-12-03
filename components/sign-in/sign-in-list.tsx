import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/VStack";
import { SignInEntry } from "@/components/sign-in/sign-in-entry";
import type { Role } from "@/lib/types";

type Person = { id: string; fullName: string; role: Role; demoLoginNote: string | null };

export function SignInList({ people }: { people: Person[] }) {
  if (people.length === 0) {
    return <EmptyState title="No sample users yet. Load the sample data first." headingLevel={2} />;
  }

  return (
    <VStack gap={4}>
      {people.map((person) => (
        <SignInEntry
          key={person.id}
          id={person.id}
          fullName={person.fullName}
          role={person.role}
          note={person.demoLoginNote}
        />
      ))}
    </VStack>
  );
}
