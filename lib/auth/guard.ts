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

// Every grant authorize() made. A cast gets past the brand type but not this check in assertGrant.
const issuedGrants = new WeakSet<object>();

/** The signed-in person. Read-only: every authorize() in the request asks can() about it. */
type SignedInUser = Readonly<CurrentUser>;

/** Proof that can() allowed this user this action. Only this file can make one. Read-only. */
export type Grant = {
  readonly [GRANT_BRAND]: true;
  readonly user: SignedInUser;
  readonly action: Action;
};

type AuthorizeResult = { ok: true; user: SignedInUser; grant: Grant } | { ok: false; user: SignedInUser };

/**
 * The signed-in person, or null when there is no valid cookie, no such person, or the person is
 * Exited (FR-012). Read once per request and shared across it, as a frozen copy, so nothing can
 * change who they are between one decision and the next.
 */
export const getCurrentUser = cache(async (): Promise<SignedInUser | null> => {
  const employeeId = await readSessionEmployeeId();
  if (!employeeId) return null;
  const user = await getSessionUser(employeeId);
  if (!user || user.status === "exited") return null;
  return Object.freeze({ ...user });
});

/** The signed-in person. Anyone else is sent to the sign-in page. */
export async function requireUser(): Promise<SignedInUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** Asks can() whether the signed-in person may do this action on this target. */
export async function authorize(action: Action, target: Target): Promise<AuthorizeResult> {
  const user = await requireUser();
  if (!can(user, action, target)) return { ok: false, user };
  // Frozen, and the user is already a frozen copy, so nothing can change it after can() said yes.
  const grant: Grant = Object.freeze({ [GRANT_BRAND]: true as const, user, action });
  issuedGrants.add(grant);
  return { ok: true, user, grant };
}

/**
 * Throws unless authorize() made this grant and it is for one of these actions.
 * Data functions call it first.
 */
export function assertGrant(grant: Grant, ...allowedActions: Action[]): void {
  if (!issuedGrants.has(grant)) {
    throw new Error("This grant was not made by authorize().");
  }
  if (!allowedActions.includes(grant.action)) {
    throw new Error(
      `A grant for "${grant.action}" was used where only [${allowedActions.join(", ")}] is allowed.`,
    );
  }
}
