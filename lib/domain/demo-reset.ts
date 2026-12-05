// Reset demo data (006 Story 9 check 1; PRD §5 sign-in line added 5 Dec 2026): who the log row
// names, what it records, and whether a reset may run now.
// Pure: the caller passes the sample data and the seconds since the last reset, read from the
// database's own clock so the answer is the same on every server.

import type { LogEntry } from "@/lib/domain/change-log";
import type { Company } from "@/lib/seed/generate";

/** A second reset waits this long after the last one. */
export const RESET_WAIT_SECONDS = 60;

/** The activity_log action of a reset. The database check looks for this. */
export const RESET_ACTION = "demo.reset";

export type ResetWait = { ok: true } | { ok: false; waitSeconds: number };

/**
 * Allows a reset when there has never been one, or the last was at least 60 seconds ago.
 * Otherwise says how many whole seconds are left (1 to 60). A time that is not a real number, or a
 * last reset that looks later than now, is refused with the full wait.
 */
export function checkResetWait(secondsSinceLast: number | null): ResetWait {
  if (secondsSinceLast === null) return { ok: true };
  if (!Number.isFinite(secondsSinceLast) || secondsSinceLast < 0) {
    return { ok: false, waitSeconds: RESET_WAIT_SECONDS };
  }
  if (secondsSinceLast >= RESET_WAIT_SECONDS) return { ok: true };
  return { ok: false, waitSeconds: Math.max(1, Math.ceil(RESET_WAIT_SECONDS - secondsSinceLast)) };
}

/** The one activity_log row a reset writes: what was put back. */
export function resetLogEntry(company: Company): LogEntry {
  return {
    action: "demo.reset",
    entityType: "demo_data",
    entityId: "sample",
    before: null,
    after: {
      people: company.employees.length,
      leave_requests: company.leave_requests.length,
      checklist_tasks: company.onboarding_tasks.filter((task) => task.employee_id !== null).length,
    },
  };
}

/**
 * The log row's stored actor: the sample HR Admin first on the sign-in list. The column needs a
 * person who exists after the reset, but anyone may reset, signed in or not, so this is only a
 * placeholder: the log names no one for a reset (006 Story 12 check 16).
 */
export function resetActorId(company: Company): string {
  const [first] = company.employees
    .filter((e) => e.role === "hr_admin" && e.demo_login_order !== null)
    .sort((a, b) => (a.demo_login_order ?? 0) - (b.demo_login_order ?? 0));
  if (!first) throw new Error("The sample data has no HR Admin on the sign-in list.");
  return first.id;
}
