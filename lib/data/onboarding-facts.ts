import "server-only";
import { sql } from "./db";
import type { EmployeeStatus, OnboardingOwner } from "@/lib/types";

// The sixth grant-free read (004 research.md section 2; the other five are listed at the top of
// lib/data/employees.ts). can() needs these facts before any grant exists, so it takes no grant.
// For the guard only: it is called only by onboardingTaskTarget() in lib/auth/guard.ts, after
// requireUser(). No other file may import it.

type OnboardingTaskFacts = {
  taskId: string;
  owner: OnboardingOwner;
  employeeId: string;
  managerId: string | null;
  hireStatus: EmployeeStatus;
};

/**
 * The facts the guard needs about one checklist task: its id, who owns it, the new hire, the new
 * hire's manager as stored now, whatever their status, and that status. The guard takes the
 * manager out of the target when the new hire is Exited (004 contracts/permissions.md, "Exited
 * people", amendment E2). Null if there is no such task, or the row is a template row (no
 * employee_id).
 */
export async function getOnboardingTaskFacts(id: string): Promise<OnboardingTaskFacts | null> {
  const rows = await sql<OnboardingTaskFacts[]>`
    select
      t.id as "taskId",
      t.owner,
      t.employee_id as "employeeId",
      e.manager_id as "managerId",
      e.status as "hireStatus"
    from onboarding_tasks t
    join employees e on e.id = t.employee_id
    where t.id = ${id}
      and t.employee_id is not null
  `;
  return rows[0] ?? null;
}
