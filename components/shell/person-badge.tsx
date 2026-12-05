"use client";

import { useTransition } from "react";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useRouter } from "next/navigation";
import { switchUser } from "@/app/sign-in/actions";
import { AppIcon } from "@/components/ui/app-icon";
import { PersonAvatar } from "@/components/ui/person";
import type { Role } from "@/lib/types";

export const ROLE_LABELS: Record<Role, string> = {
  hr_admin: "HR Admin",
  manager: "Manager",
  employee: "Employee",
};

/** The link to the signed-in person's own profile, for everyone (006 Story 10 check 10; ER-3). */
export const MY_PROFILE = "My profile";
export const SWITCH_USER = "Switch user";

/**
 * The signed-in person, pinned to the foot of the menu: avatar, name and role in one row. The row
 * opens a small menu upward with "My profile" and "Switch user" (the same action as before).
 */
export function PersonBadge({ fullName, role, profileHref }: { fullName: string; role: Role; profileHref: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenu
      placement="above"
      menuWidth={220}
      button={{
        label: `${fullName}, ${ROLE_LABELS[role]}`,
        variant: "ghost",
        isLoading: isPending,
        children: (
          <HStack gap={2} vAlign="center">
            <PersonAvatar name={fullName} size="sm" />
            <VStack gap={0}>
              <Text weight="semibold">{fullName}</Text>
              <Text type="supporting" size="sm">
                {ROLE_LABELS[role]}
              </Text>
            </VStack>
          </HStack>
        ),
      }}
      items={[
        { label: MY_PROFILE, icon: <AppIcon name="people" />, onClick: () => router.push(profileHref) },
        { type: "divider" },
        { label: SWITCH_USER, icon: <AppIcon name="userMinus" />, onClick: () => startTransition(() => switchUser()) },
      ]}
    />
  );
}
