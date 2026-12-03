import { describe, expect, it } from "vitest";
import { can } from "@/lib/domain/permissions";
import type { Action, CurrentUser, EmployeeStatus, Role, SectionId } from "@/lib/types";

// can(user, action, target): contracts/permissions.md.

const ROLES: Role[] = ["hr_admin", "manager", "employee"];

// Contract order (contracts/permissions.md, section.view table).
const SECTIONS: SectionId[] = [
  "home",
  "people",
  "my_leave",
  "approvals",
  "leave_settings",
  "onboarding",
  "activity_log",
  "assistant",
];

function user(role: Role, status: EmployeeStatus): CurrentUser {
  return {
    id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11",
    fullName: "Test Person",
    role,
    status,
    managerId: null,
  };
}

describe("can: section.view", () => {
  // Every cell of the section.view table, for Active users.
  // The Employee "onboarding" cell is "Only while their status is onboarding", so it is "no" here;
  // the onboarding case has its own test below.
  const table: [SectionId, Role, boolean][] = [
    ["home", "hr_admin", true],
    ["home", "manager", true],
    ["home", "employee", true],
    ["people", "hr_admin", true],
    ["people", "manager", true],
    ["people", "employee", true],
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

  it.each(table)("%s, active %s → %s", (section, role, expected) => {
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

describe("can: unknown action", () => {
  it("refuses an action that is not in the list", () => {
    const unknownAction = "employee.delete" as string as Action;
    expect(can(user("hr_admin", "active"), unknownAction, { kind: "section", section: "home" })).toBe(
      false,
    );
  });
});
