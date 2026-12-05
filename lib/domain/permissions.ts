// can(user, action, target): the one permission rule (contracts/permissions.md, PRD §5).
// Pure: no database, no clock, no network. The caller fills in the target's ids.

import {
  ACTIONS,
  type Action,
  type CurrentUser,
  type OnboardingTaskTarget,
  type SectionId,
  type Target,
} from "@/lib/types";

/** The facts about the signed-in person that the rule reads. */
export type PermissionUser = Pick<CurrentUser, "id" | "role" | "status" | "directReportCount">;

const KNOWN_ACTIONS: readonly string[] = ACTIONS;

/**
 * The public actions (006 Story 12 check 18; PRD §5 sign-in): the sign-in page and its list,
 * signing in, signing out, Reset demo data and the status page. Anyone may do them, on no record.
 */
export const PUBLIC_ACTIONS: readonly Action[] = ["sign_in.view", "session.start", "session.end", "demo.reset", "status.read"];

/**
 * `user` is null for a visitor who is not signed in: they may do the public actions and nothing
 * else.
 */
export function can(user: PermissionUser | null, action: Action, target: Target): boolean {
  // 0. A visitor: only the public actions, on no record.
  if (user === null) return PUBLIC_ACTIONS.includes(action) && target.kind === "none";

  // 1. An Exited person has no rights at all (FR-012).
  if (user.status === "exited") return false;

  // 2. An action not in the list is refused.
  if (!KNOWN_ACTIONS.includes(action)) return false;

  // 3. The rule for that action decides. A target of the wrong kind is refused.
  switch (action) {
    // The public actions: the same for everyone signed in as for a visitor.
    case "sign_in.view":
    case "session.start":
    case "session.end":
    case "demo.reset":
    case "status.read":
      return target.kind === "none";

    case "employee.create":
    case "leave.configure":
    case "activity_log.view":
      return target.kind === "none" && user.role === "hr_admin";

    case "employee.edit":
    case "employee.exit":
    // Move all of a person's direct reports to one new manager before an exit (006 Story 10, ER-4).
    case "employee.move_reports":
      return target.kind === "employee" && user.role === "hr_admin";

    // People (002). The directory and every profile are open to all roles (ER-2, ER-3).
    case "employee.list":
      return target.kind === "none";
    case "employee.view":
      return target.kind === "employee";

    // Phone and emergency contact: HR Admin anyone; everyone else self only. A Manager does not
    // see a direct report's.
    case "employee.view_contact":
      if (target.kind !== "employee") return false;
      return user.role === "hr_admin" || isSelf(user, target);

    // Working or On leave for the target's direct reports: HR Admin anyone's team; a Manager only
    // their own team (the target is themselves); an Employee never.
    case "employee.view_team_today":
      if (target.kind !== "employee") return false;
      if (user.role === "hr_admin") return true;
      return user.role === "manager" && isSelf(user, target);

    // Self only, for every role.
    case "employee.edit_own_contact":
    case "leave.apply":
      return target.kind === "employee" && isSelf(user, target);
    // Own leave for every role; an HR Admin also cancels anyone's, as the person could (006 Story 10
    // check 6; LV-6 and §5 red lines of 5 Dec 2026). The rule in decideCancel is the same for both.
    // Ending leave in progress early (006 Story 10 check 13; LV-6 red line of 5 Dec 2026) follows
    // cancel: the person, or an HR Admin for anyone.
    case "leave.cancel":
    case "leave.end_early":
      return target.kind === "leave_request" && (isSelf(user, target) || user.role === "hr_admin");

    // HR records leave for someone, approved at once (006 Story 10 check 6; LV-6 red line of
    // 5 Dec 2026). Never her own: nobody approves their own leave, so she applies instead.
    case "leave.record":
      return target.kind === "employee" && user.role === "hr_admin" && !isSelf(user, target);

    case "leave.approve":
    case "leave.reject":
    // Undo an approval (006 Story 10 check 1; LV-5 red line of 5 Dec 2026): who may approve may ask.
    // decideUndoApprove then lets only the one who approved it, before the leave starts.
    case "leave.undo_approve":
      if (target.kind !== "leave_request") return false;
      // Self-approval is refused before the role is checked, so it holds for HR Admins too
      // (FR-011, LV-5).
      if (isSelf(user, target)) return false;
      if (user.role === "hr_admin") return true;
      return user.role === "manager" && isDirectReport(user, target);

    case "leave.view":
      if (target.kind !== "employee") return false;
      if (user.role === "hr_admin") return true;
      if (user.role === "manager") return isSelf(user, target) || isDirectReport(user, target);
      return isSelf(user, target);

    // Open the list of requests waiting for a decision (003, LV-5). Which rows it holds is decided
    // per row by leave.approve.
    case "leave.list_pending":
      return target.kind === "none" && (user.role === "hr_admin" || user.role === "manager");

    case "onboarding.complete_task":
      return target.kind === "onboarding_task" && canCompleteTask(user, target);

    // Reopen a done task (006 Story 12 check 17; owner, 5 Dec 2026): an HR Admin any task, anyone
    // else as for marking it. "Only the person who marked it, or HR" is decideReopenTask's rule.
    case "onboarding.reopen_task":
      return target.kind === "onboarding_task" && (user.role === "hr_admin" || canCompleteTask(user, target));

    // Onboarding and oversight (004, contracts/permissions.md "New actions").
    // Open the list of new hires. Which rows it holds is decided per row by onboarding.view.
    case "onboarding.list":
      return target.kind === "none" && (user.role === "hr_admin" || user.role === "manager");

    // One person's checklist: same shape as leave.view. The target's status is not read.
    case "onboarding.view":
      if (target.kind !== "employee") return false;
      if (user.role === "hr_admin") return true;
      if (user.role === "manager") return isSelf(user, target) || isDirectReport(user, target);
      return isSelf(user, target);

    // Open "My tasks". Which rows it holds is decided per row by onboarding.complete_task.
    case "onboarding.list_my_tasks":
      return target.kind === "none";

    // Open "Off this week". Which rows it holds is decided per row by leave.view_off_week.
    case "leave.list_off_week":
      return target.kind === "none" && (user.role === "hr_admin" || user.role === "manager");

    // One person in "Off this week": HR Admin anyone, themselves included; a Manager direct reports
    // only, never themselves; an Employee never.
    case "leave.view_off_week":
      if (target.kind !== "employee") return false;
      if (user.role === "hr_admin") return true;
      return user.role === "manager" && isDirectReport(user, target);

    // HR's part of Home: onboarding in progress.
    case "home.view_company":
      return target.kind === "none" && user.role === "hr_admin";

    // HR assistant (005, contracts/permissions.md "New actions"): ask, and read the leave policy and
    // the holiday list for the asker. Every role; none of the three opens anything about a person.
    case "assistant.ask":
    case "assistant.read_policy":
    case "assistant.read_holidays":
      return target.kind === "none";

    case "section.view":
      return target.kind === "section" && canViewSection(user, target.section);

    default:
      return false;
  }
}

