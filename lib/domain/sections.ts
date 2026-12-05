// The menu sections (contracts/routes.md), in contract order.
// Who sees which section is decided only by can(); this file holds no access rules.

import { can, type PermissionUser } from "@/lib/domain/permissions";
import type { SectionId } from "@/lib/types";

export type Section = {
  id: SectionId;
  /** The menu label. */
  label: string;
  href: string;
};

export const SECTIONS: readonly Section[] = [
  {
    id: "home",
    label: "Home",
    href: "/",
  },
  {
    id: "people",
    label: "People",
    href: "/people",
  },
  {
    id: "my_team",
    label: "My team",
    href: "/my-team",
  },
  {
    id: "my_leave",
    label: "My leave",
    href: "/my-leave",
  },
  {
    id: "approvals",
    label: "Approvals",
    href: "/approvals",
  },
  {
    id: "leave_settings",
    label: "Leave settings",
    href: "/leave-settings",
  },
  {
    id: "onboarding",
    label: "Onboarding",
    href: "/onboarding",
  },
  {
    id: "activity_log",
    label: "Activity log",
    href: "/activity-log",
  },
  {
    id: "assistant",
    label: "HR assistant",
    href: "/assistant",
  },
];

/** The sections this person may open, in contract order. Built only from can(). */
export function visibleSections(user: PermissionUser): Section[] {
  return SECTIONS.filter((section) =>
    can(user, "section.view", { kind: "section", section: section.id }),
  );
}
