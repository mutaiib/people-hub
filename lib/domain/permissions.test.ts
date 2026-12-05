import { describe, expect, it } from "vitest";
import { can } from "@/lib/domain/permissions";
import {
  ACTIONS,
  type Action,
  type CurrentUser,
  type EmployeeStatus,
  type OnboardingOwner,
  type Role,
  type SectionId,
  type Target,
} from "@/lib/types";

// can(user, action, target): contracts/permissions.md.

const ROLES: Role[] = ["hr_admin", "manager", "employee"];

// Contract order (contracts/permissions.md, section.view table).
const SECTIONS: SectionId[] = [
  "home",
  "people",
  "my_team",
  "my_leave",
  "approvals",
  "leave_settings",
  "onboarding",
  "activity_log",
  "assistant",
];

// The signed-in person in every test, and the people around them.
const ME = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const MY_MANAGER = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d01";
const DIRECT_REPORT = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d02"; // reports to ME
const INDIRECT_REPORT = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d03"; // reports to DIRECT_REPORT
const SOMEONE_ELSE = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d04"; // reports to OTHER_MANAGER
const OTHER_MANAGER = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d05";
const NO_MANAGER_PERSON = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d07"; // has no manager (004)
// The id of the leave request in every leave_request target. can() does not read it.
const REQUEST_ID = "7a2b3c4d-5e6f-4a7b-9c8d-0e1f2a3b4c01";
// The id of the task in every onboarding_task target (004). can() does not read it.
const TASK_ID = "8b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01";

function user(
  role: Role,
  status: EmployeeStatus,
  managerId: string | null = null,
  directReportCount = 0,
): CurrentUser {
  return {
    id: ME,
    fullName: "Test Person",
    role,
    status,
    managerId,
    directReportCount,
  };
}

// Every cell of the section.view table, for Active users.
// The Employee "onboarding" cell is "Only while their status is onboarding", so it is "no" here;
// the onboarding case has its own test below.
const SECTION_VIEW_TABLE: [SectionId, Role, boolean][] = [
  ["home", "hr_admin", true],
  ["home", "manager", true],
  ["home", "employee", true],
  ["people", "hr_admin", true],
  ["people", "manager", true],
  ["people", "employee", true],
  // My team (006 Story 8): no direct reports here, so no one sees it. The cases with reports are below.
  ["my_team", "hr_admin", false],
  ["my_team", "manager", false],
  ["my_team", "employee", false],
  ["my_leave", "hr_admin", true],
  ["my_leave", "manager", true],
  ["my_leave", "employee", true],
  ["approvals", "hr_admin", true],
  ["approvals", "manager", true],
  ["approvals", "employee", false],
  ["leave_settings", "hr_admin", true],
  ["leave_settings", "manager", false],
  ["leave_settings", "employee", false],
  ["onboarding", "hr_admin", true],
  ["onboarding", "manager", true],
  ["onboarding", "employee", false],
  ["activity_log", "hr_admin", true],
  ["activity_log", "manager", false],
  ["activity_log", "employee", false],
  ["assistant", "hr_admin", true],
  ["assistant", "manager", true],
  ["assistant", "employee", true],
];

describe("can: section.view", () => {
  it.each(SECTION_VIEW_TABLE)("%s, active %s → %s", (section, role, expected) => {
    expect(can(user(role, "active"), "section.view", { kind: "section", section })).toBe(expected);
  });

  it("lets an Employee who is onboarding view onboarding", () => {
    expect(
      can(user("employee", "onboarding"), "section.view", { kind: "section", section: "onboarding" }),
    ).toBe(true);
  });

  it("does not let an active Employee view onboarding", () => {
    expect(
      can(user("employee", "active"), "section.view", { kind: "section", section: "onboarding" }),
    ).toBe(false);
  });

  it.each(ROLES.flatMap((role) => SECTIONS.map((section) => [role, section] as const)))(
    "refuses an Exited %s every section: %s",
    (role, section) => {
      expect(can(user(role, "exited"), "section.view", { kind: "section", section })).toBe(false);
    },
  );
});

// My team (006 Story 8, R-1): the menu page for a person with at least one direct report. It shows
// the team facts their own profile already shows them (employee.view_team_today), so an Employee
// with reports left from old data (B6) does not get it. Exited reports are not counted: the session
// lookup counts only people who have not exited (B3).
describe("can: section.view my_team (006)", () => {
  const myTeam: Target = { kind: "section", section: "my_team" };

  it.each([
    ["hr_admin", 1],
    ["manager", 1],
    ["manager", 12],
  ] as const)("lets an active %s with %i direct reports open My team", (role, count) => {
    expect(can(user(role, "active", null, count), "section.view", myTeam)).toBe(true);
  });

  it.each(["hr_admin", "manager"] as const)("refuses an active %s with no direct reports", (role) => {
    expect(can(user(role, "active", null, 0), "section.view", myTeam)).toBe(false);
  });

  it("refuses an Employee, even one with direct reports left from old data", () => {
    expect(can(user("employee", "active", MY_MANAGER, 2), "section.view", myTeam)).toBe(false);
    expect(can(user("employee", "onboarding", MY_MANAGER, 2), "section.view", myTeam)).toBe(false);
  });

  it.each(ROLES)("refuses an Exited %s with direct reports", (role) => {
    expect(can(user(role, "exited", null, 3), "section.view", myTeam)).toBe(false);
  });

  it("refuses when the count is missing or not a whole positive number", () => {
    const base = user("manager", "active");
    const noCount: Partial<CurrentUser> = { ...base };
    delete noCount.directReportCount;
    expect(can(noCount as CurrentUser, "section.view", myTeam)).toBe(false);
    expect(can({ ...base, directReportCount: Number.NaN }, "section.view", myTeam)).toBe(false);
    expect(can({ ...base, directReportCount: -1 }, "section.view", myTeam)).toBe(false);
    expect(can({ ...base, directReportCount: "3" as unknown as number }, "section.view", myTeam)).toBe(false);
  });

  it("does not change any other section for a person with reports", () => {
    for (const [section, role, expected] of SECTION_VIEW_TABLE) {
      if (section === "my_team") continue;
      expect(can(user(role, "active", null, 4), "section.view", { kind: "section", section })).toBe(expected);
    }
  });
});

describe("can: unknown action", () => {
  it("refuses an action that is not in the list", () => {
    const unknownAction = "employee.delete" as string as Action;
    expect(can(user("hr_admin", "active"), unknownAction, { kind: "section", section: "home" })).toBe(
      false,
    );
  });
});

// ---------------------------------------------------------------------------------------------
// The "Actions" table (contracts/permissions.md, PRD §5): every action except section.view.
// ---------------------------------------------------------------------------------------------

/**
 * Who the target is, seen from the signed-in person (ME).
 * - self: ME's own record or request.
 * - direct report: someone whose manager is ME.
 * - indirect report: someone whose manager reports to ME ("someone else" in the contract).
 * - someone else: someone in another manager's team.
 * - no manager: someone who has no manager (004, onboarding.complete_task).
 * - none: the action is on no one record.
 */
type Relation =
  | "self"
  | "direct report"
  | "indirect report"
  | "someone else"
  | "no manager"
  | "none";

type TableAction = Exclude<Action, "section.view">;