type PersonTarget = { employeeId: string; managerId: string | null };

/** The target is the user's own record or request. */
function isSelf(user: PermissionUser, target: PersonTarget): boolean {
  return target.employeeId === user.id;
}

/** The target's manager is the user. Never looked up: the caller fills in managerId. */
function isDirectReport(user: PermissionUser, target: PersonTarget): boolean {
  return target.managerId === user.id;
}

/** onboarding.complete_task: first match wins. */
function canCompleteTask(
  user: PermissionUser,
  task: OnboardingTaskTarget,
): boolean {
  // 1. The new hire's own tasks, for any role.
  if (task.owner === "new_hire" && isSelf(user, task)) return true;
  // 2. HR and IT tasks, for an HR Admin.
  if ((task.owner === "hr" || task.owner === "it") && user.role === "hr_admin") return true;
  // 3. Manager tasks of the user's own joiners, for a Manager or an HR Admin.
  if (
    task.owner === "manager" &&
    isDirectReport(user, task) &&
    (user.role === "manager" || user.role === "hr_admin")
  ) {
    return true;
  }
  // 4. Manager tasks of a new hire with no manager, for an HR Admin (004 spec Clarifications, Q2).
  // No "never self" exception.
  if (task.owner === "manager" && task.managerId === null && user.role === "hr_admin") return true;
  // 5. Otherwise no.
  return false;
}

/** At least one direct report. Anything but a whole number above 0 counts as none. */
function hasDirectReports(user: PermissionUser): boolean {
  return Number.isInteger(user.directReportCount) && user.directReportCount > 0;
}

/** The section.view table (FR-007). */
function canViewSection(user: PermissionUser, section: SectionId): boolean {
  switch (section) {
    case "home":
    case "people":
    case "my_leave":
    case "assistant":
      return true;
    case "approvals":
      return user.role === "hr_admin" || user.role === "manager";
    case "leave_settings":
    case "activity_log":
      return user.role === "hr_admin";
    // My team (006 Story 8, R-1): a person with at least one direct report, who sees the team facts
    // their own profile already shows them (employee.view_team_today: HR Admin or Manager). An
    // Employee with reports left from old data (B6) does not get it.
    case "my_team":
      return (user.role === "hr_admin" || user.role === "manager") && hasDirectReports(user);
    case "onboarding":
      return (
        user.role === "hr_admin" ||
        user.role === "manager" ||
        (user.role === "employee" && user.status === "onboarding")
      );
    default:
      return false;
  }
}
