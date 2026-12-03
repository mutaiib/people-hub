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

  return (
    <form action={signIn}>
      <input type="hidden" name="employeeId" value={id} />
      <VStack gap={1}>
        <Button type="submit" label={`Sign in as ${firstName}, ${ROLE_LABELS[role]}`} />
        {note ? (
          <Text as="p" type="supporting">
            {note}
          </Text>
        ) : null}
      </VStack>
    </form>
  );
}
