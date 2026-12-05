import "server-only";
import { cache } from "react";
import { sql } from "./db";
import { assertGrant, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import type { OrgChartRow } from "@/lib/domain/org-tree";
import type { ExitReason } from "@/lib/domain/exit-input";
import type { EmployeeStatus, Role } from "@/lib/types";

// The People reads (002 contracts/changes.md section 4). Each takes a grant first and checks it.

type Department = { id: string; name: string };

/** Every department, by name. */
export async function listDepartments(grant: Grant): Promise<Department[]> {
  assertGrant(grant, "employee.list", "employee.create", "employee.edit");
  return sql<Department[]>`
    select id, name
    from departments
    order by name
  `;
}

/** Everyone who has not left, with their manager's id, in one query (006 Story 11 check 39). Same grant as the list. */
export async function listOrgChart(grant: Grant): Promise<OrgChartRow[]> {
  assertGrant(grant, "employee.list");
  return sql<OrgChartRow[]>`
    select
      e.id,
      e.full_name as "fullName",
      e.job_title as "jobTitle",
      d.name as "departmentName",
      e.manager_id as "managerId",
      e.status
    from employees e
    join departments d on d.id = e.department_id
    where e.status <> 'exited'
    order by e.full_name, e.id
  `;
}

type DirectoryFilter = {
  q: string | null;
  departmentId: string | null;
  status: EmployeeStatus | null;
};

type DirectoryRow = {
  id: string;
  fullName: string;
  jobTitle: string;
  status: EmployeeStatus;
  /** YYYY-MM-DD, so People can say "Joined" or "Joins" (006 Story 11, T152); the profile shows it too. */
  joinDate: string;
  /** The last working day, YYYY-MM-DD, for an Exited person (006 Story 11 check 36); else null. */
  exitDate: string | null;
  /**
   * Why an Exited person left: only with HR's reason grant (listDirectory). Null for everyone
   * else, for anyone not Exited, and for exits saved before it was asked.
   */
  exitReason: ExitReason | null;
  departmentName: string;
  managerId: string | null;
  managerName: string | null;
};

/** The most people the directory shows at once (amendment B12). */
export const DIRECTORY_LIMIT = 50;

/** Which rows of the directory to read: skip `offset` people, then take at most `limit`. */
/** The most rows the CSV export reads, in one read (code review, 006 Story 11). */
export const EXPORT_LIMIT = 5000;
/** `isExport`: the CSV export, which may read up to EXPORT_LIMIT rows at once; a screen reads up to DIRECTORY_LIMIT. */
export type DirectoryWindow = { offset: number; limit: number; isExport?: boolean };

const FIRST_PAGE: DirectoryWindow = { offset: 0, limit: DIRECTORY_LIMIT };

/**
 * The directory rows that pass the filters, by name, one window of them, and how many people pass in
 * all. With no status, Onboarding and Active only; Exited only when that status is chosen. With no
 * search and no filter that is every current person, A to Z (006 Story 11 check 1). The window
 * defaults to the first DIRECTORY_LIMIT people; its limit is never above that, except for the CSV
 * export (`isExport`), which reads up to EXPORT_LIMIT in one read. A window past the last
 * match gives no rows and the total from one count with the same filters.
 * No contact details and no exit note: this list goes to everyone who is signed in. Why an Exited
 * person left is HR's only (006 Story 11 check 36): it is read only when `reasonGrant`, HR's
 * `employee.create` grant (HR Admin, no target, as the CSV export asks), is given; otherwise the
 * database is asked for null, and the rows carry null all the same.
 */
export async function listDirectory(
  grant: Grant,
  { q, departmentId, status }: DirectoryFilter,
  window: DirectoryWindow = FIRST_PAGE,
  reasonGrant?: Grant,
): Promise<{ rows: DirectoryRow[]; total: number }> {
  assertGrant(grant, "employee.list");
  if (reasonGrant !== undefined) assertGrant(reasonGrant, "employee.create");
  const showReason = reasonGrant !== undefined;
  const most = window.isExport ? EXPORT_LIMIT : DIRECTORY_LIMIT;
  const limit = Number.isInteger(window.limit) && window.limit >= 1 && window.limit <= most ? window.limit : DIRECTORY_LIMIT;
  const offset = Number.isInteger(window.offset) && window.offset >= 0 ? window.offset : 0;
  // \, % and _ are escaped, so what was typed matches itself.
  const pattern = q === null ? null : `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  // count(*) over () counts every match, before the limit. The database gives it as text.
  const found = await sql<(DirectoryRow & { total: string })[]>`
    select
      e.id,
      e.full_name as "fullName",
      e.job_title as "jobTitle",
      e.status,
      e.join_date::text as "joinDate",
      e.exit_date::text as "exitDate",
      case when ${showReason}::boolean then e.exit_reason end as "exitReason",
      d.name as "departmentName",
      m.id as "managerId",
      m.full_name as "managerName",
      count(*) over () as total
    from employees e
    join departments d on d.id = e.department_id
    left join employees m on m.id = e.manager_id
    where (${pattern}::text is null or e.full_name ilike ${pattern} or e.work_email ilike ${pattern})
      and (${departmentId}::uuid is null or e.department_id = ${departmentId}::uuid)
      and case
        when ${status}::text is null then e.status in ('onboarding', 'active')
        else e.status::text = ${status}::text
      end
    order by e.full_name, e.work_email
    limit ${limit} offset ${offset}
  `;
  if (found.length === 0 && offset > 0) {
    // Past the last page: no row carries the count, so count the same matches once.
    const counted = await sql<{ total: string }[]>`
      select count(*) as total
      from employees e
      join departments d on d.id = e.department_id
      where (${pattern}::text is null or e.full_name ilike ${pattern} or e.work_email ilike ${pattern})
        and (${departmentId}::uuid is null or e.department_id = ${departmentId}::uuid)
        and case
          when ${status}::text is null then e.status in ('onboarding', 'active')
          else e.status::text = ${status}::text
        end
    `;
    return { rows: [], total: Number(counted[0]?.total ?? 0) };
  }
  const total = Number(found[0]?.total ?? 0);
  const rows = found.map((match): DirectoryRow => {
    const row: DirectoryRow & { total?: string } = { ...match, exitReason: showReason ? match.exitReason : null };
    delete row.total;
    return row;
  });
  return { rows, total };
}

type DepartmentCount = Department & { count: number };

/** Every department, by name, with how many Onboarding and Active people are in it (B12). */
export async function listDepartmentCounts(grant: Grant): Promise<DepartmentCount[]> {
  assertGrant(grant, "employee.list");
  // The statuses sit in the join, so a department with nobody stays. The database gives counts as text.
  const found = await sql<(Department & { count: string })[]>`
    select d.id, d.name, count(e.id) as count
    from departments d
    left join employees e on e.department_id = d.id and e.status in ('onboarding', 'active')
    group by d.id, d.name
    order by d.name
  `;
  return found.map((department) => ({ ...department, count: Number(department.count) }));
}

type DirectReport = { id: string; fullName: string; jobTitle: string; status: EmployeeStatus; joinDate: string };

type ProfileFields = {
  id: string;
  fullName: string;
  workEmail: string;
  jobTitle: string;
  role: Role;
  status: EmployeeStatus;
  joinDate: string;
  exitDate: string | null;
  departmentName: string;
  managerId: string | null;
  managerName: string | null;
};

type Profile = ProfileFields & { directReports: DirectReport[] };

/**
 * The granted person's job details and direct reports, or null if there is no such person.
 * Exited people are not direct reports (B3); an Exited person's own manager is still named.
 * No phone or emergency contact: getContact reads those, with its own grant. Not why they left nor
 * the exit note: getExitDetails reads those, with its own grant.
 */
export async function getProfile(grant: Grant): Promise<Profile | null> {
  return loadProfile(grantedEmployeeId(grant, "employee.view"));
}

/**
 * The profile read itself, once per page render: the tab title and the page body both need it, so
 * React cache() shares one read between them. Its two queries run side by side. Only getProfile
 * calls it, after checking the grant.
 */
const loadProfile = cache(async (id: string): Promise<Profile | null> => {
  const [rows, directReports] = await Promise.all([
    sql<ProfileFields[]>`
    select
      e.id,
      e.full_name as "fullName",
      e.work_email as "workEmail",
      e.job_title as "jobTitle",
      e.role,
      e.status,
      e.join_date::text as "joinDate",
      e.exit_date::text as "exitDate",
      d.name as "departmentName",
      m.id as "managerId",
      m.full_name as "managerName"
    from employees e
    join departments d on d.id = e.department_id
    left join employees m on m.id = e.manager_id
    where e.id = ${id}
  `,
    sql<DirectReport[]>`
    select
      id,
      full_name as "fullName",
      job_title as "jobTitle",
      status,
      join_date::text as "joinDate"
    from employees
    where manager_id = ${id}
      and status <> 'exited'
    order by full_name, work_email
  `,
  ]);
  const person = rows[0];
  if (!person) return null;
  return { ...person, directReports };
});

type Contact = { phone: string | null; emergencyContact: string | null };

/** The granted person's phone and emergency contact, or null if there is no such person. */
export async function getContact(grant: Grant): Promise<Contact | null> {
  const id = grantedEmployeeId(grant, "employee.view_contact", "employee.edit", "employee.edit_own_contact");
  const rows = await sql<Contact[]>`
    select
      phone,
      emergency_contact as "emergencyContact"
    from employees
    where id = ${id}
  `;
  return rows[0] ?? null;
}

type ExitDetails = { reason: ExitReason | null; note: string | null };

/**
 * Why the granted person left and HR's note on it (006 Story 11 check 36; ER-1 red line of 5 Dec
 * 2026). Both null when there are none or there is no such person. Only HR sees them: it takes an
 * `employee.exit` grant, which can() gives HR Admins alone.
 */
export async function getExitDetails(grant: Grant): Promise<ExitDetails> {
  const id = grantedEmployeeId(grant, "employee.exit");
  const rows = await sql<ExitDetails[]>`
    select exit_reason as reason, exit_note as note
    from employees
    where id = ${id}
  `;
  return rows[0] ?? { reason: null, note: null };
}

/**
 * The ids of the granted person's direct reports who have an approved leave request that covers
 * today (research.md section 9). Exited people are not direct reports (B3). `today` is a calendar
 * date written YYYY-MM-DD.
 */
export async function listReportsOnLeave(grant: Grant, today: string): Promise<string[]> {
  const id = grantedEmployeeId(grant, "employee.view_team_today");
  const rows = await sql<{ id: string }[]>`
    select distinct e.id
    from employees e
    join leave_requests r on r.employee_id = e.id
    where e.manager_id = ${id}
      and e.status <> 'exited'
      and r.status = 'approved'
      and r.start_date <= ${today}::date
      and r.end_date >= ${today}::date
  `;
  return rows.map((row) => row.id);
}

type EmployeeForEdit = {
  fullName: string;
  workEmail: string;
  jobTitle: string;
  departmentId: string;
  managerId: string | null;
  role: Role;
  /** YYYY-MM-DD text, as the date field shows it. */
  joinDate: string;
  phone: string | null;
  emergencyContact: string | null;
  status: EmployeeStatus;
  /** The current manager's full name; null with no manager (B6). */
  managerName: string | null;
  /** The current manager's job title; null with no manager (B6). */
  managerJobTitle: string | null;
};

/**
 * The granted person's editable fields, plus their status, or null if there is no such person.
 * The edit page fills its form from these and shows no form for an Exited person. It also gets the
 * current manager's name and job title, from the same query, so it can keep a manager who is no
 * longer a valid choice in the list with no second read (B6).
 */
export async function getEmployeeForEdit(grant: Grant): Promise<EmployeeForEdit | null> {
  const id = grantedEmployeeId(grant, "employee.edit");
  const rows = await sql<EmployeeForEdit[]>`
    select
      e.full_name as "fullName",
      e.work_email as "workEmail",
      e.job_title as "jobTitle",
      e.department_id as "departmentId",
      e.manager_id as "managerId",
      e.role,
      e.join_date::text as "joinDate",
      e.phone,
      e.emergency_contact as "emergencyContact",
      e.status,
      m.full_name as "managerName",
      m.job_title as "managerJobTitle"
    from employees e
    left join employees m on m.id = e.manager_id
    where e.id = ${id}
  `;
  return rows[0] ?? null;
}

type ManagerChoice = { id: string; fullName: string; jobTitle: string; role: Role };

/**
 * Who may be chosen as a manager: everyone who has not exited, by name (006 Story 10 check 9; ER-1
 * red line of 5 Dec 2026). `role` lets the form say first that an Employee will become a Manager.
 */
export async function listManagerChoices(grant: Grant): Promise<ManagerChoice[]> {
  assertGrant(grant, "employee.create", "employee.edit", "employee.move_reports");
  return sql<ManagerChoice[]>`
    select
      id,
      full_name as "fullName",
      job_title as "jobTitle",
      role
    from employees
    where status <> 'exited'
    order by full_name, work_email
  `;
}
