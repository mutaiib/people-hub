// Checks a generated sample company before it is loaded (contracts/seed.md, step 5).
// Pure: no database, no clock. The expected numbers come from data-model.md, "Sample data".

import type { Company, EmployeeRow, LeaveRequestRow } from "@/lib/seed/generate";

/** The six sign-in users, in sign-in order. */
const SIGN_IN_USERS = [
  { name: "Priya Nair", role: "hr_admin", status: "active", note: "HR Admin" },
  { name: "Arjun Mehta", role: "manager", status: "active", note: "Manager of a team of 8" },
  { name: "Sara Khan", role: "employee", status: "active", note: "Employee on Arjun's team" },
  { name: "Vikram Rao", role: "manager", status: "active", note: "Manager with no manager" },
  { name: "Kabir Das", role: "employee", status: "onboarding", note: "New hire, still onboarding" },
  { name: "Meera Iyer", role: "manager", status: "active", note: "Manager with 12 direct reports" },
];

// Salary and government ID numbers are never stored (FR-020).
const BANNED_FIELD = /salary|aadhaar|passport|(^|_)pan(_|$)/i;

export function validateCompany(company: Company): string[] {
  return [
    ...countProblems(company),
    ...emailProblems(company),
    ...loopProblems(company),
    ...signInProblems(company),
    ...edgeCaseProblems(company),
    ...leaveProblems(company),
    ...bannedFieldProblems(company),
  ];
}

function countProblems(company: Company): string[] {
  const { employees, leave_types, leave_allocations, onboarding_tasks } = company;
  const withStatus = (status: EmployeeRow["status"]) =>
    employees.filter((e) => e.status === status).length;
  const exited = withStatus("exited");
  const paidTypes = leave_types.filter((t) => t.days_per_year !== null).length;
  const templates = onboarding_tasks.filter((t) => t.employee_id === null).length;

  // [what, found, expected]
  const counts: [string, number, number][] = [
    ["departments", company.departments.length, 6],
    ["onboarding employees", withStatus("onboarding"), 5],
    ["exited employees", exited, 3],
    ["HR admins", employees.filter((e) => e.role === "hr_admin").length, 2],
    ["leave types", leave_types.length, 4],
    // Everyone for 2026, and everyone not Exited for 2027.
    ["leave allocations", leave_allocations.length, paidTypes * (2 * employees.length - exited)],
    ["leave requests", company.leave_requests.length, 20],
    ["template tasks", templates, 8],
    ["checklist tasks", onboarding_tasks.length - templates, 40],
    ["policy documents", company.policy_documents.length, 1],
    ["activity log rows", company.activity_log.length, 0],
  ];

  return counts
    .filter(([, found, expected]) => found !== expected)
    .map(([what, found, expected]) => `Expected ${expected} ${what}, found ${found}.`);
}

function emailProblems(company: Company): string[] {
  const seen = new Set<string>();
  return company.employees.flatMap((employee) => {
    const email = employee.work_email.toLowerCase();
    if (seen.has(email)) return [`Two employees share the email ${email}.`];
    seen.add(email);
    return [];
  });
}

function loopProblems(company: Company): string[] {
  const byId = new Map(company.employees.map((e) => [e.id, e]));
  return company.employees.flatMap((employee) => {
    const seen = new Set<string>();
    let managerId = employee.manager_id;
    while (managerId !== null && !seen.has(managerId)) {
      if (managerId === employee.id) return [`${employee.full_name} is in a reporting loop.`];
      seen.add(managerId);
      managerId = byId.get(managerId)?.manager_id ?? null;
    }
    return [];
  });
}