/** The target kind for each action (contracts/permissions.md, "Target" column). */
const TARGET_KIND: Record<TableAction, "none" | "employee" | "leave_request" | "onboarding_task"> =
  {
    "employee.create": "none",
    "employee.edit": "employee",
    "employee.exit": "employee",
    "employee.move_reports": "employee",
    "employee.list": "none",
    "employee.view": "employee",
    "employee.view_contact": "employee",
    "employee.view_team_today": "employee",
    "employee.edit_own_contact": "employee",
    "leave.apply": "employee",
    "leave.cancel": "leave_request",
    "leave.undo_approve": "leave_request",
    "leave.end_early": "leave_request",
    "leave.record": "employee",
    "leave.approve": "leave_request",
    "leave.reject": "leave_request",
    "leave.view": "employee",
    "leave.list_pending": "none",
    "leave.configure": "none",
    "onboarding.complete_task": "onboarding_task",
    "onboarding.reopen_task": "onboarding_task",
    "onboarding.list": "none",
    "onboarding.view": "employee",
    "onboarding.list_my_tasks": "none",
    "leave.list_off_week": "none",
    "leave.view_off_week": "employee",
    "home.view_company": "none",
    "assistant.ask": "none",
    "assistant.read_policy": "none",
    "assistant.read_holidays": "none",
    "activity_log.view": "none",
    // The public actions (006 Story 12 check 18): the sign-in page, signing in and out, Reset demo
    // data and the status page. Anyone may, signed in or not.
    "sign_in.view": "none",
    "session.start": "none",
    "session.end": "none",
    "demo.reset": "none",
    "status.read": "none",
  };

/** employeeId and managerId for each relation. */
const PEOPLE: Record<Exclude<Relation, "none">, { employeeId: string; managerId: string | null }> =
  {
    self: { employeeId: ME, managerId: MY_MANAGER },
    "direct report": { employeeId: DIRECT_REPORT, managerId: ME },
    "indirect report": { employeeId: INDIRECT_REPORT, managerId: DIRECT_REPORT },
    "someone else": { employeeId: SOMEONE_ELSE, managerId: OTHER_MANAGER },
    "no manager": { employeeId: NO_MANAGER_PERSON, managerId: null },
  };

function target(action: TableAction, relation: Relation, owner?: OnboardingOwner): Target {
  const kind = TARGET_KIND[action];
  if (kind === "none") {
    if (relation !== "none") throw new Error(`${action} takes no target, got ${relation}`);
    return { kind: "none" };
  }
  if (relation === "none") throw new Error(`${action} needs a target`);
  const ids = PEOPLE[relation];
  if (kind === "onboarding_task") {
    if (!owner) throw new Error(`${action} needs a task owner`);
    return { kind, taskId: TASK_ID, owner, ...ids };
  }
  if (kind === "leave_request") return { kind, requestId: REQUEST_ID, ...ids };
  return { kind, ...ids };
}

/** [action, role, relation, expected, task owner (onboarding.complete_task only)] */
type Row = [TableAction, Role, Relation, boolean, OnboardingOwner?];

