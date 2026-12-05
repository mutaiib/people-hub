// Shared types. Enums come from data-model.md; user, action and target from contracts/permissions.md.

export type Role = "hr_admin" | "manager" | "employee";

export type EmployeeStatus = "onboarding" | "active" | "exited";

export type LeaveRequestStatus = "pending" | "approved" | "rejected" | "cancelled";

export type OnboardingOwner = "hr" | "it" | "manager" | "new_hire";

export type SectionId =
  | "home"
  | "people"
  | "my_team"
  | "my_leave"
  | "approvals"
  | "leave_settings"
  | "onboarding"
  | "activity_log"
  | "assistant";

/** The signed-in person. */
export type CurrentUser = {
  id: string;
  fullName: string;
  role: Role;
  status: EmployeeStatus;
  managerId: string | null;
  /**
   * How many people report to them now, not counting anyone who has exited (B3). Read with the
   * session, so can() can show My team only to a person with a team (006 Story 8).
   */
  directReportCount: number;
};

export const ACTIONS = [
  "employee.create",
  "employee.edit",
  "employee.exit",
  "employee.move_reports",
  "employee.list",
  "employee.view",
  "employee.view_contact",
  "employee.view_team_today",
  "employee.edit_own_contact",
  "leave.apply",
  "leave.cancel",
  "leave.undo_approve",
  "leave.end_early",
  "leave.record",
  "leave.approve",
  "leave.reject",
  "leave.view",
  "leave.list_pending",
  "leave.configure",
  "onboarding.complete_task",
  "onboarding.reopen_task",
  "onboarding.list",
  "onboarding.view",
  "onboarding.list_my_tasks",
  "leave.list_off_week",
  "leave.view_off_week",
  "home.view_company",
  "assistant.ask",
  "assistant.read_policy",
  "assistant.read_holidays",
  "activity_log.view",
  "section.view",
  // The public actions (006 Story 12 check 18): open to anyone, signed in or not, and still asked of
  // can() like every other action.
  "sign_in.view",
  "session.start",
  "session.end",
  "demo.reset",
  "status.read",
] as const;

export type Action = (typeof ACTIONS)[number];

/** What someone wants to act on. The caller fills in the ids. */
export type Target =
  | { kind: "none" }
  | { kind: "section"; section: SectionId }
  | { kind: "employee"; employeeId: string; managerId: string | null }
  /** `employeeId` is who asked; `managerId` is their manager. */
  | { kind: "leave_request"; requestId: string; employeeId: string; managerId: string | null }
  /** `employeeId` is the new hire; `managerId` is their manager. */
  | { kind: "onboarding_task"; taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null };

export type OnboardingTaskTarget = Extract<Target, { kind: "onboarding_task" }>;
