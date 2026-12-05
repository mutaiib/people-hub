import { describe, expect, it } from "vitest";
import { visibleSections } from "@/lib/domain/sections";
import type { CurrentUser, SectionId } from "@/lib/types";

// visibleSections(user): the menu, in contract order (FR-007, contracts/routes.md).
// People are the sign-in users from data-model.md.

const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";

const priya: CurrentUser = {
  id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11",
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};
const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: null,
  // Sara and Kabir report to Arjun.
  directReportCount: 2,
};
const sara: CurrentUser = {
  id: "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33",
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
  directReportCount: 0,
};
const kabir: CurrentUser = {
  id: "e4f6b8d0-3e5a-4c7d-a9f1-4a6b8c0d2e44",
  fullName: "Kabir Das",
  role: "employee",
  status: "onboarding",
  managerId: ARJUN_ID,
  directReportCount: 0,
};

const cases: [string, CurrentUser, SectionId[]][] = [
  [
    "Priya",
    priya,
    ["home", "people", "my_leave", "approvals", "leave_settings", "onboarding", "activity_log", "assistant"],
  ],
  ["Arjun", arjun, ["home", "people", "my_team", "my_leave", "approvals", "onboarding", "assistant"]],
  // 006 Story 8: My team only for a person with at least one direct report.
  ["Arjun with no reports", { ...arjun, directReportCount: 0 }, ["home", "people", "my_leave", "approvals", "onboarding", "assistant"]],
  [
    "Priya with one report",
    { ...priya, directReportCount: 1 },
    ["home", "people", "my_team", "my_leave", "approvals", "leave_settings", "onboarding", "activity_log", "assistant"],
  ],
  ["Sara with reports left from old data", { ...sara, directReportCount: 1 }, ["home", "people", "my_leave", "assistant"]],
  ["Sara", sara, ["home", "people", "my_leave", "assistant"]],
  ["Kabir", kabir, ["home", "people", "my_leave", "onboarding", "assistant"]],
];

describe("visibleSections", () => {
  it("labels My team and puts it right after People (006 Story 8)", () => {
    const ids = visibleSections(arjun).map((section) => section.id);
    const myTeam = visibleSections(arjun).find((section) => section.id === "my_team");
    expect(myTeam).toEqual({ id: "my_team", label: "My team", href: "/my-team" });
    expect(ids.indexOf("my_team")).toBe(ids.indexOf("people") + 1);
  });

  it.each(cases)("gives %s their sections in contract order", (_name, person, expected) => {
    expect(visibleSections(person).map((section) => section.id)).toEqual(expected);
  });
});
