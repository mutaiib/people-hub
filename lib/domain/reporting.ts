// Reporting rules: who can be someone's manager, and when a role change or an exit is refused.
// Pure: no database, clock or network (002 contracts/changes.md §3 "reporting.ts";
// data-model.md "Reporting rules"; FR-021, FR-023 to FR-025; ER-4).

import type { EmployeeStatus, Role } from "@/lib/types";

export type Person = {
  id: string;
  managerId: string | null;
  role: Role;
  status: EmployeeStatus;
  fullName: string;
};

export type ManagerCheck =
  | { ok: true }
  | {
      ok: false;
      reason: "manager_self" | "manager_loop" | "manager_required" | "manager_not_allowed";
      chain?: string[];
    };

export type RoleChangeCheck = { ok: true } | { ok: false; reason: "role_has_reports"; count: number };

export type ExitCheck =
  | { ok: true }
  | { ok: false; reason: "already_exited" | "exit_has_reports"; count: number };

/**
 * Can `managerId` be the manager of `employeeId`? `managerId` null is "No manager". `employeeId`
 * is null for an add: the new person has no reports, so no loop is possible.
 *
 * Checks in order: the manager exists; is not the person; is not Exited; and walking up from the
 * manager does not reach the person. For a loop, `chain` holds the full names from the chosen
 * manager up to the person. Any role may be chosen (006 Story 10, ER-1 red line of 5 Dec 2026): an
 * Employee becomes a Manager in the same save, see managerToPromote.
 */
export function checkManager(
  employeeId: string | null,
  managerId: string | null,
  people: Person[],
): ManagerCheck {
  if (managerId === null) return { ok: true };

  const byId = new Map(people.map((p) => [p.id, p]));
  const manager = byId.get(managerId);
  if (!manager) return { ok: false, reason: "manager_required" };
  if (managerId === employeeId) return { ok: false, reason: "manager_self" };
  if (manager.status === "exited") return { ok: false, reason: "manager_not_allowed" };
  if (employeeId === null) return { ok: true };

  // Walk up from the manager. At most people.length steps, so data that already holds a loop
  // can't hang it.
  const chain: string[] = [manager.fullName];
  let current: Person | undefined = manager;
  for (let step = 0; step < people.length && current?.managerId != null; step++) {
    current = byId.get(current.managerId);
    if (!current) break;
    chain.push(current.fullName);
    if (current.id === employeeId) return { ok: false, reason: "manager_loop", chain };
  }
  return { ok: true };
}

/**
 * The person who must become a Manager when `managerId` is chosen as someone's manager: an Employee
 * who has not exited. Null for No manager, an unknown id, an Exited person, or someone who is
 * already a Manager or HR Admin (006 Story 10 check 9; ER-1 red line of 5 Dec 2026).
 */
export function managerToPromote(managerId: string | null, people: Person[]): Person | null {
  if (managerId === null) return null;
  const manager = people.find((p) => p.id === managerId);
  if (!manager || manager.status === "exited" || manager.role !== "employee") return null;
  return manager;
}

/**
 * The one place that says who counts as a direct report (amendment B3; data-model.md "Who counts
 * as a direct report"): a person whose `managerId` is `personId` and whose status is not Exited.
 * Callers pass this count to `checkRoleChange` and `checkExit`.
 */
export function countDirectReports(personId: string, people: Person[]): number {
  return people.filter((p) => p.managerId === personId && p.status !== "exited").length;
}

/** A role can't change to Employee while anyone reports to the person. */
export function checkRoleChange(newRole: Role, directReportCount: number): RoleChangeCheck {
  if (newRole === "employee" && directReportCount > 0) {
    return { ok: false, reason: "role_has_reports", count: directReportCount };
  }
  return { ok: true };
}

/** A person can be exited once, and only when nobody reports to them. */
export function checkExit(status: EmployeeStatus, directReportCount: number): ExitCheck {
  if (status === "exited") {
    return { ok: false, reason: "already_exited", count: directReportCount };
  }
  if (directReportCount > 0) {
    return { ok: false, reason: "exit_has_reports", count: directReportCount };
  }
  return { ok: true };
}
