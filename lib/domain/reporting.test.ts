import { describe, expect, it } from "vitest";
import {
  checkExit,
  checkManager,
  checkRoleChange,
  countDirectReports,
  managerToPromote,
  type Person,
} from "@/lib/domain/reporting";

// Reporting rules: own manager, loops of any length, who can be a manager, role change and exit
// (002 contracts/changes.md §3 "reporting.ts"; data-model.md "Reporting rules";
// FR-021, FR-023 to FR-026; ER-4).

// A small company, built by hand. One line of managers runs from Priya down to Tara:
//
//   Priya (HR Admin)
//   ├── Arjun (Manager)
//   │   ├── Sara (Employee)
//   │   └── Dev (Manager)
//   │       └── Kiran (Manager)
//   │           └── Tara (Manager)
//   ├── Meera (Manager)
//   │   └── Nina (Employee, Onboarding)
//   └── Ravi (Manager, Exited)

function person(
  id: string,
  fullName: string,
  managerId: string | null,
  role: Person["role"],
  status: Person["status"] = "active",
): Person {
  return { id, managerId, role, status, fullName };
}

const company: Person[] = [
  person("priya", "Priya Sharma", null, "hr_admin"),
  person("arjun", "Arjun Mehta", "priya", "manager"),
  person("sara", "Sara Khan", "arjun", "employee"),
  person("dev", "Dev Patel", "arjun", "manager"),
  person("kiran", "Kiran Rao", "dev", "manager"),
  person("tara", "Tara Singh", "kiran", "manager"),
  person("meera", "Meera Iyer", "priya", "manager"),
  person("nina", "Nina Das", "meera", "employee", "onboarding"),
  person("ravi", "Ravi Nair", "priya", "manager", "exited"),
];

