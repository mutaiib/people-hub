import { addDays } from "@/lib/domain/dates";
import { describe, expect, it } from "vitest";
import { LOG_KINDS } from "@/lib/domain/activity";
import { weekOf } from "@/lib/domain/home";
import { isWorkingDay } from "@/lib/domain/leave-days";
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

  it("gives every sample person a phone and an emergency contact, except a new hire whose task to add them is open (Story 12 check 31)", () => {
    const company = company150();
    const kabir = person(company, "Kabir Das");
    expect(kabir.phone).toBeNull();
    expect(kabir.emergency_contact).toBeNull();
    for (const name of ["Priya Nair", "Arjun Mehta", "Sara Khan", "Vikram Rao", "Meera Iyer"]) {
      expect(person(company, name).phone).toMatch(/^\+91 9\d{4} \d{5}$/);
      expect(person(company, name).emergency_contact).toMatch(/\((spouse|parent|sibling)\), \+91 9\d{4} \d{5}$/);
    }
    const open = company.onboarding_tasks.filter((t) => t.title.startsWith("Add your phone") && t.employee_id && t.done_by === null);
    for (const task of open) expect(company.employees.find((e) => e.id === task.employee_id)?.phone).toBeNull();
    expect(company.employees.filter((e) => e.phone === null)).toHaveLength(open.length);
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

  // 006 Story 11 check 36: every exit says why, with a mix of reasons and a note on some.
  it("gives each Exited person a reason, with a mix of reasons and a short note on some", () => {
    const company = company150();
    const exited = company.employees.filter((e) => e.status === "exited");
    const reasons = ["resigned", "let_go", "retired", "contract_ended", "other"];
    for (const leaver of exited) {
      expect(reasons).toContain(leaver.exit_reason);
      if (leaver.exit_note !== null) expect([...leaver.exit_note].length).toBeLessThanOrEqual(500);
      if (leaver.exit_reason === "other") expect(leaver.exit_note).toBeTruthy();
    }
    expect(new Set(exited.map((e) => e.exit_reason)).size).toBe(exited.length);
    expect(exited.some((e) => e.exit_note !== null)).toBe(true);
    expect(exited.some((e) => e.exit_note === null)).toBe(true);
    for (const e of company.employees.filter((e) => e.status !== "exited")) {
      expect(e.exit_reason).toBeNull();
      expect(e.exit_note).toBeNull();
    }
  });

  it("logs each exit with its reason and last day, never the note", () => {
    const company = company150();
    for (const leaver of company.employees.filter((e) => e.status === "exited")) {
      const [row] = company.activity_log.filter((r) => r.action === "employee.exit" && r.entity_id === leaver.id);
      expect(row.after).toEqual({ status: "exited", exit_date: leaver.exit_date, exit_reason: leaver.exit_reason });
      expect(row.before).toEqual({ status: "active", exit_date: null, exit_reason: null });
      expect(JSON.stringify(row)).not.toContain("exit_note");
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


  it("has 8 template tasks with no employee", () => {
    expect(company150().onboarding_tasks.filter((t) => t.employee_id === null)).toHaveLength(8);
  });

  it("has 8 checklist tasks for each onboarding person and for the one who just finished, and no others", () => {
    const company = company150();
    const onboarding = company.employees.filter((e) => e.status === "onboarding");
    expect(onboarding).toHaveLength(5);
    for (const hire of onboarding) {
      expect(company.onboarding_tasks.filter((t) => t.employee_id === hire.id)).toHaveLength(8);
    }
    expect(company.onboarding_tasks.filter((t) => t.employee_id !== null)).toHaveLength(48);
  });

  it("has 1 policy document", () => {
    expect(company150().policy_documents).toHaveLength(1);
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

// Sample data that fills every screen (006 Story 11 check 20; task T135). For any "today", the
// company has: leave that overlaps this week; a day this week and a day this month with more people
// off than fit; requests waiting for every approver, HR's own team and no-manager requests among
// them; new hires at different stages; Activity log history; and, for each sample person on the
// sign-in list, their own leave coming, waiting and past. Every case is read off the generated set.

const TODAYS = [
  ["a Monday", "2026-12-07"],
  ["a Thursday", "2026-12-03"],
  ["a Friday", "2026-12-11"],
  ["a Saturday", "2026-12-05"],
  ["a Sunday", "2026-12-06"],
  ["a day in the last week of the year", "2026-12-30"],
] as const;

/** More people off on one day than a day can show, so "+N more" appears. */
const MORE_THAN_FIT = 5;

type Request = Company["leave_requests"][number];

function days(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d.toISOString().slice(0, 10) <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

function holidaySet(company: Company): Set<string> {
  return new Set(company.holidays.map((h) => h.holiday_date));
}

/** For each working day from..to, the people off then among `who`, from requests with these statuses. */
function offPerDay(
  company: Company,
  from: string,
  to: string,
  statuses: Request["status"][],
  who: (employeeId: string) => boolean = () => true,
): Map<string, Set<string>> {
  const holidays = holidaySet(company);
  const exited = new Set(company.employees.filter((e) => e.status === "exited").map((e) => e.id));
  const out = new Map<string, Set<string>>();
  for (const day of days(from, to)) {
    if (!isWorkingDay(day, holidays)) continue;
    const people = new Set(
      company.leave_requests
        .filter((r) => statuses.includes(r.status) && r.start_date <= day && r.end_date >= day)
        .map((r) => r.employee_id)
        .filter((id) => !exited.has(id) && who(id)),
    );
    out.set(day, people);
  }
  return out;
}

function most(perDay: Map<string, Set<string>>): number {
  return Math.max(0, ...[...perDay.values()].map((people) => people.size));
}

function monthOfDay(today: string): { start: string; end: string } {
  const [y, m] = today.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { start: `${today.slice(0, 7)}-01`, end };
}

/** The Mon–Fri of the week that holds `today`. */
function workWeek(today: string): { start: string; end: string } {
  const week = weekOf(today);
  return { start: week.start, end: days(week.start, week.end)[4] };
}

describe.each(TODAYS)("the sample data fills every screen, today %s (%s)", (_what, today) => {
  const company = generateCompany({ size: 150, today });
  const id = (name: string) => person(company, name).id;
  const reportOf = (managerName: string) => {
    const managerId = id(managerName);
    const reports = new Set(company.employees.filter((e) => e.manager_id === managerId).map((e) => e.id));
    return (employeeId: string) => reports.has(employeeId);
  };
  const managerOf = new Map(company.employees.map((e) => [e.id, e.manager_id]));
  const pending = company.leave_requests.filter((r) => r.status === "pending");

  it("passes its own checks, the domain rules among them", () => {
    expect(validateCompany(company)).toEqual([]);
  });

  it("(a) has two or more people whose approved leave overlaps this week", () => {
    const week = workWeek(today);
    expect(most(offPerDay(company, week.start, week.end, ["approved"]))).toBeGreaterThanOrEqual(2);
  });

  it(`(b) has a day this week with ${MORE_THAN_FIT} or more people off, for HR and for Arjun's team`, () => {
    const week = workWeek(today);
    expect(most(offPerDay(company, week.start, week.end, ["approved"]))).toBeGreaterThanOrEqual(MORE_THAN_FIT);
    expect(most(offPerDay(company, week.start, week.end, ["approved"], reportOf("Arjun Mehta")))).toBeGreaterThanOrEqual(
      MORE_THAN_FIT,
    );
  });

  it(`(b) has a day this month with ${MORE_THAN_FIT} or more people off, for HR and for Arjun's team`, () => {
    const month = monthOfDay(today);
    expect(most(offPerDay(company, month.start, month.end, ["approved", "pending"]))).toBeGreaterThanOrEqual(MORE_THAN_FIT);
    expect(
      most(offPerDay(company, month.start, month.end, ["approved", "pending"], reportOf("Arjun Mehta"))),
    ).toBeGreaterThanOrEqual(MORE_THAN_FIT);
  });

  it("(b) has someone on Arjun's team off in the next two weeks, so his Who's off is never empty (owner, 5 Dec 2026)", () => {
    expect(most(offPerDay(company, today, addDays(today, 13), ["approved"], reportOf("Arjun Mehta")))).toBeGreaterThanOrEqual(1);
  });

  it("(b) shows Meera's and Vikram's teams off this week too", () => {
    const week = workWeek(today);
    for (const manager of ["Meera Iyer", "Vikram Rao"]) {
      expect(most(offPerDay(company, week.start, week.end, ["approved"], reportOf(manager))), manager).toBeGreaterThanOrEqual(1);
    }
  });

  it("(c) has requests waiting, from today on, for every manager on the sign-in list", () => {
    for (const manager of ["Arjun Mehta", "Meera Iyer", "Vikram Rao", "Priya Nair"]) {
      const waiting = pending.filter((r) => managerOf.get(r.employee_id) === id(manager) && r.start_date >= today);
      expect(waiting.length, manager).toBeGreaterThanOrEqual(1);
    }
  });

  it("(c) has requests waiting for HR from people with no manager, and from HR's own team", () => {
    const noManager = pending.filter((r) => managerOf.get(r.employee_id) === null);
    expect(noManager.length).toBeGreaterThanOrEqual(1);
    const hrTeam = pending.filter((r) => managerOf.get(r.employee_id) === id("Priya Nair"));
    expect(hrTeam.length).toBeGreaterThanOrEqual(1);
  });

  it("(c) has requests waiting with managers, for HR to count", () => {
    const withManagers = pending.filter((r) => {
      const managerId = managerOf.get(r.employee_id);
      return managerId !== null && managerId !== id("Priya Nair");
    });
    expect(withManagers.length).toBeGreaterThanOrEqual(3);
  });

  it("(d) has new hires at different stages: none done, part done with one late, nearly done, and one who just finished", () => {
    const tasksOf = (employeeId: string) => company.onboarding_tasks.filter((t) => t.employee_id === employeeId);
    const stage = (employeeId: string) => {
      const tasks = tasksOf(employeeId);
      const done = tasks.filter((t) => t.done_by !== null).length;
      const late = tasks.filter((t) => t.done_by === null && t.due_date !== null && t.due_date < today).length;
      return { done, late, total: tasks.length };
    };
    const hires = company.employees.filter((e) => e.status === "onboarding").map((e) => stage(e.id));
    expect(hires.some((h) => h.done === 0 && h.late === 0)).toBe(true);
    expect(hires.some((h) => h.done > 0 && h.done < h.total - 1 && h.late === 1)).toBe(true);
    expect(hires.some((h) => h.done === h.total - 1 && h.late === 0)).toBe(true);
    // Kabir, the new hire on the sign-in list, has one task late, so his checklist shows it.
    expect(stage(id("Kabir Das")).late).toBe(1);

    const finished = company.employees.filter(
      (e) => e.status === "active" && tasksOf(e.id).length === 8 && stage(e.id).done === 8,
    );
    expect(finished).toHaveLength(1);
  });

  it("(e) has Activity log rows over the past weeks, of several kinds, all before today", () => {
    const log = company.activity_log;
    const dayOf = (row: (typeof log)[number]) => new Date(row.created_at).toISOString().slice(0, 10);
    expect(log.length).toBeGreaterThanOrEqual(20);
    expect(new Set(log.map((row) => row.action)).size).toBeGreaterThanOrEqual(5);
    for (const row of log) {
      expect(LOG_KINDS, row.action).toContain(row.action);
      expect(row.action).not.toBe("demo.reset");
      expect(dayOf(row) < today, `${row.action} at ${row.created_at}`).toBe(true);
    }
    const weekAgo = Date.parse(`${today}T00:00:00Z`) - 7 * 864e5;
    const recent = log.filter((row) => Date.parse(row.created_at) >= weekAgo);
    expect(recent.length, "rows in the last 7 days, for What's changed").toBeGreaterThanOrEqual(3);
    const oldest = Math.min(...log.map((row) => Date.parse(row.created_at)));
    expect(Date.parse(`${today}T00:00:00Z`) - oldest, "history goes back weeks").toBeGreaterThan(21 * 864e5);
  });

  it("(e) names in each log row a person who exists and a thing that exists", () => {
    const people = new Set(company.employees.map((e) => e.id));
    const things = new Map<string, Set<string>>([
      ["employee", people],
      ["leave_request", new Set(company.leave_requests.map((r) => r.id))],
      ["onboarding_task", new Set(company.onboarding_tasks.map((t) => t.id))],
      ["holiday", new Set(company.holidays.map((h) => h.id))],
    ]);
    for (const row of company.activity_log) {
      expect(people.has(row.actor_id), row.action).toBe(true);
      expect(things.get(row.entity_type)?.has(row.entity_id), `${row.action} ${row.entity_type}`).toBe(true);
    }
  });

  it("(e) logs each decided request once, by the one who decided it", () => {
    for (const request of company.leave_requests.filter((r) => r.status === "approved" || r.status === "rejected")) {
      const rows = company.activity_log.filter((row) => row.entity_id === request.id && row.action === `leave.${request.status === "approved" ? "approve" : "reject"}`);
      expect(rows, request.id).toHaveLength(1);
      expect(rows[0].actor_id).toBe(request.decided_by);
    }
  });

  it.each(SIGN_IN_USERS.map((u) => [u.full_name]))("(f) gives %s their own leave coming, waiting and past", (name) => {
    const own = company.leave_requests.filter((r) => r.employee_id === id(name));
    expect(own.some((r) => r.status === "approved" && r.start_date > today), "coming").toBe(true);
    expect(own.some((r) => r.status === "pending" && r.start_date >= today), "waiting").toBe(true);
    expect(own.some((r) => r.status === "approved" && r.end_date < today), "past").toBe(true);
  });

  // Owner audit, 6 Dec 2026 (006 Story 12 check 31): no demo date on a weekend or a company holiday.
  it("puts no join date, exit date, task due date or leave date on a weekend or a company holiday", () => {
    const holidays = holidaySet(company);
    const off = (date: string | null) => date !== null && !isWorkingDay(date, holidays);
    expect(company.employees.filter((e) => off(e.join_date)).map((e) => `${e.full_name} joins ${e.join_date}`)).toEqual([]);
    expect(company.employees.filter((e) => off(e.exit_date)).map((e) => `${e.full_name} leaves ${e.exit_date}`)).toEqual([]);
    expect(company.onboarding_tasks.filter((t) => off(t.due_date)).map((t) => `${t.title} due ${t.due_date}`)).toEqual([]);
    expect(company.leave_requests.filter((r) => off(r.start_date) || off(r.end_date)).map((r) => r.id)).toEqual([]);
  });

  it("keeps a past date past and a coming one coming when it moves off a weekend", () => {
    // The new hires who joined before today have still joined, and the one who joins next week has not.
    const hires = company.employees.filter((e) => e.status === "onboarding").map((e) => e.join_date);
    expect(hires.filter((date) => date <= today)).toHaveLength(4);
    expect(hires.filter((date) => date > today)).toHaveLength(1);
    expect(company.employees.filter((e) => e.exit_date !== null && e.exit_date >= today)).toEqual([]);
  });

  it("gives the first person in the People list leave of their own, past and coming", () => {
    // The People list is in name order; it hides no one who is still here.
    const first = company.employees
      .filter((e) => e.status !== "exited")
      .sort((a, b) => (a.full_name < b.full_name ? -1 : a.full_name > b.full_name ? 1 : 0))[0];
    const own = company.leave_requests.filter((r) => r.employee_id === first.id);
    expect(own.some((r) => r.status === "approved" && r.end_date < today), `${first.full_name}: past`).toBe(true);
    expect(own.some((r) => r.status === "approved" && r.start_date > today), `${first.full_name}: coming`).toBe(true);
  });

  it("keeps the six sign-in users, their roles and their teams", () => {
    expect(signInUsers(company)).toEqual(SIGN_IN_USERS.map((user) => expect.objectContaining(user)));
    expect(reportsOf(company, "Arjun Mehta")).toHaveLength(8);
    expect(reportsOf(company, "Meera Iyer")).toHaveLength(12);
  });
});
