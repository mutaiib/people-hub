import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { readSessionEmployeeId } from "@/lib/auth/session";
import { getEmployeeFacts, getSessionUser } from "@/lib/data/employees";
import { getLeaveRequestFacts } from "@/lib/data/leave-facts";
import { getOnboardingTaskFacts } from "@/lib/data/onboarding-facts";
import { can } from "@/lib/domain/permissions";
import { UUID_PATTERN } from "@/lib/domain/sign-in";
import type { Action, CurrentUser, OnboardingOwner, Target } from "@/lib/types";

// The guard: the only door to data (research.md section 3).
// Every page, server action and route handler calls authorize() first, or authorizePublic() for the
// public actions (006 Story 12 check 18). It is the only code that calls can() to decide access,
// and the only code that can make a grant.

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
  // An Exited person is no longer anyone's direct report (002 amendment B3; 003
  // contracts/permissions.md, "Exited people"). They keep manager_id in the database.
  const managerId = facts.status === "exited" ? null : facts.managerId;
  return { kind: "employee", employeeId: facts.id, managerId };
}

/**
 * The target for one leave request: which request, who asked, and who their manager is now,
 * loaded before can() is asked. Null if the id is not a UUID or there is no such request. The only
 * maker of a leave request target (003 contracts/permissions.md). It never calls can(): the caller
 * passes the target to authorize().
 */
export async function leaveRequestTarget(
  requestId: string,
): Promise<Extract<Target, { kind: "leave_request" }> | null> {
  // Signed in first, so a signed-out visitor never learns whether an id exists.
  await requireUser();
  if (!UUID_PATTERN.test(requestId)) return null;
  const facts = await getLeaveRequestFacts(requestId);
  if (!facts) return null;
  // The ids as stored, not as typed, so letter case can't matter (B1).
  // An Exited requester is no longer anyone's direct report, so their request has no manager
  // (003 contracts/permissions.md, "Exited people", amendment C3). The status is not put in the
  // target.
  const managerId = facts.requesterStatus === "exited" ? null : facts.managerId;
  return {
    kind: "leave_request",
    requestId: facts.requestId,
    employeeId: facts.employeeId,
    managerId,
  };
}

/**
 * The target for one checklist task: which task, who owns it, the new hire, and the new hire's
 * manager now, loaded before can() is asked. Null if the id is not a UUID, there is no such task,
 * or the row is a template row. The only maker of a task target (004 contracts/permissions.md). It
 * never calls can(): the caller passes the target to authorize().
 */
