import "server-only";
import { sql } from "./db";
import type { CurrentUser, EmployeeStatus, Role } from "@/lib/types";

// Every other data function takes a grant from the guard (research.md section 3).
// These two, and the database ping, are the only functions that take no grant:
// - listDemoUsers: the sign-in list, shown before anyone is signed in.
// - getSessionUser: the session lookup the guard itself uses.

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
