import "server-only";
import { sql } from "./db";

// The fifth grant-free read (003 research.md section 2; the other four are listed at the top of
// lib/data/employees.ts). can() needs these facts before any grant exists, so it takes no grant.
// For the guard only: it is called only by leaveRequestTarget() in lib/auth/guard.ts, after
// requireUser(). No other file may import it.

type LeaveRequestFacts = { requestId: string; employeeId: string; managerId: string | null };

/**
 * The three facts can() needs about a leave request: its id, who asked, and that person's manager
 * as of now. Null if there is no such request.
 */
export async function getLeaveRequestFacts(id: string): Promise<LeaveRequestFacts | null> {
  const rows = await sql<LeaveRequestFacts[]>`
    select
      r.id as "requestId",
      r.employee_id as "employeeId",
      e.manager_id as "managerId"
    from leave_requests r
    join employees e on e.id = r.employee_id
    where r.id = ${id}
  `;
  return rows[0] ?? null;
}
