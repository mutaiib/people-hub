import "server-only";
import { sql } from "./db";
import { assertGrant, type Grant } from "@/lib/auth/guard";
import type { LogFilters, LogNames, LogRow } from "@/lib/domain/activity";
import { UUID_PATTERN } from "@/lib/domain/sign-in";

// The activity log reads (004 contracts/changes.md section 3; data-model.md, "Filters on the
// log"). Each takes a grant first and checks it. Nothing here, or anywhere, changes or removes a
// log row. Every filter value goes into the query as a parameter.

export const PAGE_SIZE = 50;

/** The keys of `before` and `after` whose values are ids, and the names each one needs. */
const PERSON_KEYS = ["manager_id", "employee_id", "decided_by", "done_by"];

type FoundRow = Omit<LogRow, "createdAt"> & { createdAt: Date };

/** The ids among these values. Anything without the shape of a UUID is left out. */
function ids(values: unknown[]): string[] {
  return [...new Set(values.filter((v): v is string => typeof v === "string" && UUID_PATTERN.test(v)))];
}

/** The values these keys hold, in `before` or `after`, on any of the rows. */
function valuesOf(rows: LogRow[], keys: string[]): unknown[] {
  return rows.flatMap((row) => keys.flatMap((key) => [row.before?.[key], row.after?.[key]]));
}

function entitiesOf(rows: LogRow[], entityType: string): string[] {
  return rows.filter((row) => row.entityType === entityType).map((row) => row.entityId);
}

function byId<T extends { id: string }, V>(found: readonly T[], value: (row: T) => V): Record<string, V> {
  return Object.fromEntries(found.map((row) => [row.id, value(row)]));
}

async function loadNames(rows: LogRow[]): Promise<LogNames> {
  const requestIds = ids(entitiesOf(rows, "leave_request"));
  const taskIds = ids(entitiesOf(rows, "onboarding_task"));
  const departmentIds = ids(valuesOf(rows, ["department_id"]));
  const leaveTypeIds = ids([
    ...entitiesOf(rows, "leave_type"),
    ...entitiesOf(rows, "leave_allocation").map((entityId) => entityId.split(":")[0]),
    ...valuesOf(rows, ["leave_type_id"]),
  ]);

  const [departments, leaveTypes, requests, tasks] = await Promise.all([
    departmentIds.length === 0 ? [] : sql<{ id: string; name: string }[]>`select id, name from departments`,
    leaveTypeIds.length === 0 ? [] : sql<{ id: string; name: string }[]>`select id, name from leave_types`,
    requestIds.length === 0
      ? []
      : sql<{ id: string; employeeId: string; startDate: string; endDate: string; halfDay: boolean }[]>`
          select
            id,
            employee_id as "employeeId",
            start_date::text as "startDate",
            end_date::text as "endDate",
            half_day as "halfDay"
          from leave_requests
          where id in ${sql(requestIds)}
        `,
    taskIds.length === 0
      ? []
      : sql<{ id: string; title: string; employeeId: string }[]>`
          select id, title, employee_id as "employeeId"
          from onboarding_tasks
          where id in ${sql(taskIds)}
            and employee_id is not null
        `,
  ]);

  // Read last: it also needs the requesters of those requests and the new hires of those tasks.
  const employeeIds = ids([
    ...rows.map((row) => row.actorId),
    ...entitiesOf(rows, "employee"),
    ...valuesOf(rows, PERSON_KEYS),
    ...requests.map((request) => request.employeeId),
    ...tasks.map((task) => task.employeeId),
  ]);
  const employees =
    employeeIds.length === 0
      ? []
      : await sql<{ id: string; fullName: string }[]>`
          select id, full_name as "fullName"
          from employees
          where id in ${sql(employeeIds)}
        `;

  return {
    employees: byId(employees, (row) => row.fullName),
    departments: byId(departments, (row) => row.name),
    leaveTypes: byId(leaveTypes, (row) => row.name),
    requests: byId(requests, ({ employeeId, startDate, endDate, halfDay }) => ({ employeeId, startDate, endDate, halfDay })),
    tasks: byId(tasks, ({ title, employeeId }) => ({ title, employeeId })),
  };
}