const ACTIONS_TABLE: Row[] = [
  // employee.create: HR Admin Yes, Manager No, Employee No.
  ["employee.create", "hr_admin", "none", true],
  ["employee.create", "manager", "none", false],
  ["employee.create", "employee", "none", false],

  // employee.edit: HR Admin Yes, Manager No, Employee No.
  ["employee.edit", "hr_admin", "self", true],
  ["employee.edit", "hr_admin", "direct report", true],
  ["employee.edit", "hr_admin", "indirect report", true],
  ["employee.edit", "hr_admin", "someone else", true],
  ["employee.edit", "manager", "self", false],
  ["employee.edit", "manager", "direct report", false],
  ["employee.edit", "manager", "indirect report", false],
  ["employee.edit", "manager", "someone else", false],
  ["employee.edit", "employee", "self", false],
  ["employee.edit", "employee", "direct report", false],
  ["employee.edit", "employee", "indirect report", false],
  ["employee.edit", "employee", "someone else", false],

  // employee.exit: HR Admin Yes, Manager No, Employee No.
  ["employee.exit", "hr_admin", "self", true],
  ["employee.exit", "hr_admin", "direct report", true],
  ["employee.exit", "hr_admin", "indirect report", true],
  ["employee.exit", "hr_admin", "someone else", true],
  ["employee.exit", "manager", "self", false],
  ["employee.exit", "manager", "direct report", false],
  ["employee.exit", "manager", "indirect report", false],
  ["employee.exit", "manager", "someone else", false],
  ["employee.exit", "employee", "self", false],
  ["employee.exit", "employee", "direct report", false],
  ["employee.exit", "employee", "indirect report", false],
  ["employee.exit", "employee", "someone else", false],

  // employee.move_reports (006 Story 10 check 7, ER-4 red line of 5 Dec 2026): move all of a
  // person's direct reports to one new manager. HR Admin Yes, Manager No, Employee No.
  ["employee.move_reports", "hr_admin", "self", true],
  ["employee.move_reports", "hr_admin", "direct report", true],
  ["employee.move_reports", "hr_admin", "indirect report", true],
  ["employee.move_reports", "hr_admin", "someone else", true],
  ["employee.move_reports", "manager", "self", false],
  ["employee.move_reports", "manager", "direct report", false],
  ["employee.move_reports", "manager", "indirect report", false],
  ["employee.move_reports", "manager", "someone else", false],
  ["employee.move_reports", "employee", "self", false],
  ["employee.move_reports", "employee", "direct report", false],
  ["employee.move_reports", "employee", "indirect report", false],
  ["employee.move_reports", "employee", "someone else", false],

  // employee.list (002): HR Admin Yes, Manager Yes, Employee Yes.
  ["employee.list", "hr_admin", "none", true],
  ["employee.list", "manager", "none", true],
  ["employee.list", "employee", "none", true],

  // employee.view (002): Anyone, for every role.
  ["employee.view", "hr_admin", "self", true],
  ["employee.view", "hr_admin", "direct report", true],
  ["employee.view", "hr_admin", "indirect report", true],
  ["employee.view", "hr_admin", "someone else", true],
  ["employee.view", "manager", "self", true],
  ["employee.view", "manager", "direct report", true],
  ["employee.view", "manager", "indirect report", true],
  ["employee.view", "manager", "someone else", true],
  ["employee.view", "employee", "self", true],
  ["employee.view", "employee", "direct report", true],
  ["employee.view", "employee", "indirect report", true],
  ["employee.view", "employee", "someone else", true],

  // employee.view_contact (002): HR Admin Anyone; Manager Self only; Employee Self only.
  ["employee.view_contact", "hr_admin", "self", true],
  ["employee.view_contact", "hr_admin", "direct report", true],
  ["employee.view_contact", "hr_admin", "indirect report", true],
  ["employee.view_contact", "hr_admin", "someone else", true],
  ["employee.view_contact", "manager", "self", true],
  ["employee.view_contact", "manager", "direct report", false],
  ["employee.view_contact", "manager", "indirect report", false],
  ["employee.view_contact", "manager", "someone else", false],
  ["employee.view_contact", "employee", "self", true],
  ["employee.view_contact", "employee", "direct report", false], // role decides, not the tree
  ["employee.view_contact", "employee", "indirect report", false],
  ["employee.view_contact", "employee", "someone else", false],

  // employee.view_team_today (002): the target is the person whose team is shown.
  // HR Admin Anyone's team; Manager Own team only; Employee No.
  ["employee.view_team_today", "hr_admin", "self", true],
  ["employee.view_team_today", "hr_admin", "direct report", true],
  ["employee.view_team_today", "hr_admin", "indirect report", true],
  ["employee.view_team_today", "hr_admin", "someone else", true],
  ["employee.view_team_today", "manager", "self", true],
  ["employee.view_team_today", "manager", "direct report", false],
  ["employee.view_team_today", "manager", "indirect report", false],
  ["employee.view_team_today", "manager", "someone else", false],
  ["employee.view_team_today", "employee", "self", false],
  ["employee.view_team_today", "employee", "direct report", false],
  ["employee.view_team_today", "employee", "indirect report", false],
  ["employee.view_team_today", "employee", "someone else", false],

  // employee.edit_own_contact (002): Self only, for every role.
  ["employee.edit_own_contact", "hr_admin", "self", true],
  ["employee.edit_own_contact", "hr_admin", "direct report", false],
  ["employee.edit_own_contact", "hr_admin", "indirect report", false],
  ["employee.edit_own_contact", "hr_admin", "someone else", false],
  ["employee.edit_own_contact", "manager", "self", true],
  ["employee.edit_own_contact", "manager", "direct report", false],
  ["employee.edit_own_contact", "manager", "indirect report", false],
  ["employee.edit_own_contact", "manager", "someone else", false],
  ["employee.edit_own_contact", "employee", "self", true],
  ["employee.edit_own_contact", "employee", "direct report", false],
  ["employee.edit_own_contact", "employee", "indirect report", false],
  ["employee.edit_own_contact", "employee", "someone else", false],

  // leave.apply: Self only, for every role.
  ["leave.apply", "hr_admin", "self", true],
  ["leave.apply", "hr_admin", "direct report", false],
  ["leave.apply", "hr_admin", "indirect report", false],
  ["leave.apply", "hr_admin", "someone else", false],
  ["leave.apply", "manager", "self", true],
  ["leave.apply", "manager", "direct report", false],
  ["leave.apply", "manager", "indirect report", false],
  ["leave.apply", "manager", "someone else", false],
  ["leave.apply", "employee", "self", true],
  ["leave.apply", "employee", "direct report", false],
  ["leave.apply", "employee", "indirect report", false],
  ["leave.apply", "employee", "someone else", false],

  // leave.cancel: self for every role; an HR Admin also anyone's (006 Story 10 check 6, LV-6 and
  // §5 red lines of 5 Dec 2026).
  ["leave.cancel", "hr_admin", "self", true],
  ["leave.cancel", "hr_admin", "direct report", true],
  ["leave.cancel", "hr_admin", "indirect report", true],
  ["leave.cancel", "hr_admin", "someone else", true],
  ["leave.cancel", "hr_admin", "no manager", true],
  ["leave.cancel", "manager", "self", true],
  ["leave.cancel", "manager", "direct report", false],
  ["leave.cancel", "manager", "indirect report", false],
  ["leave.cancel", "manager", "someone else", false],
  ["leave.cancel", "employee", "self", true],
  ["leave.cancel", "employee", "direct report", false],
  ["leave.cancel", "employee", "indirect report", false],
  ["leave.cancel", "employee", "someone else", false],

  // leave.approve: HR Admin all, never self; Manager direct reports, never self; Employee No.
  ["leave.approve", "hr_admin", "self", false],
  ["leave.approve", "hr_admin", "direct report", true],
  ["leave.approve", "hr_admin", "indirect report", true],
  ["leave.approve", "hr_admin", "someone else", true],
  ["leave.approve", "manager", "self", false],
  ["leave.approve", "manager", "direct report", true],
  ["leave.approve", "manager", "indirect report", false],
  ["leave.approve", "manager", "someone else", false],
  ["leave.approve", "employee", "self", false],
  ["leave.approve", "employee", "direct report", false], // role decides, not the tree
  ["leave.approve", "employee", "indirect report", false],
  ["leave.approve", "employee", "someone else", false],

  // leave.reject: same as leave.approve.
  ["leave.reject", "hr_admin", "self", false],
  ["leave.reject", "hr_admin", "direct report", true],
  ["leave.reject", "hr_admin", "indirect report", true],
  ["leave.reject", "hr_admin", "someone else", true],
  ["leave.reject", "manager", "self", false],
  ["leave.reject", "manager", "direct report", true],
  ["leave.reject", "manager", "indirect report", false],
  ["leave.reject", "manager", "someone else", false],
  ["leave.reject", "employee", "self", false],
  ["leave.reject", "employee", "direct report", false], // role decides, not the tree
  ["leave.reject", "employee", "indirect report", false],
  ["leave.reject", "employee", "someone else", false],

  // leave.end_early (006 Story 10 check 13, LV-6 red line of 5 Dec 2026): the same as leave.cancel,
  // own leave for every role and anyone's for an HR Admin.
  ["leave.end_early", "hr_admin", "self", true],
  ["leave.end_early", "hr_admin", "direct report", true],
  ["leave.end_early", "hr_admin", "someone else", true],
  ["leave.end_early", "hr_admin", "no manager", true],
  ["leave.end_early", "manager", "self", true],
  ["leave.end_early", "manager", "direct report", false],
  ["leave.end_early", "manager", "someone else", false],
  ["leave.end_early", "employee", "self", true],
  ["leave.end_early", "employee", "direct report", false],
  ["leave.end_early", "employee", "someone else", false],

  // leave.undo_approve (006 Story 10 check 1, LV-5 red line of 5 Dec 2026): who may approve may ask
  // to undo; the rule then lets only the one who approved it, before the leave starts.
  ["leave.undo_approve", "hr_admin", "self", false],
  ["leave.undo_approve", "hr_admin", "direct report", true],
  ["leave.undo_approve", "hr_admin", "someone else", true],
  ["leave.undo_approve", "hr_admin", "no manager", true],
  ["leave.undo_approve", "manager", "self", false],
  ["leave.undo_approve", "manager", "direct report", true],
  ["leave.undo_approve", "manager", "indirect report", false],
  ["leave.undo_approve", "manager", "someone else", false],
  ["leave.undo_approve", "employee", "self", false],
  ["leave.undo_approve", "employee", "direct report", false],
  ["leave.undo_approve", "employee", "someone else", false],

  // leave.record (006 Story 10 check 6, LV-6 and §5 red lines of 5 Dec 2026): HR Admin anyone but
  // herself (nobody approves their own leave; she applies instead). Manager No, Employee No.
  ["leave.record", "hr_admin", "self", false],
  ["leave.record", "hr_admin", "direct report", true],
  ["leave.record", "hr_admin", "someone else", true],
  ["leave.record", "hr_admin", "no manager", true],
  ["leave.record", "manager", "self", false],
  ["leave.record", "manager", "direct report", false],
  ["leave.record", "manager", "someone else", false],
  ["leave.record", "employee", "self", false],
  ["leave.record", "employee", "someone else", false],

  // leave.view: HR Admin all; Manager self and direct reports; Employee self.
  ["leave.view", "hr_admin", "self", true],
  ["leave.view", "hr_admin", "direct report", true],
  ["leave.view", "hr_admin", "indirect report", true],
  ["leave.view", "hr_admin", "someone else", true],
  ["leave.view", "manager", "self", true],
  ["leave.view", "manager", "direct report", true],
  ["leave.view", "manager", "indirect report", false],
  ["leave.view", "manager", "someone else", false],
  ["leave.view", "employee", "self", true],
  ["leave.view", "employee", "direct report", false], // role decides, not the tree
  ["leave.view", "employee", "indirect report", false],
  ["leave.view", "employee", "someone else", false],

  // leave.list_pending (003): HR Admin Yes, Manager Yes, Employee No.
  ["leave.list_pending", "hr_admin", "none", true],
  ["leave.list_pending", "manager", "none", true],
  ["leave.list_pending", "employee", "none", false],

  // leave.configure: HR Admin Yes, Manager No, Employee No.
  ["leave.configure", "hr_admin", "none", true],
  ["leave.configure", "manager", "none", false],
  ["leave.configure", "employee", "none", false],

  // onboarding.complete_task, task owner new_hire: yes only when the new hire is the user (rule 1).
  ["onboarding.complete_task", "hr_admin", "self", true, "new_hire"],
  ["onboarding.complete_task", "hr_admin", "direct report", false, "new_hire"],
  ["onboarding.complete_task", "hr_admin", "indirect report", false, "new_hire"],
  ["onboarding.complete_task", "hr_admin", "someone else", false, "new_hire"],
  ["onboarding.complete_task", "manager", "self", true, "new_hire"],
  ["onboarding.complete_task", "manager", "direct report", false, "new_hire"],
  ["onboarding.complete_task", "manager", "indirect report", false, "new_hire"],
  ["onboarding.complete_task", "manager", "someone else", false, "new_hire"],
  ["onboarding.complete_task", "employee", "self", true, "new_hire"],
  ["onboarding.complete_task", "employee", "direct report", false, "new_hire"],
  ["onboarding.complete_task", "employee", "indirect report", false, "new_hire"],
  ["onboarding.complete_task", "employee", "someone else", false, "new_hire"],

  // onboarding.complete_task, task owner hr: HR Admin only (rule 2).
  ["onboarding.complete_task", "hr_admin", "self", true, "hr"],
  ["onboarding.complete_task", "hr_admin", "direct report", true, "hr"],
  ["onboarding.complete_task", "hr_admin", "indirect report", true, "hr"],
  ["onboarding.complete_task", "hr_admin", "someone else", true, "hr"],
  ["onboarding.complete_task", "manager", "self", false, "hr"],
  ["onboarding.complete_task", "manager", "direct report", false, "hr"],
  ["onboarding.complete_task", "manager", "indirect report", false, "hr"],
  ["onboarding.complete_task", "manager", "someone else", false, "hr"],
  ["onboarding.complete_task", "employee", "self", false, "hr"],
  ["onboarding.complete_task", "employee", "direct report", false, "hr"],
  ["onboarding.complete_task", "employee", "indirect report", false, "hr"],
  ["onboarding.complete_task", "employee", "someone else", false, "hr"],

  // onboarding.complete_task, task owner it: HR Admin only (rule 2).
  ["onboarding.complete_task", "hr_admin", "self", true, "it"],
  ["onboarding.complete_task", "hr_admin", "direct report", true, "it"],
  ["onboarding.complete_task", "hr_admin", "indirect report", true, "it"],
  ["onboarding.complete_task", "hr_admin", "someone else", true, "it"],
  ["onboarding.complete_task", "manager", "self", false, "it"],
  ["onboarding.complete_task", "manager", "direct report", false, "it"],
  ["onboarding.complete_task", "manager", "indirect report", false, "it"],
  ["onboarding.complete_task", "manager", "someone else", false, "it"],
  ["onboarding.complete_task", "employee", "self", false, "it"],
  ["onboarding.complete_task", "employee", "direct report", false, "it"],
  ["onboarding.complete_task", "employee", "indirect report", false, "it"],
  ["onboarding.complete_task", "employee", "someone else", false, "it"],

  // onboarding.complete_task, task owner manager: the new hire's own manager, if a Manager or an
  // HR Admin (rule 3).
  ["onboarding.complete_task", "hr_admin", "self", false, "manager"],
  ["onboarding.complete_task", "hr_admin", "direct report", true, "manager"],
  ["onboarding.complete_task", "hr_admin", "indirect report", false, "manager"],
  ["onboarding.complete_task", "hr_admin", "someone else", false, "manager"],
  ["onboarding.complete_task", "manager", "self", false, "manager"],
  ["onboarding.complete_task", "manager", "direct report", true, "manager"],
  ["onboarding.complete_task", "manager", "indirect report", false, "manager"],
  ["onboarding.complete_task", "manager", "someone else", false, "manager"],
  ["onboarding.complete_task", "employee", "self", false, "manager"],
  ["onboarding.complete_task", "employee", "direct report", false, "manager"],
  ["onboarding.complete_task", "employee", "indirect report", false, "manager"],
  ["onboarding.complete_task", "employee", "someone else", false, "manager"],

  // onboarding.complete_task, a new hire with no manager (004), every owner against every role.
  // The manager task goes to an HR Admin (case 4); the other owners follow cases 1 and 2.
  ["onboarding.complete_task", "hr_admin", "no manager", false, "new_hire"],
  ["onboarding.complete_task", "manager", "no manager", false, "new_hire"],
  ["onboarding.complete_task", "employee", "no manager", false, "new_hire"],
  ["onboarding.complete_task", "hr_admin", "no manager", true, "hr"],
  ["onboarding.complete_task", "manager", "no manager", false, "hr"],
  ["onboarding.complete_task", "employee", "no manager", false, "hr"],
  ["onboarding.complete_task", "hr_admin", "no manager", true, "it"],
  ["onboarding.complete_task", "manager", "no manager", false, "it"],
  ["onboarding.complete_task", "employee", "no manager", false, "it"],
  ["onboarding.complete_task", "hr_admin", "no manager", true, "manager"],
  ["onboarding.complete_task", "manager", "no manager", false, "manager"],
  ["onboarding.complete_task", "employee", "no manager", false, "manager"],

  // onboarding.list (004): HR Admin Yes, Manager Yes, Employee No.
  ["onboarding.list", "hr_admin", "none", true],
  ["onboarding.list", "manager", "none", true],
  ["onboarding.list", "employee", "none", false],

  // onboarding.view (004): HR Admin Anyone; Manager Self and direct reports; Employee Self only.
  ["onboarding.view", "hr_admin", "self", true],
  ["onboarding.view", "hr_admin", "direct report", true],
  ["onboarding.view", "hr_admin", "indirect report", true],
  ["onboarding.view", "hr_admin", "someone else", true],
  ["onboarding.view", "manager", "self", true],
  ["onboarding.view", "manager", "direct report", true],
  ["onboarding.view", "manager", "indirect report", false],
  ["onboarding.view", "manager", "someone else", false],
  ["onboarding.view", "employee", "self", true],
  ["onboarding.view", "employee", "direct report", false], // role decides, not the tree
  ["onboarding.view", "employee", "indirect report", false],
  ["onboarding.view", "employee", "someone else", false],

  // onboarding.list_my_tasks (004): HR Admin Yes, Manager Yes, Employee Yes.
  ["onboarding.list_my_tasks", "hr_admin", "none", true],
  ["onboarding.list_my_tasks", "manager", "none", true],
  ["onboarding.list_my_tasks", "employee", "none", true],

  // leave.list_off_week (004): HR Admin Yes, Manager Yes, Employee No.
  ["leave.list_off_week", "hr_admin", "none", true],
  ["leave.list_off_week", "manager", "none", true],
  ["leave.list_off_week", "employee", "none", false],

  // leave.view_off_week (004): HR Admin Anyone; Manager Direct reports only; Employee No.
  ["leave.view_off_week", "hr_admin", "self", true],
  ["leave.view_off_week", "hr_admin", "direct report", true],
  ["leave.view_off_week", "hr_admin", "indirect report", true],
  ["leave.view_off_week", "hr_admin", "someone else", true],
  ["leave.view_off_week", "manager", "self", false],
  ["leave.view_off_week", "manager", "direct report", true],
  ["leave.view_off_week", "manager", "indirect report", false],
  ["leave.view_off_week", "manager", "someone else", false],
  ["leave.view_off_week", "employee", "self", false],
  ["leave.view_off_week", "employee", "direct report", false], // role decides, not the tree
  ["leave.view_off_week", "employee", "indirect report", false],
  ["leave.view_off_week", "employee", "someone else", false],

  // home.view_company (004): HR Admin Yes, Manager No, Employee No.
  ["home.view_company", "hr_admin", "none", true],
  ["home.view_company", "manager", "none", false],
  ["home.view_company", "employee", "none", false],

  // assistant.ask (005): HR Admin Yes, Manager Yes, Employee Yes.
  ["assistant.ask", "hr_admin", "none", true],
  ["assistant.ask", "manager", "none", true],
  ["assistant.ask", "employee", "none", true],

  // assistant.read_policy (005): HR Admin Yes, Manager Yes, Employee Yes.
  ["assistant.read_policy", "hr_admin", "none", true],
  ["assistant.read_policy", "manager", "none", true],
  ["assistant.read_policy", "employee", "none", true],

  // assistant.read_holidays (005): HR Admin Yes, Manager Yes, Employee Yes.
  ["assistant.read_holidays", "hr_admin", "none", true],
  ["assistant.read_holidays", "manager", "none", true],
  ["assistant.read_holidays", "employee", "none", true],

  // activity_log.view: HR Admin Yes, Manager No, Employee No.
  ["activity_log.view", "hr_admin", "none", true],
  ["activity_log.view", "manager", "none", false],
  ["activity_log.view", "employee", "none", false],

  // The public actions (006 Story 12 check 18): every role Yes, as for a visitor.
  ...(["sign_in.view", "session.start", "session.end", "demo.reset", "status.read"] as const).flatMap((action) =>
    ROLES.map((role): Row => [action, role, "none", true]),
  ),
];