describe("checkManager", () => {
  it("accepts No manager", () => {
    expect(checkManager("arjun", null, company)).toEqual({ ok: true });
  });

  it("accepts a valid move to another manager", () => {
    // Sara moves from Arjun to Meera.
    expect(checkManager("sara", "meera", company)).toEqual({ ok: true });
  });

  it("refuses a person as their own manager", () => {
    expect(checkManager("arjun", "arjun", company)).toEqual({ ok: false, reason: "manager_self" });
  });

  it("refuses a loop of two, naming the chosen manager first and the employee last", () => {
    // Dev reports to Arjun. Making Arjun report to Dev is a loop.
    expect(checkManager("arjun", "dev", company)).toEqual({
      ok: false,
      reason: "manager_loop",
      chain: ["Dev Patel", "Arjun Mehta"],
    });
  });

  it("refuses a loop of three", () => {
    // Kiran → Dev → Arjun. Making Arjun report to Kiran is a loop.
    expect(checkManager("arjun", "kiran", company)).toEqual({
      ok: false,
      reason: "manager_loop",
      chain: ["Kiran Rao", "Dev Patel", "Arjun Mehta"],
    });
  });

  it("refuses a loop of five", () => {
    // Tara → Kiran → Dev → Arjun → Priya. Making Priya report to Tara is a loop.
    expect(checkManager("priya", "tara", company)).toEqual({
      ok: false,
      reason: "manager_loop",
      chain: ["Tara Singh", "Kiran Rao", "Dev Patel", "Arjun Mehta", "Priya Sharma"],
    });
  });

  it("accepts a move to an unrelated branch that is not a loop", () => {
    // Arjun, with his whole team, moves under Meera. Meera reports to Priya, not to Arjun.
    expect(checkManager("arjun", "meera", company)).toEqual({ ok: true });
  });

  it("accepts a move higher up the same line", () => {
    // Tara moves from Kiran to Arjun, who is above her already.
    expect(checkManager("tara", "arjun", company)).toEqual({ ok: true });
  });

  it("refuses a manager who is Exited", () => {
    expect(checkManager("sara", "ravi", company)).toEqual({
      ok: false,
      reason: "manager_not_allowed",
    });
  });

  it("accepts a manager whose role is Employee: they become a Manager (006 Story 10, ER-1)", () => {
    expect(checkManager("nina", "sara", company)).toEqual({ ok: true });
  });

  it("accepts a manager whose role is HR Admin", () => {
    expect(checkManager("sara", "priya", company)).toEqual({ ok: true });
  });

  it("accepts an Onboarding manager whose role is Manager", () => {
    const withNewManager = [...company, person("lee", "Lee Wong", "priya", "manager", "onboarding")];
    expect(checkManager("sara", "lee", withNewManager)).toEqual({ ok: true });
  });

  it("refuses a manager id that is not in the list", () => {
    expect(checkManager("sara", "nobody", company)).toEqual({
      ok: false,
      reason: "manager_required",
    });
  });

  it("checks that the manager exists before anything else", () => {
    // The employee is not in the list either; the unknown manager is the first thing refused.
    expect(checkManager("nobody", "nobody", company)).toEqual({
      ok: false,
      reason: "manager_required",
    });
  });

  it("checks own manager before the manager's role", () => {
    // Sara is an Employee, so she could not be a manager anyway; own manager is reported first.
    expect(checkManager("sara", "sara", company)).toEqual({ ok: false, reason: "manager_self" });
  });

  it("refuses a loop through an Employee chosen as manager", () => {
    // Sara reports to Arjun, so Arjun → Sara would be a loop, even though Sara could become a manager.
    expect(checkManager("arjun", "sara", company)).toEqual({
      ok: false,
      reason: "manager_loop",
      chain: ["Sara Khan", "Arjun Mehta"],
    });
  });

  it("checks Exited before a loop", () => {
    const withExitedReport = [...company, person("omar", "Omar Ali", "arjun", "employee", "exited")];
    expect(checkManager("arjun", "omar", withExitedReport)).toEqual({
      ok: false,
      reason: "manager_not_allowed",
    });
  });

  it("returns, and does not hang, on data that already holds a loop", () => {
    // Xavi and Yara already report to each other (bad data). Zoe is outside that loop.
    const badData: Person[] = [
      person("xavi", "Xavi Roy", "yara", "manager"),
      person("yara", "Yara Bose", "xavi", "manager"),
      person("zoe", "Zoe Paul", null, "employee"),
    ];
    expect(checkManager("zoe", "xavi", badData)).toEqual({ ok: true });
  });

  it("still finds the person when the data already holds a loop through them", () => {
    const badData: Person[] = [
      person("xavi", "Xavi Roy", "yara", "manager"),
      person("yara", "Yara Bose", "xavi", "manager"),
    ];
    expect(checkManager("xavi", "yara", badData)).toEqual({
      ok: false,
      reason: "manager_loop",
      chain: ["Yara Bose", "Xavi Roy"],
    });
  });

  it("stops at a manager id that is not in the list", () => {
    const broken: Person[] = [
      person("ana", "Ana Gill", "gone", "manager"),
      person("ben", "Ben Cho", null, "employee"),
    ];
    expect(checkManager("ben", "ana", broken)).toEqual({ ok: true });
  });

  describe("an add (employeeId null)", () => {
    it("accepts a manager anywhere, since the new person has no reports", () => {
      expect(checkManager(null, "tara", company)).toEqual({ ok: true });
    });

    it("accepts No manager", () => {
      expect(checkManager(null, null, company)).toEqual({ ok: true });
    });

    it("accepts a manager whose role is Employee (006 Story 10)", () => {
      expect(checkManager(null, "sara", company)).toEqual({ ok: true });
    });

    it("still refuses a manager who is Exited", () => {
      expect(checkManager(null, "ravi", company)).toEqual({
        ok: false,
        reason: "manager_not_allowed",
      });
    });

    it("still refuses a manager id that is not in the list", () => {
      expect(checkManager(null, "nobody", company)).toEqual({
        ok: false,
        reason: "manager_required",
      });
    });
  });
});

// 006 Story 10 check 9 (ER-1 red line of 5 Dec 2026): the manager list holds every active person.
// Picking an Employee makes them a Manager in the same save.
describe("managerToPromote", () => {
  it("names an Employee chosen as manager", () => {
    expect(managerToPromote("sara", company)).toEqual(company[2]);
  });

  it("names an Onboarding Employee too", () => {
    expect(managerToPromote("nina", company)).toEqual(company[7]);
  });

  it.each([
    ["a Manager", "arjun"],
    ["an HR Admin", "priya"],
    ["an Exited Manager", "ravi"],
    ["nobody", "nobody"],
  ])("names nobody for %s", (_what, id) => {
    expect(managerToPromote(id, company)).toBeNull();
  });

  it("names nobody for No manager", () => {
    expect(managerToPromote(null, company)).toBeNull();
  });

  it("names nobody for an Exited Employee", () => {
    const withExited = [...company, person("omar", "Omar Ali", "arjun", "employee", "exited")];
    expect(managerToPromote("omar", withExited)).toBeNull();
  });
});