export async function onboardingTaskTarget(
  taskId: string,
): Promise<Extract<Target, { kind: "onboarding_task" }> | null> {
  // Signed in first, so a signed-out visitor never learns whether an id exists.
  await requireUser();
  if (!UUID_PATTERN.test(taskId)) return null;
  const facts = await getOnboardingTaskFacts(taskId);
  if (!facts) return null;
  // The ids as stored, not as typed, so letter case can't matter (B1).
  // An Exited new hire is no longer anyone's direct report, so their task has no manager
  // (004 contracts/permissions.md, "Exited people", amendment E2). The status is not put in the
  // target.
  const managerId = facts.hireStatus === "exited" ? null : facts.managerId;
  return {
    kind: "onboarding_task",
    taskId: facts.taskId,
    owner: facts.owner,
    employeeId: facts.employeeId,
    managerId,
  };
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

/** The public actions (006 Story 12 check 18): open to anyone, still asked of can(). */
export type PublicAction = "sign_in.view" | "session.start" | "session.end" | "demo.reset" | "status.read";

// The brand of a public grant. Not exported, so no other file can write one by hand.
const PUBLIC_GRANT_BRAND: unique symbol = Symbol("public grant");
const issuedPublicGrants = new WeakSet<object>();

/** Proof that can() allowed a public action. It names no person: anyone may do it. */
export type PublicGrant = {
  readonly [PUBLIC_GRANT_BRAND]: true;
  readonly action: PublicAction;
  readonly target: { readonly kind: "none" };
};

/**
 * Asks can() whether a public action may run (006 Story 12 check 18; constitution Principle II):
 * the sign-in page, signing in or out, Reset demo data, the status page. It asks as a visitor
 * (null), because the answer is the same for everyone; so it reads no session and no database, and
 * the status page still answers when the database is down.
 */
export async function authorizePublic(action: PublicAction): Promise<{ ok: true; grant: PublicGrant } | { ok: false }> {
  const target = { kind: "none" } as const;
  if (!can(null, action, target)) return { ok: false };
  const grant: PublicGrant = Object.freeze({
    [PUBLIC_GRANT_BRAND]: true as const,
    action,
    target: Object.freeze({ ...target }),
  });
  issuedPublicGrants.add(grant);
  return { ok: true, grant };
}

/** Throws unless authorizePublic() made this grant and it is for one of these actions. */
export function assertPublicGrant(grant: PublicGrant, ...allowedActions: PublicAction[]): void {
  if (!issuedPublicGrants.has(grant)) {
    throw new Error("This grant was not made by authorizePublic().");
  }
  if (!allowedActions.includes(grant.action)) {
    throw new Error(`A grant for "${grant.action}" was used where only [${allowedActions.join(", ")}] is allowed.`);
  }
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

/**
 * The id of the one leave request this grant is for. Throws unless authorize() made this grant, it
 * is for one of these actions, and its target is a leave request. Data functions about one request
 * take no id: they call this instead, so a grant for one request can't be used on another.
 */
export function grantedLeaveRequestId(grant: Grant, ...allowedActions: Action[]): string {
  assertGrant(grant, ...allowedActions);
  if (grant.target.kind !== "leave_request") {
    throw new Error(`A grant for a "${grant.target.kind}" target was used where a leave request is needed.`);
  }
  return grant.target.requestId;
}

/**
 * The id of the one checklist task this grant is for. Throws unless authorize() made this grant, it
 * is for one of these actions, and its target is a task. Data functions about one task take no id:
 * they call this instead, so a grant for one task can't be used on another.
 */
export function grantedTaskId(grant: Grant, ...allowedActions: Action[]): string {
  assertGrant(grant, ...allowedActions);
  if (grant.target.kind !== "onboarding_task") {
    throw new Error(`A grant for a "${grant.target.kind}" target was used where a task is needed.`);
  }
  return grant.target.taskId;
}

/**
 * The rows this person may approve, in the order given: the rows of the Approvals list
 * (003 research.md section 3). One rule, leave.approve, decides both the list and the button.
 * Pure: it reads nothing and changes nothing.
 */
export function filterDecidable<T extends { requestId: string; employeeId: string; managerId: string | null }>(
  user: CurrentUser,
  rows: T[],
): T[] {
  return rows.filter((row) =>
    can(user, "leave.approve", {
      kind: "leave_request",
      requestId: row.requestId,
      employeeId: row.employeeId,
      managerId: row.managerId,
    }),
  );
}

/**
 * The new hires this person may see, in the order given: the rows of the Onboarding list and of
 * "Onboarding in progress" on Home (004 research.md section 3). onboarding.view decides each row.
 * Pure: it reads nothing and changes nothing.
 */
export function filterNewHires<T extends { employeeId: string; managerId: string | null }>(
  user: CurrentUser,
  rows: T[],
): T[] {
  return rows.filter((row) =>
    can(user, "onboarding.view", { kind: "employee", employeeId: row.employeeId, managerId: row.managerId }),
  );
}

/**
 * The tasks this person may mark as done, in the order given: "My tasks" on Home and the "Mark as
 * done" buttons on a checklist (004 research.md section 3). onboarding.complete_task decides each
 * row. Pure: it reads nothing and changes nothing.
 */
export function filterCompletable<
  T extends { taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null },
>(user: CurrentUser, rows: T[]): T[] {
  return rows.filter((row) =>
    can(user, "onboarding.complete_task", {
      kind: "onboarding_task",
      taskId: row.taskId,
      owner: row.owner,
      employeeId: row.employeeId,
      managerId: row.managerId,
    }),
  );
}

/**
 * The tasks this person may ask to reopen, in the order given: the "Reopen" buttons on done tasks
 * (006 Story 12 check 17). onboarding.reopen_task decides each row. Pure.
 */
export function filterReopenable<
  T extends { taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null },
>(user: CurrentUser, rows: T[]): T[] {
  return rows.filter((row) =>
    can(user, "onboarding.reopen_task", {
      kind: "onboarding_task",
      taskId: row.taskId,
      owner: row.owner,
      employeeId: row.employeeId,
      managerId: row.managerId,
    }),
  );
}

/**
 * The people off this week whom this person may see, in the order given: "Off this week" on Home
 * (004 research.md section 3). leave.view_off_week decides each row. Pure: it reads nothing and
 * changes nothing.
 */
export function filterOffWeek<T extends { employeeId: string; managerId: string | null }>(
  user: CurrentUser,
  rows: T[],
): T[] {
  return rows.filter((row) =>
    can(user, "leave.view_off_week", { kind: "employee", employeeId: row.employeeId, managerId: row.managerId }),
  );
}

/**
 * The rows about people whose leave this person may already see, in the order given: "Also off
 * then" under an approval row (006 Story 10 check 4). leave.view decides each row. Pure: it reads
 * nothing and changes nothing.
 */
export function filterLeaveViewable<T extends { employeeId: string; managerId: string | null }>(
  user: CurrentUser,
  rows: T[],
): T[] {
  return rows.filter((row) =>
    can(user, "leave.view", { kind: "employee", employeeId: row.employeeId, managerId: row.managerId }),
  );
}
