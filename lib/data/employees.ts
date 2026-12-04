import "server-only";
import { sql } from "./db";
import type { CurrentUser, EmployeeStatus, Role } from "@/lib/types";

// Every other data function takes a grant from the guard (research.md section 3).
// These six are the only functions that take no grant, and the list stays at six
// (002 research.md section 2; 003 research.md section 2; 004 research.md section 2):
// - listDemoUsers: the sign-in list, shown before anyone is signed in.
// - getSessionUser: the session lookup the guard itself uses.
// - getEmployeeFacts: whose record it is, who their manager is, and their status. For the guard
//   only: it is called only by employeeTarget() in lib/auth/guard.ts, after requireUser().
// - getLeaveRequestFacts (lib/data/leave-facts.ts): whose request it is and who their manager is.
//   For the guard only: it is called only by leaveRequestTarget() in lib/auth/guard.ts, after
//   requireUser().
// - getOnboardingTaskFacts (lib/data/onboarding-facts.ts): which task it is, who owns it, the new
//   hire and their manager, and their status. For the guard only: it is called only by
//   onboardingTaskTarget() in lib/auth/guard.ts, after requireUser().
// - the database ping.

type DemoUser = {
  id: string;
  fullName: string;
  role: Role;
  status: EmployeeStatus;
  demoLoginNote: string | null;
};

/** The people on the sign-in list, in their set order. Exited people never appear. */
export async function listDemoUsers(): Promise<DemoUser[]> {
  return sql<DemoUser[]>`
    select
      id,
      full_name as "fullName",
      role,
      status,
      demo_login_note as "demoLoginNote"
    from employees
    where demo_login_order is not null
      and status <> 'exited'
    order by demo_login_order
  `;
}

/** The person with this id, or null if there is none. The caller decides what an Exited person may do. */
export async function getSessionUser(id: string): Promise<CurrentUser | null> {
  const rows = await sql<CurrentUser[]>`
    select
      id,
      full_name as "fullName",
      role,
      status,
      manager_id as "managerId"
    from employees
    where id = ${id}
  `;
  return rows[0] ?? null;
}

type EmployeeFacts = { id: string; managerId: string | null; status: EmployeeStatus };

/**
 * The facts the guard needs about a person: their id, their manager's id, and their status (an
 * Exited person is no one's direct report: 003 contracts/permissions.md, "Exited people"). Null if
 * there is no such person. For the guard only (002 research.md section 2).
 */
export async function getEmployeeFacts(id: string): Promise<EmployeeFacts | null> {
  const rows = await sql<EmployeeFacts[]>`
    select
      id,
      manager_id as "managerId",
      status
    from employees
    where id = ${id}
  `;
  return rows[0] ?? null;
}