// onboarding.reopen_task (006 Story 12 check 17; owner, 5 Dec 2026): an HR Admin for any task,
// anyone else exactly as onboarding.complete_task. Who marked it is decideReopenTask's rule.
ACTIONS_TABLE.push(
  ...ACTIONS_TABLE.filter(([action]) => action === "onboarding.complete_task").map(
    ([, role, relation, expected, owner]): Row => ["onboarding.reopen_task", role, relation, role === "hr_admin" ? true : expected, owner],
  ),
);

describe("can: onboarding.reopen_task, named cases", () => {
  it("an HR Admin may reopen a new hire's own task of someone in another team", () => {
    expect(can(user("hr_admin", "active", MY_MANAGER), "onboarding.reopen_task", target("onboarding.reopen_task", "someone else", "new_hire"))).toBe(true);
  });
  it("a Manager may reopen a Manager task of their direct report, and not an HR task", () => {
    const manager = user("manager", "active", MY_MANAGER);
    expect(can(manager, "onboarding.reopen_task", target("onboarding.reopen_task", "direct report", "manager"))).toBe(true);
    expect(can(manager, "onboarding.reopen_task", target("onboarding.reopen_task", "direct report", "hr"))).toBe(false);
  });
  it("a new hire may reopen their own task, and not someone else's", () => {
    const employee = user("employee", "active", MY_MANAGER);
    expect(can(employee, "onboarding.reopen_task", target("onboarding.reopen_task", "self", "new_hire"))).toBe(true);
    expect(can(employee, "onboarding.reopen_task", target("onboarding.reopen_task", "someone else", "new_hire"))).toBe(false);
  });
  it("takes only a task target", () => {
    expect(can(user("hr_admin", "active", MY_MANAGER), "onboarding.reopen_task", { kind: "none" })).toBe(false);
  });
});

