import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { Role } from "@/lib/types";

export const ROLE_LABELS: Record<Role, string> = {
  hr_admin: "HR Admin",
  manager: "Manager",
  employee: "Employee",
};

/** The signed-in person's full name and role. */
export function PersonBadge({ fullName, role }: { fullName: string; role: Role }) {
  return (
    <VStack gap={0}>
      <Text type="label">{fullName}</Text>
      <Text type="supporting">{ROLE_LABELS[role]}</Text>
    </VStack>
  );
}
