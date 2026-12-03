// can(user, action, target): the one permission rule (contracts/permissions.md, PRD §5).
// Pure: no database, no clock, no network. The caller fills in the target's ids.

import { ACTIONS, type Action, type CurrentUser, type SectionId, type Target } from "@/lib/types";

/** The facts about the signed-in person that the rule reads. */
export type PermissionUser = Pick<CurrentUser, "id" | "role" | "status">;

const KNOWN_ACTIONS: readonly string[] = ACTIONS;

export function can(user: PermissionUser, action: Action, target: Target): boolean {
  // 1. An Exited person has no rights at all (FR-012).
  if (user.status === "exited") return false;

  // 2. An action not in the list is refused.
  if (!KNOWN_ACTIONS.includes(action)) return false;

  // 3. The rule for that action decides.
  switch (action) {
    case "section.view":
      return target.kind === "section" && canViewSection(user, target.section);
    default:
      // The other actions arrive with T033. Until then they are refused.
      return false;
  }
}

/** The section.view table (FR-007). */
function canViewSection(user: PermissionUser, section: SectionId): boolean {
  switch (section) {
    case "home":
    case "people":
    case "my_leave":
    case "assistant":
      return true;
    case "approvals":
      return user.role === "hr_admin" || user.role === "manager";
    case "leave_settings":
    case "activity_log":
      return user.role === "hr_admin";
    case "onboarding":
      return (
        user.role === "hr_admin" ||
        user.role === "manager" ||
        (user.role === "employee" && user.status === "onboarding")
      );
    default:
      return false;
  }
}
