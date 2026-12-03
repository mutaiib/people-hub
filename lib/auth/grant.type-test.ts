// Checked by `tsc --noEmit` only; Vitest runs `*.test.ts` files, so it never runs this one.
// A grant can only be made in guard.ts (research.md section 3). If guard.ts stops branding Grant,
// the @ts-expect-error line below has no error to expect, and tsc fails.

import type { Grant } from "@/lib/auth/guard";
import type { CurrentUser } from "@/lib/types";

declare const user: CurrentUser;

// A Grant carries `user`, `action` (task T025) and `target` (002 task T066), so these three fields
// alone type-check. That leaves the brand as the only thing the hand-made object below can be missing.
export const fields: Pick<Grant, "user" | "action" | "target"> = {
  user,
  action: "section.view",
  target: { kind: "section", section: "home" },
};

// @ts-expect-error A grant can only be made in guard.ts
export const forged: Grant = { user, action: "section.view", target: { kind: "section", section: "home" } };

// authorize() freezes a grant, its user and its target, so writing to one throws when it runs. The type says
// the same, so the mistake is caught before then.
export function changeGrant(grant: Grant) {
  // @ts-expect-error A grant's action cannot be changed
  grant.action = "employee.edit";
  // @ts-expect-error A grant's user cannot be changed
  grant.user.role = "hr_admin";
  // @ts-expect-error A grant's target cannot be changed
  grant.target = { kind: "none" };
}
