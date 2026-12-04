import "server-only";
import { sql } from "./db";
import type { EmployeeStatus } from "@/lib/types";

// The fifth grant-free read (003 research.md section 2; the other four are listed at the top of
// lib/data/employees.ts). can() needs these facts before any grant exists, so it takes no grant.
// For the guard only: it is called only by leaveRequestTarget() in lib/auth/guard.ts, after
// requireUser(). No other file may import it.

type LeaveRequestFacts = {
  requestId: string;
  employeeId: string;
  managerId: string | null;
  requesterStatus: EmployeeStatus;
};

/**
 * The facts the guard needs about a leave request: its id, who asked, that person's manager as of
 * now, and that person's status, so an Exited requester's request has no manager (003
 * contracts/permissions.md, "Exited people", amendment C3). Null if there is no such request.
 */
export async function getLeaveRequestFacts(id: string): Promise<LeaveRequestFacts | null> {
  const rows = await sql<LeaveRequestFacts[]>`
    select
      r.id as "requestId",
      r.employee_id as "employeeId",
      e.manager_id as "managerId",
      e.status as "requesterStatus"
    from leave_requests r
    join employees e on e.id = r.employee_id
    where r.id = ${id}
  `;
  return rows[0] ?? null;
}
