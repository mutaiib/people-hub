import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { Role } from "@/lib/types";

export const ROLE_LABELS: Record<Role, string> = {
  hr_admin: "HR Admin",
  manager: "Manager",
  employee: "Employee",
};

/** The link to the signed-in person's own profile, for everyone (006 Story 10 check 10; ER-3). */
export const MY_PROFILE = "My profile";

/** The signed-in person's full name and role, and the way to their own profile. */
export function PersonBadge({ fullName, role, profileHref }: { fullName: string; role: Role; profileHref: string }) {
  return (
    <VStack gap={1}>
      <VStack gap={0}>
        <Text type="label">{fullName}</Text>
        <Text type="supporting">{ROLE_LABELS[role]}</Text>
      </VStack>
      <Link href={profileHref} isStandalone hasUnderline>
        {MY_PROFILE}
      </Link>
    </VStack>
  );
}
