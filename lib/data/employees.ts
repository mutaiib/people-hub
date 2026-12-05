import "server-only";
import { assertPublicGrant, type PublicGrant } from "@/lib/auth/guard";
import { sql } from "./db";
import { arrangeSignInList } from "@/lib/domain/sign-in";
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
  /** Added by HR in the app, not seeded: shown under its own heading (006 Story 8 check 7). */
  addedInApp: boolean;
};

type SignInRow = Omit<DemoUser, "addedInApp"> & { demoLoginOrder: number | null; addedAt: string | null; createdAt: string | null };

/**
 * The people on the sign-in list: the seeded people in their set order, then the people added in
 * the app, newest first (PRD §5 sign-in, line added 5 Dec 2026). A person was added in the app when
 * their add wrote an `employee.create` row to the activity log in the same transaction as their
 * record (006 Story 12 check 15). The seed's history rows are dated before it loads the people, so
 * seeded new hires are not counted (arrangeSignInList compares the two moments).
 * Exited people never appear.
 */
export async function listDemoUsers(grant: PublicGrant): Promise<DemoUser[]> {
  // The sign-in page and Sign in read it; both asked can() first (006 Story 12 check 14).
  assertPublicGrant(grant, "sign_in.view", "session.start");
  const rows = await sql<SignInRow[]>`
    with added as (
      select
        entity_id,
        min(created_at) as added_at
      from activity_log
      where action = 'employee.create'
        and entity_type = 'employee'
      group by entity_id
    )
    select
      e.id,
      e.full_name as "fullName",
      e.role,
      e.status,
      e.demo_login_note as "demoLoginNote",
      e.demo_login_order as "demoLoginOrder",
      to_char(added.added_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "addedAt",
      to_char(e.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt"
    from employees e
    left join added on added.entity_id = e.id::text
    where e.status <> 'exited'
      and (e.demo_login_order is not null or added.added_at is not null)
  `;
  return arrangeSignInList(rows).map((row) => ({
    id: row.id,
    fullName: row.fullName,
    role: row.role,
    status: row.status,
    demoLoginNote: row.demoLoginNote,
    addedInApp: row.addedInApp,
  }));
}

/**
 * The person with this id, or null if there is none. The caller decides what an Exited person may do.
 * directReportCount counts the people who report to them and have not exited (B3), the same people
 * the profile lists (006 Story 8).
 */
export async function getSessionUser(id: string): Promise<CurrentUser | null> {
  const rows = await sql<(Omit<CurrentUser, "directReportCount"> & { directReportCount: number | string })[]>`
    select
      e.id,
      e.full_name as "fullName",
      e.role,
      e.status,
      e.manager_id as "managerId",
      (
        select count(*)::int
        from employees r
        where r.manager_id = e.id
          and r.status <> 'exited'
      ) as "directReportCount"
    from employees e
    where e.id = ${id}
  `;
  const row = rows[0];
  if (!row) return null;
  // The driver may give a count as text; the rule needs a number.
  return { ...row, directReportCount: Number(row.directReportCount) };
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
