import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { readSessionEmployeeId } from "@/lib/auth/session";
import { getEmployeeFacts, getSessionUser } from "@/lib/data/employees";
import { can } from "@/lib/domain/permissions";
import { UUID_PATTERN } from "@/lib/domain/sign-in";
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

/**
 * Proof that can() allowed this user this action on this target. Only this file can make one.
 * Read-only.
 */
export type Grant = {
  readonly [GRANT_BRAND]: true;
  readonly user: SignedInUser;
  readonly action: Action;
  /** The exact target can() said yes to, as a frozen copy (contracts/changes.md section 5). */
  readonly target: Target;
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

/**
 * The target for one employee: whose record it is and who their manager is, loaded before can() is
 * asked. Null if the id is not a UUID or there is no such person. The only maker of an employee
 * target (contracts/changes.md section 5). It never calls can(): the caller passes the target to
 * authorize().
 */
export async function employeeTarget(
  employeeId: string,
): Promise<Extract<Target, { kind: "employee" }> | null> {
  // Signed in first, so a signed-out visitor never learns whether an id exists.
  await requireUser();
  if (!UUID_PATTERN.test(employeeId)) return null;
  const facts = await getEmployeeFacts(employeeId);
  if (!facts) return null;
  // The id as stored, not as typed, so "self" in can() never depends on letter case (B1).
  return { kind: "employee", employeeId: facts.id, managerId: facts.managerId };
}

/** Asks can() whether the signed-in person may do this action on this target. */
export async function authorize(action: Action, target: Target): Promise<AuthorizeResult> {
  const user = await requireUser();
  if (!can(user, action, target)) return { ok: false, user };
  // Frozen, with a frozen copy of the target, and the user is already a frozen copy, so nothing can
  // change it after can() said yes. Not even the caller, through its own target object.
  const grant: Grant = Object.freeze({
    [GRANT_BRAND]: true as const,
    user,
    action,
    target: Object.freeze({ ...target }),
  });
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

/**
 * The id of the one employee this grant is for. Throws unless authorize() made this grant, it is
 * for one of these actions, and its target is an employee. Data functions about one person take no
 * id: they call this instead, so a grant for one person can't be used on another.
 */
export function grantedEmployeeId(grant: Grant, ...allowedActions: Action[]): string {
  assertGrant(grant, ...allowedActions);
  if (grant.target.kind !== "employee") {
    throw new Error(`A grant for a "${grant.target.kind}" target was used where an employee is needed.`);
  }
  return grant.target.employeeId;
}