function signInProblems(company: Company): string[] {
  const listed = company.employees.filter((e) => e.demo_login_order !== null);
  const problems = listed
    .filter((e) => e.status === "exited")
    .map((e) => `${e.full_name} has exited but is on the sign-in list.`);

  if (listed.length !== SIGN_IN_USERS.length) {
    problems.push(`Expected ${SIGN_IN_USERS.length} sign-in users, found ${listed.length}.`);
  }

  SIGN_IN_USERS.forEach((user, i) => {
    const found = listed.some(
      (e) =>
        e.demo_login_order === i + 1 &&
        e.full_name === user.name &&
        e.role === user.role &&
        e.status === user.status &&
        e.demo_login_note === user.note,
    );
    if (!found) problems.push(`Sign-in user ${i + 1}, ${user.name}, is missing or wrong.`);
  });

  return problems;
}

function edgeCaseProblems(company: Company): string[] {
  const named = (name: string) => company.employees.find((e) => e.full_name === name);
  const reportsOf = (id: string) => company.employees.filter((e) => e.manager_id === id);
  const problems: string[] = [];

  if (named("Vikram Rao")?.manager_id !== null) problems.push("Vikram Rao must have no manager.");

  const kabir = named("Kabir Das");
  const arjun = named("Arjun Mehta");
  if (!kabir || !arjun || kabir.status !== "onboarding" || kabir.manager_id !== arjun.id) {
    problems.push("Kabir Das must be onboarding and report to Arjun Mehta.");
  }

  for (const leaver of company.employees.filter((e) => e.status === "exited")) {
    if (reportsOf(leaver.id).length > 0) {
      problems.push(`${leaver.full_name} has exited but still has reports.`);
    }
  }

  const meera = named("Meera Iyer");
  if (!meera || reportsOf(meera.id).length !== 12) {
    problems.push("Meera Iyer must have exactly 12 direct reports.");
  }

  return problems;
}

function leaveProblems(company: Company): string[] {
  const problems = company.leave_requests
    .filter((r) => r.decided_by === r.employee_id)
    .map((r) => `Leave request ${r.id} was decided by the person who asked.`);

  // Rejected and cancelled requests take no days.
  const live = company.leave_requests.filter(
    (r) => r.status === "pending" || r.status === "approved",
  );

  live.forEach((request, i) => {
    const clash = live
      .slice(i + 1)
      .some(
        (other) =>
          other.employee_id === request.employee_id &&
          other.start_date <= request.end_date &&
          request.start_date <= other.end_date,
      );
    if (clash) problems.push(`Leave request ${request.id} overlaps another for the same person.`);
  });

  const holidays = new Set(company.holidays.map((h) => h.holiday_date));
  const used = new Map<string, number>();
  for (const request of live) {
    const type = company.leave_types.find((t) => t.id === request.leave_type_id);
    // No yearly allowance, so nothing to run out of.
    if (type?.days_per_year === null) continue;
    const year = Number(request.start_date.slice(0, 4));
    const key = `${request.employee_id} ${request.leave_type_id} ${year}`;
    used.set(key, (used.get(key) ?? 0) + daysTaken(request, holidays));
  }

  for (const [key, days] of used) {
    const allowance = company.leave_allocations.find(
      (a) => `${a.employee_id} ${a.leave_type_id} ${a.year}` === key,
    );
    if (days > (allowance?.days ?? 0)) {
      problems.push(`Leave for employee, type and year ${key} is above the allowance.`);
    }
  }

  return problems;
}

/** Days a request takes: weekends and holidays are free, and a half day counts as 0.5 (LV-3). */
function daysTaken(request: LeaveRequestRow, holidays: Set<string>): number {
  let days = 0;
  const day = new Date(`${request.start_date}T00:00:00Z`);
  for (let date = request.start_date; date <= request.end_date; date = day.toISOString().slice(0, 10)) {
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    if (!weekend && !holidays.has(date)) days += request.half_day ? 0.5 : 1;
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return days;
}

function bannedFieldProblems(company: Company): string[] {
  return Object.entries(company).flatMap(([table, rows]) =>
    [...new Set((rows as object[]).flatMap((row) => Object.keys(row)))]
      .filter((field) => BANNED_FIELD.test(field))
      .map((field) => `Table ${table} has a banned field: ${field}.`),
  );
}
