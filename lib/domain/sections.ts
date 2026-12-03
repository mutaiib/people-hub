// The menu sections (contracts/routes.md), in contract order.
// Who sees which section is decided only by can(); this file holds no access rules.

import { can, type PermissionUser } from "@/lib/domain/permissions";
import type { SectionId } from "@/lib/types";

export type Section = {
  id: SectionId;
  /** The menu label and the placeholder title. */
  label: string;
  href: string;
  /** The one line on the placeholder page that names the phase that adds it. */
  phaseText: string;
};

export const SECTIONS: readonly Section[] = [
  {
    id: "home",
    label: "Home",
    href: "/",
    phaseText: "Your home page arrives in phase 4. For now, use the menu to look around.",
  },
  {
    id: "people",
    label: "People",
    href: "/people",
    phaseText: "The employee directory arrives in phase 2.",
  },
  {
    id: "my_leave",
    label: "My leave",
    href: "/my-leave",
    phaseText: "Leave balances and requests arrive in phase 3.",
  },
  {
    id: "approvals",
    label: "Approvals",
    href: "/approvals",
    phaseText: "Leave approvals arrive in phase 3.",
  },
  {
    id: "leave_settings",
    label: "Leave settings",
    href: "/leave-settings",
    phaseText: "Leave types and holidays arrive in phase 3.",
  },
  {
    id: "onboarding",
    label: "Onboarding",
    href: "/onboarding",
    phaseText: "Onboarding checklists arrive in phase 4.",
  },
  {
    id: "activity_log",
    label: "Activity log",
    href: "/activity-log",
    phaseText: "The activity log arrives in phase 4.",
  },
  {
    id: "assistant",
    label: "HR assistant",
    href: "/assistant",
    phaseText: "The HR assistant arrives in phase 5.",
  },
];

/** The sections this person may open, in contract order. Built only from can(). */
export function visibleSections(user: PermissionUser): Section[] {
  return SECTIONS.filter((section) =>
    can(user, "section.view", { kind: "section", section: section.id }),
  );
}
