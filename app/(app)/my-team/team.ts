import "server-only";
import { assertGrant, authorize, employeeTarget, type Grant } from "@/lib/auth/guard";
import { listTeamNextLeave } from "@/lib/data/leave";
import { getProfile, listReportsOnLeave } from "@/lib/data/people";
import type { EmployeeStatus } from "@/lib/types";

// My team (006 Story 8 check 1, R-1): the asker's own direct reports, each Working or On leave today.
// It reads what the asker's own profile already shows them, with the same two reads and the same
// grants as /people/[id]: getProfile (employee.view) for the reports, then listReportsOnLeave
// (employee.view_team_today) for who is on leave today, and with that grant listTeamNextLeave for
// each report's next approved or waiting leave (006 Story 10 check 1; Story 11 check 4).

export type TeamMember = {
  id: string;
  fullName: string;
  jobTitle: string;
  /** Onboarding or Active, from the profile's own direct reports read (006 Story 11, T152). */
  status: EmployeeStatus;
  today: "working" | "on_leave";
  /** The join date while it is still ahead ("Starts Mon 14 Dec"), else null. */
  startsOn: string | null;
  /**
   * Their next approved or waiting leave that has not ended, or null (006 Story 10 check 1). `waiting`
   * is true while it waits for a decision (006 Story 11 check 4).
   */
  nextLeave: { startDate: string; endDate: string; halfDay: boolean; waiting: boolean } | null;
};

/**
 * The asker's own direct reports, in the profile's order, each with Working or On leave today.
 * Takes only a grant for section.view my_team: the asker is the grant's user, so no other person's
 * team can be asked for. `today` is a calendar date written YYYY-MM-DD.
 */
export async function readMyTeam(grant: Grant, today: string): Promise<TeamMember[]> {
  assertGrant(grant, "section.view");
  if (grant.target.kind !== "section" || grant.target.section !== "my_team") {
    throw new Error(`A grant for "${grant.target.kind}" was used where My team is needed.`);
  }

  // The asker's own record, made by the guard, as on their own profile.
  const target = await employeeTarget(grant.user.id);
  if (!target) return [];

  const viewGate = await authorize("employee.view", target);
  if (!viewGate.ok) return [];
  const person = await getProfile(viewGate.grant);
  if (!person || person.directReports.length === 0) return [];

  const teamGate = await authorize("employee.view_team_today", target);
  if (!teamGate.ok) return [];
  const onLeave = new Set(await listReportsOnLeave(teamGate.grant, today));
  // Next leave, approved or waiting: the same grant, the same reports (their leave the asker may
  // already see, leave.view).
  const next = new Map((await listTeamNextLeave(teamGate.grant, today)).map((row) => [row.employeeId, row]));

  return person.directReports.map((report) => {
    const leave = next.get(report.id);
    return {
      id: report.id,
      fullName: report.fullName,
      jobTitle: report.jobTitle,
      status: report.status,
      today: onLeave.has(report.id) ? "on_leave" : "working",
      startsOn: report.joinDate && report.joinDate > today ? report.joinDate : null,
      nextLeave: leave
        ? { startDate: leave.startDate, endDate: leave.endDate, halfDay: leave.halfDay, waiting: leave.waiting }
        : null,
    };
  });
}