/**
 * The rows about one person (006 Story 10 check 11; DA-2): their own record, their leave requests,
 * their checklist tasks and their own leave days. The id is a parameter, as every filter value.
 */
function aboutFilter(aboutId: string) {
  return sql`
    and (
      (entity_type = 'employee' and entity_id = ${aboutId})
      or (entity_type = 'leave_request'
        and entity_id in (select id::text from leave_requests where employee_id = ${aboutId}))
      or (entity_type = 'onboarding_task'
        and entity_id in (select id::text from onboarding_tasks where employee_id = ${aboutId}))
      or (entity_type = 'leave_allocation' and coalesce(after, before) ->> 'employee_id' = ${aboutId})
    )
  `;
}

/**
 * One page of the log, newest first, with the names its rows mention. The dates of the filters are
 * whole days in `timeZone`.
 */
export async function listActivity(
  grant: Grant,
  filters: LogFilters,
  timeZone: string,
): Promise<{ rows: LogRow[]; names: LogNames; hasOlder: boolean; total: number }> {
  assertGrant(grant, "activity_log.view");
  const { actorId, aboutId, kind, from, to, page } = filters;
  // One more than a page, to know whether there is an older one.
  const found = await sql<(FoundRow & { total: string })[]>`
    select
      count(*) over () as total,
      id,
      actor_id as "actorId",
      action,
      entity_type as "entityType",
      entity_id as "entityId",
      before,
      after,
      created_at as "createdAt"
    from activity_log
    where true
      ${actorId === null ? sql`` : sql`and actor_id = ${actorId} and action <> 'demo.reset'`}
      ${aboutId === null ? sql`` : aboutFilter(aboutId)}
      ${kind === null ? sql`` : sql`and action = ${kind}`}
      ${from === null ? sql`` : sql`and created_at >= (${from})::date::timestamp at time zone ${timeZone}`}
      ${to === null ? sql`` : sql`and created_at < ((${to})::date + 1)::timestamp at time zone ${timeZone}`}
    order by created_at desc, id desc
    limit ${PAGE_SIZE + 1}
    offset ${(page - 1) * PAGE_SIZE}
  `;
  const rows: LogRow[] = found.slice(0, PAGE_SIZE).map((row) => ({
    id: row.id,
    actorId: row.actorId,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    before: row.before,
    after: row.after,
    createdAt: row.createdAt.toISOString(),
  }));
  // Every matching row, not the page, for "1–50 of 135" (006 Story 12 check 31). A page past the end has none.
  const total = found.length > 0 ? Number(found[0].total) : 0;
  return { rows, names: await loadNames(rows), hasOlder: found.length > PAGE_SIZE, total };
}

/**
 * Everyone who appears in the log as the person who did something, by name. A reset names no one
 * (006 Story 12 check 20), so its placeholder actor is not counted, and filtering by a person leaves
 * resets out.
 */
export async function listLogActors(grant: Grant): Promise<{ id: string; fullName: string }[]> {
  assertGrant(grant, "activity_log.view");
  // A semi-join: each person is checked for one log row, instead of joining every log row and then
  // removing the repeats. The same people, in the same order.
  const found = await sql<{ id: string; fullName: string }[]>`
    select e.id, e.full_name as "fullName"
    from employees e
    where exists (select 1 from activity_log a where a.actor_id = e.id and a.action <> 'demo.reset')
    order by e.full_name
  `;
  return [...found];
}

/** Everyone a change can be about, Exited people included, by name (006 Story 10 check 11). */
export async function listLogPeople(grant: Grant): Promise<{ id: string; fullName: string }[]> {
  assertGrant(grant, "activity_log.view");
  const found = await sql<{ id: string; fullName: string }[]>`
    select id, full_name as "fullName"
    from employees
    order by full_name, work_email
  `;
  return [...found];
}