describe("checkRoleChange", () => {
  it("accepts a change to Employee with 0 reports", () => {
    expect(checkRoleChange("employee", 0)).toEqual({ ok: true });
  });

  it("refuses a change to Employee with 1 report", () => {
    expect(checkRoleChange("employee", 1)).toEqual({
      ok: false,
      reason: "role_has_reports",
      count: 1,
    });
  });

  it("refuses a change to Employee with 12 reports", () => {
    expect(checkRoleChange("employee", 12)).toEqual({
      ok: false,
      reason: "role_has_reports",
      count: 12,
    });
  });

  it("accepts a change to Manager with 12 reports", () => {
    expect(checkRoleChange("manager", 12)).toEqual({ ok: true });
  });

  it("refuses an HR Admin with 3 reports changing to Employee", () => {
    // The rule looks only at the new role: an HR Admin moving to Employee is refused the same way.
    expect(checkRoleChange("employee", 3)).toEqual({
      ok: false,
      reason: "role_has_reports",
      count: 3,
    });
  });

  it("accepts a change to HR Admin with reports", () => {
    expect(checkRoleChange("hr_admin", 3)).toEqual({ ok: true });
  });
});

describe("checkExit", () => {
  it("accepts an Active person with 0 reports", () => {
    expect(checkExit("active", 0)).toEqual({ ok: true });
  });

  it("refuses a person with 1 report", () => {
    expect(checkExit("active", 1)).toEqual({ ok: false, reason: "exit_has_reports", count: 1 });
  });

  it("refuses a person with 12 reports", () => {
    expect(checkExit("active", 12)).toEqual({ ok: false, reason: "exit_has_reports", count: 12 });
  });

  it("refuses a person who is already Exited", () => {
    expect(checkExit("exited", 0)).toEqual({ ok: false, reason: "already_exited", count: 0 });
  });

  it("accepts an Onboarding person with 0 reports", () => {
    expect(checkExit("onboarding", 0)).toEqual({ ok: true });
  });

  it("refuses an Onboarding person with reports", () => {
    expect(checkExit("onboarding", 2)).toEqual({ ok: false, reason: "exit_has_reports", count: 2 });
  });

  it("checks already Exited before reports: an Exited person with 2 reports (B2)", () => {
    expect(checkExit("exited", 2)).toEqual({ ok: false, reason: "already_exited", count: 2 });
  });
});

describe("countDirectReports (B3: Exited people are not counted)", () => {
  it("counts 0 when nobody reports to the person", () => {
    expect(countDirectReports("sara", company)).toBe(0);
  });

  it("counts 3 Active reports", () => {
    const team: Person[] = [
      person("boss", "Bina Shah", null, "manager"),
      person("a1", "Amit Jain", "boss", "employee"),
      person("a2", "Anu Roy", "boss", "employee"),
      person("a3", "Asha Pillai", "boss", "employee"),
    ];
    expect(countDirectReports("boss", team)).toBe(3);
  });

  it("counts Active and Onboarding reports but not Exited ones", () => {
    const team: Person[] = [
      person("boss", "Bina Shah", null, "manager"),
      person("a1", "Amit Jain", "boss", "employee"),
      person("a2", "Anu Roy", "boss", "employee"),
      person("o1", "Om Bhat", "boss", "employee", "onboarding"),
      person("x1", "Xena Lal", "boss", "employee", "exited"),
    ];
    expect(countDirectReports("boss", team)).toBe(3);
  });

  it("counts 0 when only Exited people report to the person", () => {
    const team: Person[] = [
      person("boss", "Bina Shah", null, "manager"),
      person("x1", "Xena Lal", "boss", "employee", "exited"),
      person("x2", "Yash Dutt", "boss", "employee", "exited"),
    ];
    expect(countDirectReports("boss", team)).toBe(0);
  });

  it("does not count other people's reports or the person themselves", () => {
    // Arjun's direct reports are Sara and Dev. Kiran and Tara (further down), Arjun himself, and
    // Priya's and Meera's other reports are not counted.
    expect(countDirectReports("arjun", company)).toBe(2);
  });
});