function rowName([action, role, relation, expected, owner]: Row): string {
  const task = owner ? `, task owner ${owner}` : "";
  return `${action}, active ${role}, ${relation}${task} → ${expected ? "yes" : "no"}`;
}

describe("can: the Actions table", () => {
  it.each(ACTIONS_TABLE.map((row) => [rowName(row), row] as const))("%s", (_name, row) => {
    const [action, role, relation, expected, owner] = row;
    expect(can(user(role, "active", MY_MANAGER), action, target(action, relation, owner))).toBe(
      expected,
    );
  });
});

describe("can: completeness", () => {
  it.each(ROLES.flatMap((role) => ACTIONS.map((action) => [action, role] as const)))(
    "has at least one test row for %s, %s",
    (action, role) => {
      const rows =
        action === "section.view"
          ? SECTION_VIEW_TABLE.filter(([, r]) => r === role)
          : ACTIONS_TABLE.filter(([a, r]) => a === action && r === role);
      expect(rows.length).toBeGreaterThan(0);
    },
  );
});

// ---------------------------------------------------------------------------------------------
// Named cases (contracts/permissions.md, "Required tests").
// ---------------------------------------------------------------------------------------------

describe("can: a manager and someone who is not their report", () => {
  const manager = user("manager", "active", MY_MANAGER);
  const notTheirReport = PEOPLE["someone else"];

  it("may not approve their leave", () => {
    expect(
      can(manager, "leave.approve", {
        kind: "leave_request",
        requestId: REQUEST_ID,
        ...notTheirReport,
      }),
    ).toBe(false);
  });

  it("may not reject their leave", () => {
    expect(
      can(manager, "leave.reject", { kind: "leave_request", requestId: REQUEST_ID, ...notTheirReport }),
    ).toBe(false);
  });

  it("may not view their balances and leave history", () => {
    expect(can(manager, "leave.view", { kind: "employee", ...notTheirReport })).toBe(false);
  });
});

describe("can: a manager and an indirect report", () => {
  const manager = user("manager", "active", MY_MANAGER);
  const indirect = PEOPLE["indirect report"];

  it("may not approve their leave", () => {
    expect(
      can(manager, "leave.approve", { kind: "leave_request", requestId: REQUEST_ID, ...indirect }),
    ).toBe(false);
  });

  it("may not reject their leave", () => {
    expect(
      can(manager, "leave.reject", { kind: "leave_request", requestId: REQUEST_ID, ...indirect }),
    ).toBe(false);
  });

  it("may not view their balances and leave history", () => {
    expect(can(manager, "leave.view", { kind: "employee", ...indirect })).toBe(false);
  });
});

describe("can: an employee and someone else's balances", () => {
  it("may not view another employee's balances and leave history", () => {
    expect(
      can(user("employee", "active", MY_MANAGER), "leave.view", {
        kind: "employee",
        ...PEOPLE["someone else"],
      }),
    ).toBe(false);
  });

  it("may view their own", () => {
    expect(
      can(user("employee", "active", MY_MANAGER), "leave.view", {
        kind: "employee",
        ...PEOPLE.self,
      }),
    ).toBe(true);
  });
});

