import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { readSessionEmployeeId } from "@/lib/auth/session";
import { getSessionUser } from "@/lib/data/employees";
import { can } from "@/lib/domain/permissions";
import type { Action, CurrentUser, Target } from "@/lib/types";

// The guard: the only door to data (research.md section 3).
// Every page, server action and route handler calls authorize() first. It is the only code that
// calls can() to decide access, and the only code that can make a grant.

// The brand. It is not exported, so no other file can write a Grant by hand.
const GRANT_BRAND: unique symbol = Symbol("grant");

/** Proof that can() allowed this user this action. Only this file can make one. */
export type Grant = {
  [GRANT_BRAND]: true;
  user: CurrentUser;
  action: Action;
};

type AuthorizeResult = { ok: true; user: CurrentUser; grant: Grant } | { ok: false; user: CurrentUser };

/**
 * The signed-in person, or null when there is no valid cookie, no such person, or the person is
 * Exited (FR-012). Read once per request and shared across it.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const employeeId = await readSessionEmployeeId();
  if (!employeeId) return null;
  const user = await getSessionUser(employeeId);
  if (!user || user.status === "exited") return null;
  return user;
});

/** The signed-in person. Anyone else is sent to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** Asks can() whether the signed-in person may do this action on this target. */
export async function authorize(action: Action, target: Target): Promise<AuthorizeResult> {
  const user = await requireUser();
  if (!can(user, action, target)) return { ok: false, user };
  return { ok: true, user, grant: { [GRANT_BRAND]: true, user, action } };
}

/** Throws unless the grant is for one of these actions. Data functions call it first. */
export function assertGrant(grant: Grant, ...allowedActions: Action[]): void {
  if (!allowedActions.includes(grant.action)) {
    throw new Error(
      `A grant for "${grant.action}" was used where only [${allowedActions.join(", ")}] is allowed.`,
    );
  }
}
