"use client";

import { useTransition } from "react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { switchUser } from "@/app/sign-in/actions";
import { AppIcon } from "@/components/ui/app-icon";
import { PersonAvatar } from "@/components/ui/person";
import type { Role } from "@/lib/types";

export const ROLE_LABELS: Record<Role, string> = {
  hr_admin: "HR Admin",
  manager: "Manager",
  employee: "Employee",
};

export const SWITCH_USER = "Switch user";

/** The spoken name of the card: "Your profile, Sara Khan". */
export const profileLabel = (fullName: string) => `Your profile, ${fullName}`;

/**
 * The signed-in person, pinned to the foot of the menu (006 Story 11 check 38): the card (avatar,
 * name and role) is a link to their own profile, with a visible hover and focus state. Switch user
 * is a small button beside it, the same action as before.
 */
export function PersonBadge({ fullName, role, profileHref }: { fullName: string; role: Role; profileHref: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <HStack gap={1} vAlign="center" className="ph-badge w-full">
      <div className="ph-profile-card min-w-0 flex-1">
        <Button label={profileLabel(fullName)} href={profileHref} variant="ghost" size="lg">
          <HStack gap={2} vAlign="center">
            <PersonAvatar name={fullName} size="sm" />
            <VStack gap={0} className="ph-badge-words">
              <Text weight="semibold">{fullName}</Text>
              <Text type="supporting">{ROLE_LABELS[role]}</Text>
            </VStack>
          </HStack>
        </Button>
      </div>
      <IconButton
        label={SWITCH_USER}
        variant="ghost"
        isLoading={isPending}
        icon={<AppIcon name="userMinus" />}
        onClick={() => startTransition(() => switchUser())}
      />
    </HStack>
  );
}