describe("can: self-approval is refused for every role (FR-011, LV-5)", () => {
  const cases = ROLES.flatMap((role) =>
    (["leave.approve", "leave.reject"] as const).map((action) => [role, action] as const),
  );

  it.each(cases)("refuses an active %s: %s on their own request", (role, action) => {
    expect(
      can(user(role, "active", MY_MANAGER), action, {
        kind: "leave_request",
        requestId: REQUEST_ID,
        employeeId: ME,
        managerId: MY_MANAGER,
      }),
    ).toBe(false);
  });

  it.each(cases)(
    "refuses an active %s with no manager: %s on their own request",
    (role, action) => {
      expect(
        can(user(role, "active", null), action, {
          kind: "leave_request",
          requestId: REQUEST_ID,
          employeeId: ME,
          managerId: null,
        }),
      ).toBe(false);
    },
  );

  // Self-approval is refused before the role is checked, so even a request that names the user as
  // the manager is refused.
  it.each(cases)(
    "refuses an active %s: %s on their own request that names them as manager",
    (role, action) => {
      expect(
        can(user(role, "active"), action, {
          kind: "leave_request",
          requestId: REQUEST_ID,
          employeeId: ME,
          managerId: ME,
        }),
      ).toBe(false);
    },
  );
});

describe("can: an Exited user has no rights (FR-012)", () => {
  /** Every target the tables use for this action and role, so each is tried while Exited. */
  function targetsFor(action: Action, role: Role): Target[] {
    if (action === "section.view") {
      return SECTION_VIEW_TABLE.filter(([, r]) => r === role).map(([section]) => ({
        kind: "section",
        section,
      }));
    }
    return ACTIONS_TABLE.filter(([a, r]) => a === action && r === role).map(
      ([a, , relation, , owner]) => target(a, relation, owner),
    );
  }

  it.each(ROLES.flatMap((role) => ACTIONS.map((action) => [role, action] as const)))(
    "refuses an Exited %s: %s",
    (role, action) => {
      const targets = targetsFor(action, role);
      expect(targets.length).toBeGreaterThan(0);
      for (const t of targets) {
        expect(can(user(role, "exited", MY_MANAGER), action, t)).toBe(false);
      }
    },
  );
});

describe("can: a manager with no manager (LV-5)", () => {
  // The manager has no manager, so their own request has no managerId.
  const managerWithNoManager = user("manager", "active", null);
  const theirOwnRequest: Target = {
    kind: "leave_request",
    requestId: REQUEST_ID,
    employeeId: ME,
    managerId: null,
  };

  it("may approve a direct report's leave", () => {
    expect(
      can(managerWithNoManager, "leave.approve", {
        kind: "leave_request",
        requestId: REQUEST_ID,
        employeeId: DIRECT_REPORT,
        managerId: ME,
      }),
    ).toBe(true);
  });

  it("may not approve their own request", () => {
    expect(can(managerWithNoManager, "leave.approve", theirOwnRequest)).toBe(false);
  });

  it("an HR Admin may approve their request", () => {
    const hrAdmin: CurrentUser = { ...user("hr_admin", "active"), id: OTHER_MANAGER };
    expect(can(hrAdmin, "leave.approve", theirOwnRequest)).toBe(true);
  });

  it("no other manager may approve their request", () => {
    const otherManager: CurrentUser = { ...user("manager", "active"), id: OTHER_MANAGER };
    expect(can(otherManager, "leave.approve", theirOwnRequest)).toBe(false);
  });
});

