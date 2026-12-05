// Checks a generated sample company before it is loaded (contracts/seed.md, step 5).
// Pure: no database, no clock. The expected numbers come from data-model.md, "Sample data".

import { LOG_KINDS } from "@/lib/domain/activity";
import { RESET_ACTION } from "@/lib/domain/demo-reset";
import { EXIT_NOTE_MAX, isExitReason } from "@/lib/domain/exit-input";
import { daysGiven } from "@/lib/domain/leave-balance";
import { countWorkingDays } from "@/lib/domain/leave-days";
import type { Company, EmployeeRow } from "@/lib/seed/generate";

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
    ...exitProblems(company),
    ...leaveProblems(company),
    ...logProblems(company),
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
    ["template tasks", templates, 8],
    // Eight for each of the five onboarding people and for the one who just finished (006 T135).
    ["checklist tasks", onboarding_tasks.length - templates, 48],
    ["policy documents", company.policy_documents.length, 1],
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

/**
 * Every exit says why (006 Story 11 check 36): an Exited person has one of the five reasons, a note
 * of at most 500 characters, and a note when the reason is "other". Nobody else has either.
 */
function exitProblems(company: Company): string[] {
  return company.employees.flatMap((e) => {
    if (e.status !== "exited") {
      return e.exit_reason !== null || e.exit_note !== null ? [`${e.full_name} has not exited but has an exit reason or note.`] : [];
    }
    const problems: string[] = [];
    if (!isExitReason(e.exit_reason)) problems.push(`${e.full_name} has exited with no known reason.`);
    if (e.exit_note !== null && [...e.exit_note].length > EXIT_NOTE_MAX) {
      problems.push(`${e.full_name}'s exit note is over ${EXIT_NOTE_MAX} characters.`);
    }
    if (e.exit_reason === "other" && !e.exit_note?.trim()) problems.push(`${e.full_name} left for another reason with no note.`);
    return problems;
  });
}

/**
 * Every request keeps the domain rules (006 Story 11 check 20): no one decides their own; a decided
 * request names its approver (the person's manager, or an HR Admin when they have none) and a waiting
 * or cancelled one names nobody; it starts on or after the person joined and takes at least one
 * working day; one person's waiting and approved leave never overlap; and the days fit the days
 * given, cut for a late joiner (lib/domain/leave-balance.ts).
 */
function leaveProblems(company: Company): string[] {
  const byId = new Map(company.employees.map((e) => [e.id, e]));
  const hrAdmins = new Set(company.employees.filter((e) => e.role === "hr_admin").map((e) => e.id));
  const holidays = new Set(company.holidays.map((h) => h.holiday_date));
  const problems: string[] = [];

  for (const r of company.leave_requests) {
    const requester = byId.get(r.employee_id);
    if (r.decided_by === r.employee_id) {
      problems.push(`Leave request ${r.id} was decided by the person who asked.`);
    }
    const decided = r.status === "approved" || r.status === "rejected";
    if (decided) {
      const approverOk =
        r.decided_by !== null &&
        r.decided_by !== r.employee_id &&
        (requester?.manager_id ? r.decided_by === requester.manager_id : hrAdmins.has(r.decided_by));
      if (!approverOk) problems.push(`Leave request ${r.id} was decided by someone who is not its approver.`);
    } else if (r.decided_by !== null || r.decided_at !== null) {
      problems.push(`Leave request ${r.id} is ${r.status === "pending" ? "waiting" : r.status} but names a decider.`);
    }
    if (requester && r.start_date < requester.join_date) {
      problems.push(`Leave request ${r.id} starts before ${requester.full_name} joined.`);
    }
    if (r.end_date < r.start_date || r.start_date.slice(0, 4) !== r.end_date.slice(0, 4)) {
      problems.push(`Leave request ${r.id} does not stay inside one year.`);
    }
    if (countWorkingDays(r.start_date, r.end_date, r.half_day, holidays) === 0) {
      problems.push(`Leave request ${r.id} takes no working days.`);
    }
  }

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

  const used = new Map<string, number>();
  for (const request of live) {
    const type = company.leave_types.find((t) => t.id === request.leave_type_id);
    // No yearly allowance, so nothing to run out of.
    if (type?.days_per_year === null) continue;
    const year = Number(request.start_date.slice(0, 4));
    const key = `${request.employee_id} ${request.leave_type_id} ${year}`;
    used.set(key, (used.get(key) ?? 0) + countWorkingDays(request.start_date, request.end_date, request.half_day, holidays));
  }

  for (const [key, days] of used) {
    const [employeeId, leaveTypeId, yearText] = key.split(" ");
    const year = Number(yearText);
    const own = company.leave_allocations.find(
      (a) => a.employee_id === employeeId && a.leave_type_id === leaveTypeId && a.year === year,
    );
    const type = company.leave_types.find((t) => t.id === leaveTypeId);
    const given = daysGiven(
      own ? { leaveTypeId, year, days: own.days } : null,
      // A year with no allocation row has nothing given.
      own ? (type?.days_per_year ?? null) : 0,
      byId.get(employeeId)?.join_date ?? null,
      year,
    ).days;
    if (given !== null && days > given) {
      problems.push(`Leave for employee, type and year ${key} is above the allowance.`);
    }
  }

  return problems;
}

/** Every log row is a kind the log knows, never a reset, by a person who exists. */
function logProblems(company: Company): string[] {
  const people = new Set(company.employees.map((e) => e.id));
  return company.activity_log.flatMap((row) => [
    ...(LOG_KINDS.includes(row.action) && row.action !== RESET_ACTION
      ? []
      : [`Log row ${row.entity_type} ${row.entity_id} has the action ${row.action}, which the sample may not write.`]),
    ...(people.has(row.actor_id) ? [] : [`Log row ${row.action} ${row.entity_id} names an actor who is nobody.`]),
  ]);
}

function bannedFieldProblems(company: Company): string[] {
  return Object.entries(company).flatMap(([table, rows]) =>
    [...new Set((rows as object[]).flatMap((row) => Object.keys(row)))]
      .filter((field) => BANNED_FIELD.test(field))
      .map((field) => `Table ${table} has a banned field: ${field}.`),
  );
}
