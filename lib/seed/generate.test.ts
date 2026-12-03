import { describe, expect, it } from "vitest";
import { generateCompany } from "@/lib/seed/generate";
import { validateCompany } from "@/lib/seed/validate";
import { HOLIDAYS_2026, HOLIDAYS_2027 } from "@/lib/seed/holidays";

// One array per table, named and shaped like the tables in data-model.md.
const TODAY = "2026-12-03";

const company150 = () => generateCompany({ size: 150, today: TODAY });
const company500 = () => generateCompany({ size: 500, today: TODAY });

// The six sign-in users from data-model.md.
const SIGN_IN_USERS = [
  { demo_login_order: 1, full_name: "Priya Nair", role: "hr_admin", status: "active", demo_login_note: "HR Admin" },
  { demo_login_order: 2, full_name: "Arjun Mehta", role: "manager", status: "active", demo_login_note: "Manager of a team of 8" },
  { demo_login_order: 3, full_name: "Sara Khan", role: "employee", status: "active", demo_login_note: "Employee on Arjun's team" },
  { demo_login_order: 4, full_name: "Vikram Rao", role: "manager", status: "active", demo_login_note: "Manager with no manager" },
  { demo_login_order: 5, full_name: "Kabir Das", role: "employee", status: "onboarding", demo_login_note: "New hire, still onboarding" },
  { demo_login_order: 6, full_name: "Meera Iyer", role: "manager", status: "active", demo_login_note: "Manager with 12 direct reports" },
];

type Company = ReturnType<typeof generateCompany>;

function person(company: Company, fullName: string) {
  const matches = company.employees.filter((e) => e.full_name === fullName);
  expect(matches).toHaveLength(1);
  return matches[0];
}

function reportsOf(company: Company, fullName: string) {
  const manager = person(company, fullName);
  return company.employees.filter((e) => e.manager_id === manager.id);
}

function countByStatus(company: Company, status: string) {
  return company.employees.filter((e) => e.status === status).length;
}

function signInUsers(company: Company) {
  return company.employees
    .filter((e) => e.demo_login_order != null)
    .sort((a, b) => Number(a.demo_login_order) - Number(b.demo_login_order))
    .map((e) => ({
      id: e.id,
      demo_login_order: e.demo_login_order,
      full_name: e.full_name,
      role: e.role,
      status: e.status,
      demo_login_note: e.demo_login_note,
    }));
}