describe("can: onboarding.complete_task, first match wins", () => {
  function task(owner: OnboardingOwner, relation: Exclude<Relation, "none">): Target {
    return { kind: "onboarding_task", taskId: TASK_ID, owner, ...PEOPLE[relation] };
  }

  function canComplete(role: Role, status: EmployeeStatus, t: Target): boolean {
    return can(user(role, status, MY_MANAGER), "onboarding.complete_task", t);
  }

  describe("rule 1: a new_hire task and the new hire is the user → yes, for any role", () => {
    it.each(ROLES)("lets role %s, while onboarding, complete their own task", (role) => {
      expect(canComplete(role, "onboarding", task("new_hire", "self"))).toBe(true);
    });

    it.each(ROLES)("lets role %s, while active, complete their own task", (role) => {
      expect(canComplete(role, "active", task("new_hire", "self"))).toBe(true);
    });
  });

  describe("rule 2: an hr or it task and the user is an HR Admin → yes", () => {
    it.each(["hr", "it"] as const)("lets an HR Admin complete task owner %s for anyone", (o) => {
      expect(canComplete("hr_admin", "active", task(o, "someone else"))).toBe(true);
    });

    it.each(["hr", "it"] as const)(
      "refuses a Manager task owner %s, even for a direct report",
      (owner) => {
        expect(canComplete("manager", "active", task(owner, "direct report"))).toBe(false);
      },
    );

    it.each(["hr", "it"] as const)("refuses an Employee task owner %s, even their own", (owner) => {
      expect(canComplete("employee", "onboarding", task(owner, "self"))).toBe(false);
    });
  });

  describe("rule 3: a manager task, a direct report, a Manager or HR Admin → yes", () => {
    it.each(["manager", "hr_admin"] as const)(
      "lets role %s complete the manager task of their direct report",
      (role) => {
        expect(canComplete(role, "active", task("manager", "direct report"))).toBe(true);
      },
    );

    it("refuses an Employee recorded as the new hire's manager", () => {
      expect(canComplete("employee", "active", task("manager", "direct report"))).toBe(false);
    });

    it("refuses an HR Admin the manager task of someone who is not their direct report", () => {
      expect(canComplete("hr_admin", "active", task("manager", "someone else"))).toBe(false);
    });
  });

  describe("rule 4: otherwise → no", () => {
    it.each(ROLES)("refuses role %s the new_hire task of someone else", (role) => {
      expect(canComplete(role, "active", task("new_hire", "someone else"))).toBe(false);
    });

    it.each(ROLES)("refuses role %s the new_hire task of their direct report", (role) => {
      expect(canComplete(role, "active", task("new_hire", "direct report"))).toBe(false);
    });

    it("refuses a Manager the manager task of an indirect report", () => {
      expect(canComplete("manager", "active", task("manager", "indirect report"))).toBe(false);
    });

    it("refuses a Manager the manager task of their own onboarding", () => {
      expect(canComplete("manager", "onboarding", task("manager", "self"))).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------------------------
// People (002): named cases (specs/002-people/contracts/permissions.md, "Required tests").
// ---------------------------------------------------------------------------------------------

function employee(person: { employeeId: string; managerId: string | null }): Target {
  return { kind: "employee", ...person };
}

/** ME's own manager, seen as a target. Who they report to does not matter here. */
const MY_MANAGER_PERSON = { employeeId: MY_MANAGER, managerId: null };

describe("can: employee.view_contact, phone and emergency contact", () => {
  function viewContact(role: Role, person: { employeeId: string; managerId: string | null }) {
    return can(user(role, "active", MY_MANAGER), "employee.view_contact", employee(person));
  }

  it("refuses an Employee another employee's phone", () => {
    expect(viewContact("employee", PEOPLE["someone else"])).toBe(false);
  });

  it("refuses a Manager a direct report's phone", () => {
    expect(viewContact("manager", PEOPLE["direct report"])).toBe(false);
  });

  it.each(["self", "direct report", "indirect report", "someone else"] as const)(
    "lets an HR Admin see anyone's phone: %s",
    (relation) => {
      expect(viewContact("hr_admin", PEOPLE[relation])).toBe(true);
    },
  );

  it.each(ROLES)("lets role %s see their own phone", (role) => {
    expect(viewContact(role, PEOPLE.self)).toBe(true);
  });
});

describe("can: employee.view_team_today, Working or On leave beside direct reports", () => {
  const manager = user("manager", "active", MY_MANAGER);

  it("lets a Manager see their own team's status today (target is self)", () => {
    expect(can(manager, "employee.view_team_today", employee(PEOPLE.self))).toBe(true);
  });

  it("refuses a Manager the team of one of their direct reports", () => {
    expect(can(manager, "employee.view_team_today", employee(PEOPLE["direct report"]))).toBe(false);
  });

  it("refuses a Manager the team of their own manager", () => {
    expect(can(manager, "employee.view_team_today", employee(MY_MANAGER_PERSON))).toBe(false);
  });

  it("refuses a Manager the team of someone unrelated", () => {
    expect(can(manager, "employee.view_team_today", employee(PEOPLE["someone else"]))).toBe(false);
  });

  it.each([
    ["self", PEOPLE.self],
    ["direct report", PEOPLE["direct report"]],
    ["indirect report", PEOPLE["indirect report"]],
    ["someone else", PEOPLE["someone else"]],
    ["their own manager", MY_MANAGER_PERSON],
  ] as const)("refuses an Employee any team's status: %s", (_relation, person) => {
    expect(
      can(user("employee", "active", MY_MANAGER), "employee.view_team_today", employee(person)),
    ).toBe(false);
  });

  it.each([
    ["self", PEOPLE.self],
    ["direct report", PEOPLE["direct report"]],
    ["indirect report", PEOPLE["indirect report"]],
    ["someone else", PEOPLE["someone else"]],
    ["their own manager", MY_MANAGER_PERSON],
  ] as const)("lets an HR Admin see anyone's team: %s", (_relation, person) => {
    expect(
      can(user("hr_admin", "active", MY_MANAGER), "employee.view_team_today", employee(person)),
    ).toBe(true);
  });
});

describe("can: employee.edit_own_contact", () => {
  it.each(ROLES)("lets role %s change their own contact details", (role) => {
    expect(
      can(user(role, "active", MY_MANAGER), "employee.edit_own_contact", employee(PEOPLE.self)),
    ).toBe(true);
  });

  // An HR Admin changing someone else's contact details uses employee.edit instead.
  it.each(ROLES)("refuses role %s someone else's contact details", (role) => {
    expect(
      can(
        user(role, "active", MY_MANAGER),
        "employee.edit_own_contact",
        employee(PEOPLE["someone else"]),
      ),
    ).toBe(false);
  });

  it("refuses a Manager a direct report's contact details", () => {
    expect(
      can(
        user("manager", "active", MY_MANAGER),
        "employee.edit_own_contact",
        employee(PEOPLE["direct report"]),
      ),
    ).toBe(false);
  });
});

describe("can: employee.view of an Exited person", () => {
  // The target carries no status: permission never reads it, so an Exited person is found and
  // viewed like anyone else (ER-2). This person has left; their old manager is OTHER_MANAGER.
  const exitedPerson = {
    employeeId: "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d06",
    managerId: OTHER_MANAGER,
  };

  it.each(ROLES)("lets role %s view an Exited person's profile", (role) => {
    expect(can(user(role, "active", MY_MANAGER), "employee.view", employee(exitedPerson))).toBe(
      true,
    );
  });
});

describe("can: an Exited user and the People actions (002)", () => {
  const NEW_ACTIONS = [
    "employee.list",
    "employee.view",
    "employee.view_contact",
    "employee.view_team_today",
    "employee.edit_own_contact",
  ] as const;

  it.each(ROLES.flatMap((role) => NEW_ACTIONS.map((action) => [role, action] as const)))(
    "refuses an Exited %s: %s, even on their own record",
    (role, action) => {
      const t: Target = action === "employee.list" ? { kind: "none" } : employee(PEOPLE.self);
      expect(can(user(role, "exited", MY_MANAGER), action, t)).toBe(false);
    },
  );
});

// ---------------------------------------------------------------------------------------------
// Leave (003): named cases (specs/003-leave/contracts/permissions.md, "Required tests").
// ---------------------------------------------------------------------------------------------

describe("can: an HR Admin and the request of a person who has a manager", () => {
  const hrAdmin = user("hr_admin", "active", MY_MANAGER);
  // Someone in another manager's team: the HR Admin is not their manager.
  const theirRequest: Target = {
    kind: "leave_request",
    requestId: REQUEST_ID,
    ...PEOPLE["someone else"],
  };

  it("may approve it", () => {
    expect(can(hrAdmin, "leave.approve", theirRequest)).toBe(true);
  });

  it("may reject it", () => {
    expect(can(hrAdmin, "leave.reject", theirRequest)).toBe(true);
  });
});

describe("can: leave.view of an Exited person", () => {
  // employeeTarget() gives an Exited person no manager (002 amendment B3), so managerId is null.
  const exitedPerson = { employeeId: "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d06", managerId: null };

  it("lets an HR Admin view an Exited person's balances and leave history", () => {
    expect(
      can(user("hr_admin", "active", MY_MANAGER), "leave.view", employee(exitedPerson)),
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------
// Onboarding and oversight (004): named cases (specs/004-onboarding/contracts/permissions.md,
// "Required tests").
// ---------------------------------------------------------------------------------------------

describe("can: onboarding.complete_task, named cases (004)", () => {
  function task(
    owner: OnboardingOwner,
    person: { employeeId: string; managerId: string | null },
  ): Target {
    return { kind: "onboarding_task", taskId: TASK_ID, owner, ...person };
  }

  function canComplete(role: Role, status: EmployeeStatus, t: Target): boolean {
    return can(user(role, status, MY_MANAGER), "onboarding.complete_task", t);
  }

  /** A new hire who has no manager. */
  const noManager = PEOPLE["no manager"];

  it.each(ROLES)("lets a new hire who is role %s complete their own new_hire task", (role) => {
    expect(canComplete(role, "onboarding", task("new_hire", PEOPLE.self))).toBe(true);
  });

  it.each(["hr", "it", "manager"] as const)(
    "refuses a new hire who is an Employee their own %s task",
    (owner) => {
      expect(canComplete("employee", "onboarding", task(owner, PEOPLE.self))).toBe(false);
    },
  );

  it("refuses a new hire another new hire's new_hire task", () => {
    expect(canComplete("employee", "onboarding", task("new_hire", PEOPLE["someone else"]))).toBe(
      false,
    );
  });

  it("refuses an HR Admin someone else's new_hire task", () => {
    expect(canComplete("hr_admin", "active", task("new_hire", PEOPLE["someone else"]))).toBe(false);
  });

  it.each(
    (["hr", "it"] as const).flatMap((owner) =>
      (["self", "direct report", "indirect report", "someone else", "no manager"] as const).map(
        (relation) => [owner, relation] as const,
      ),
    ),
  )("lets an HR Admin complete anyone's %s task: %s", (owner, relation) => {
    expect(canComplete("hr_admin", "active", task(owner, PEOPLE[relation]))).toBe(true);
  });

  it.each(["hr", "it"] as const)("refuses a Manager a direct report's %s task", (owner) => {
    expect(canComplete("manager", "active", task(owner, PEOPLE["direct report"]))).toBe(false);
  });

  it("lets a Manager complete a direct report's manager task", () => {
    expect(canComplete("manager", "active", task("manager", PEOPLE["direct report"]))).toBe(true);
  });

  it("refuses a Manager a report's report's manager task", () => {
    expect(canComplete("manager", "active", task("manager", PEOPLE["indirect report"]))).toBe(
      false,
    );
  });

  it("refuses a Manager someone else's manager task", () => {
    expect(canComplete("manager", "active", task("manager", PEOPLE["someone else"]))).toBe(false);
  });

  it("lets an HR Admin complete a direct report's manager task", () => {
    expect(canComplete("hr_admin", "active", task("manager", PEOPLE["direct report"]))).toBe(true);
  });

  it("refuses an HR Admin the manager task of someone who has another manager", () => {
    expect(canComplete("hr_admin", "active", task("manager", PEOPLE["someone else"]))).toBe(false);
  });

  it("lets an HR Admin complete the manager task of a new hire with no manager", () => {
    expect(canComplete("hr_admin", "active", task("manager", noManager))).toBe(true);
  });

  it("refuses a Manager the manager task of a new hire with no manager", () => {
    expect(canComplete("manager", "active", task("manager", noManager))).toBe(false);
  });

  it("refuses an Employee the manager task of a new hire with no manager", () => {
    expect(canComplete("employee", "active", task("manager", noManager))).toBe(false);
  });

  it("lets an HR Admin who is the new hire, with no manager, complete their own manager task", () => {
    const hrAdminNewHire = user("hr_admin", "onboarding", null);
    expect(
      can(
        hrAdminNewHire,
        "onboarding.complete_task",
        task("manager", { employeeId: ME, managerId: null }),
      ),
    ).toBe(true);
  });
});

describe("can: onboarding.view, named cases (004)", () => {
  it("lets a Manager who is onboarding view their own checklist", () => {
    expect(
      can(user("manager", "onboarding", MY_MANAGER), "onboarding.view", employee(PEOPLE.self)),
    ).toBe(true);
  });

  it("refuses an Employee their manager's checklist", () => {
    expect(
      can(user("employee", "active", MY_MANAGER), "onboarding.view", employee(MY_MANAGER_PERSON)),
    ).toBe(false);
  });

  it("lets an HR Admin view the checklist of an Exited person", () => {
    // employeeTarget() gives an Exited person no manager (002 amendment B3), so managerId is null.
    const exitedPerson = { employeeId: "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d06", managerId: null };
    expect(
      can(user("hr_admin", "active", MY_MANAGER), "onboarding.view", employee(exitedPerson)),
    ).toBe(true);
  });
});

describe("can: leave.view_off_week, named cases (004)", () => {
  it("refuses a Manager themselves", () => {
    expect(
      can(user("manager", "active", MY_MANAGER), "leave.view_off_week", employee(PEOPLE.self)),
    ).toBe(false);
  });

  it("lets an HR Admin see themselves", () => {
    expect(
      can(user("hr_admin", "active", MY_MANAGER), "leave.view_off_week", employee(PEOPLE.self)),
    ).toBe(true);
  });

  it("refuses a Manager a report's report", () => {
    expect(
      can(
        user("manager", "active", MY_MANAGER),
        "leave.view_off_week",
        employee(PEOPLE["indirect report"]),
      ),
    ).toBe(false);
  });
});

describe("can: an Exited user and the Onboarding and oversight actions (004)", () => {
  const NEW_ACTIONS = [
    "onboarding.list",
    "onboarding.view",
    "onboarding.list_my_tasks",
    "leave.list_off_week",
    "leave.view_off_week",
    "home.view_company",
  ] as const;

  it.each(ROLES.flatMap((role) => NEW_ACTIONS.map((action) => [role, action] as const)))(
    "refuses an Exited %s: %s, even on their own record",
    (role, action) => {
      const t: Target =
        TARGET_KIND[action] === "none" ? { kind: "none" } : employee(PEOPLE.self);
      expect(can(user(role, "exited", MY_MANAGER), action, t)).toBe(false);
    },
  );
});

// ---------------------------------------------------------------------------------------------
// HR assistant (005): named cases (specs/005-assistant/contracts/permissions.md,
// "Required tests").
// ---------------------------------------------------------------------------------------------

describe("can: the HR assistant actions (005)", () => {
  const ASSISTANT_ACTIONS = [
    "assistant.ask",
    "assistant.read_policy",
    "assistant.read_holidays",
  ] as const;

  const cases = ROLES.flatMap((role) => ASSISTANT_ACTIONS.map((action) => [role, action] as const));

  it.each(cases)("lets an active %s: %s, target none", (role, action) => {
    expect(can(user(role, "active", MY_MANAGER), action, { kind: "none" })).toBe(true);
  });

  it.each(cases)("lets a %s who is onboarding: %s, target none", (role, action) => {
    expect(can(user(role, "onboarding", MY_MANAGER), action, { kind: "none" })).toBe(true);
  });

  it.each(cases)("refuses an Exited %s: %s, target none", (role, action) => {
    expect(can(user(role, "exited", MY_MANAGER), action, { kind: "none" })).toBe(false);
  });

  it.each(cases)("refuses an active %s: %s with an employee target (their own id)", (role, action) => {
    expect(can(user(role, "active", MY_MANAGER), action, employee(PEOPLE.self))).toBe(false);
  });
});

describe("can: the rows of FR-036 the HR assistant relies on (005)", () => {
  it.each(ROLES)("lets an active %s view their own balances: leave.view on self", (role) => {
    expect(can(user(role, "active", MY_MANAGER), "leave.view", employee(PEOPLE.self))).toBe(true);
  });

  it.each(ROLES)("lets an active %s open the HR assistant: section.view assistant", (role) => {
    expect(
      can(user(role, "active", MY_MANAGER), "section.view", {
        kind: "section",
        section: "assistant",
      }),
    ).toBe(true);
  });

  it.each(ROLES)("refuses an Exited %s the HR assistant: section.view assistant", (role) => {
    expect(
      can(user(role, "exited", MY_MANAGER), "section.view", {
        kind: "section",
        section: "assistant",
      }),
    ).toBe(false);
  });
});


// The public actions (006 Story 12 check 18; constitution Principle II): a visitor who is not signed
// in reaches can() too, as `null`. It may do the public actions, on no record, and nothing else.
describe("can: a visitor who is not signed in", () => {
  const PUBLIC: Action[] = ["sign_in.view", "session.start", "session.end", "demo.reset", "status.read"];

  it.each(PUBLIC)("may %s, on no record", (action) => {
    expect(can(null, action, { kind: "none" })).toBe(true);
  });

  it.each(PUBLIC)("may not %s on a record or a section", (action) => {
    expect(can(null, action, { kind: "section", section: "home" })).toBe(false);
    expect(can(null, action, { kind: "employee", employeeId: ME, managerId: null })).toBe(false);
  });

  it.each(ACTIONS.filter((action) => !PUBLIC.includes(action)))("may not %s", (action) => {
    const targets: Target[] = [
      { kind: "none" },
      { kind: "section", section: "home" },
      { kind: "employee", employeeId: ME, managerId: null },
      { kind: "leave_request", requestId: REQUEST_ID, employeeId: ME, managerId: null },
      { kind: "onboarding_task", taskId: TASK_ID, owner: "hr", employeeId: ME, managerId: null },
    ];
    for (const t of targets) expect(can(null, action, t)).toBe(false);
  });

  it("an unknown action is refused", () => {
    expect(can(null, "demo.delete" as string as Action, { kind: "none" })).toBe(false);
  });
});