describe("generateCompany, size 150", () => {
  it("has 6 departments", () => {
    expect(company150().departments).toHaveLength(6);
  });

  it("has exactly 150 employees", () => {
    expect(company150().employees).toHaveLength(150);
  });

  it("has 2 HR admins", () => {
    expect(company150().employees.filter((e) => e.role === "hr_admin")).toHaveLength(2);
  });

  it("has exactly 142 active, 5 onboarding and 3 exited people", () => {
    const company = company150();
    expect(countByStatus(company, "active")).toBe(142);
    expect(countByStatus(company, "onboarding")).toBe(5);
    expect(countByStatus(company, "exited")).toBe(3);
  });

  it("has the six sign-in users, in order, with their labels", () => {
    expect(signInUsers(company150())).toEqual(
      SIGN_IN_USERS.map((user) => expect.objectContaining(user)),
    );
  });

  it("gives Vikram no manager", () => {
    expect(person(company150(), "Vikram Rao").manager_id).toBeNull();
  });

  it("gives Meera exactly 12 direct reports", () => {
    expect(reportsOf(company150(), "Meera Iyer")).toHaveLength(12);
  });

  it("gives Arjun 8 direct reports, including Sara and Kabir", () => {
    const names = reportsOf(company150(), "Arjun Mehta").map((e) => e.full_name);
    expect(names).toHaveLength(8);
    expect(names).toContain("Sara Khan");
    expect(names).toContain("Kabir Das");
  });

  it("has Kabir still onboarding", () => {
    expect(person(company150(), "Kabir Das").status).toBe("onboarding");
  });

  it("gives no Exited person any reports or a place on the sign-in list", () => {
    const company = company150();
    const exited = company.employees.filter((e) => e.status === "exited");
    expect(exited).toHaveLength(3);
    for (const leaver of exited) {
      expect(company.employees.filter((e) => e.manager_id === leaver.id)).toHaveLength(0);
      expect(leaver.demo_login_order).toBeNull();
    }
  });

  it("gives everyone a unique email ending in @peoplehub.example", () => {
    const emails = company150().employees.map((e) => e.work_email.toLowerCase());
    expect(new Set(emails).size).toBe(150);
    for (const email of emails) expect(email).toMatch(/^[^@\s]+@peoplehub\.example$/);
  });

  it("makes no one their own manager, and the reporting tree has no loops", () => {
    const company = company150();
    const byId = new Map(company.employees.map((e) => [e.id, e]));
    expect(byId.size).toBe(150);
    for (const employee of company.employees) {
      const seen = new Set([employee.id]);
      let managerId = employee.manager_id;
      while (managerId !== null) {
        expect(seen.has(managerId), `loop above ${employee.full_name}`).toBe(false);
        seen.add(managerId);
        const manager = byId.get(managerId);
        expect(manager, `unknown manager above ${employee.full_name}`).toBeDefined();
        managerId = manager!.manager_id;
      }
    }
  });

  it("has 4 leave types: Annual 18, Sick 10, Casual 6, and Unpaid with no allowance", () => {
    const types = company150().leave_types.map((t) => [t.name, t.days_per_year]);
    expect(types).toHaveLength(4);
    expect(Object.fromEntries(types)).toEqual({ Annual: 18, Sick: 10, Casual: 6, Unpaid: null });
  });

  it("has exactly 891 allocations: 3 paid types for 150 people in 2026 and 147 in 2027", () => {
    const company = company150();
    const paid = company.leave_types.filter((t) => t.days_per_year !== null).map((t) => t.id);
    expect(paid).toHaveLength(3);
    expect(company.leave_allocations).toHaveLength(891);

    const everyone = company.employees.map((e) => e.id);
    const notExited = company.employees.filter((e) => e.status !== "exited").map((e) => e.id);
    expect(notExited).toHaveLength(147);

    const keys = (year: number, ids: string[]) =>
      ids.flatMap((id) => paid.map((type) => `${year}|${id}|${type}`));
    expect(
      company.leave_allocations.map((a) => `${a.year}|${a.employee_id}|${a.leave_type_id}`).sort(),
    ).toEqual([...keys(2026, everyone), ...keys(2027, notExited)].sort());
  });

  it("has exactly 20 leave requests", () => {
    expect(company150().leave_requests).toHaveLength(20);
  });

  it("has 8 template tasks with no employee", () => {
    expect(company150().onboarding_tasks.filter((t) => t.employee_id === null)).toHaveLength(8);
  });

  it("has 8 checklist tasks for each onboarding person, and no others", () => {
    const company = company150();
    const onboarding = company.employees.filter((e) => e.status === "onboarding");
    expect(onboarding).toHaveLength(5);
    for (const hire of onboarding) {
      expect(company.onboarding_tasks.filter((t) => t.employee_id === hire.id)).toHaveLength(8);
    }
    expect(company.onboarding_tasks.filter((t) => t.employee_id !== null)).toHaveLength(40);
  });

  it("has 1 policy document", () => {
    expect(company150().policy_documents).toHaveLength(1);
  });

  it("has an empty activity log", () => {
    expect(company150().activity_log).toEqual([]);
  });

  it("returns deeply equal data for the same inputs", () => {
    expect(company150()).toStrictEqual(company150());
  });
});

describe("generateCompany, size 500", () => {
  it("has exactly 500 employees: 492 active, 5 onboarding and 3 exited", () => {
    const company = company500();
    expect(company.employees).toHaveLength(500);
    expect(countByStatus(company, "active")).toBe(492);
    expect(countByStatus(company, "onboarding")).toBe(5);
    expect(countByStatus(company, "exited")).toBe(3);
  });

  it("has the same six sign-in users as size 150, ids included", () => {
    const users = signInUsers(company500());
    expect(users).toHaveLength(6);
    expect(users).toEqual(signInUsers(company150()));
  });
});

describe("generateCompany output passes its own checks", () => {
  it.each([150, 500])("has no problems at size %i", (size) => {
    expect(validateCompany(generateCompany({ size, today: TODAY }))).toEqual([]);
  });
});

describe("holidays", () => {
  const dates = [...HOLIDAYS_2026, ...HOLIDAYS_2027].map((h) => h.holiday_date);

  it("has 26 January in both years", () => {
    expect(dates).toContain("2026-01-26");
    expect(dates).toContain("2027-01-26");
  });

  it("repeats no date", () => {
    expect(new Set(dates).size).toBe(dates.length);
  });
});
