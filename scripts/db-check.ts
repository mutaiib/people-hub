// Proves the database refuses bad data and is locked down: npm run db:check (contracts/seed.md).
// Everything runs in one transaction that is always rolled back, so nothing is ever saved.

import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { connectionSecurity } from "@/lib/data/connection-security";
import { TABLES as SEED_TABLES } from "@/lib/seed/generate";

// A plain list of names, so any table name from the database can be looked up in it.
const TABLES: readonly string[] = SEED_TABLES;

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";

/** Thrown at the end, so the transaction never commits. */
class RollBack extends Error {}

let failures = 0;

function report(name: string, problems: string[]) {
  if (problems.length === 0) {
    console.log(`PASS  ${name}`);
    return;
  }
  failures += 1;
  console.log(`FAIL  ${name}: ${problems.join("; ")}`);
}

/** Tries one bad change on its own savepoint. It passes only if the expected rule refuses it. */
async function expectRefusal(
  tx: postgres.TransactionSql,
  name: string,
  code: string,
  constraint: string,
  change: (sp: postgres.TransactionSql) => PromiseLike<unknown>,
) {
  try {
    await tx.savepoint(async (sp) => {
      await change(sp);
      throw new RollBack();
    });
  } catch (error) {
    if (error instanceof RollBack) {
      report(name, ["the database accepted it"]);
    } else if (
      error instanceof postgres.PostgresError &&
      error.code === code &&
      error.constraint_name === constraint
    ) {
      report(name, []);
    } else {
      report(name, [`refused for another reason: ${error instanceof Error ? error.message : error}`]);
    }
  }
}

async function checkBadChanges(tx: postgres.TransactionSql) {
  // Made-up rows to try the changes on, so the checks work on an empty database too.
  const tag = randomUUID();
  const department = randomUUID();
  const leaveType = randomUUID();
  const person = randomUUID();
  const email = `db-check.${tag}@peoplehub.example`;

  await tx`insert into departments (id, name) values (${department}, ${`db-check ${tag}`})`;
  await tx`
    insert into leave_types (id, code, name, is_paid, sort_order)
    values (${leaveType}, ${`db-check-${tag}`}, ${`db-check ${tag}`}, true, 99)`;
  await tx`
    insert into employees (id, full_name, work_email, job_title, department_id, role, join_date)
    values (${person}, 'Check Person', ${email}, 'Checker', ${department}, 'employee', '2026-01-01')`;

  await expectRefusal(
    tx,
    "two employees with the same work email, in different letter case",
    UNIQUE_VIOLATION,
    "employees_work_email_lower_key",
    (sp) => sp`
      insert into employees (id, full_name, work_email, job_title, department_id, role, join_date)
      values (${randomUUID()}, 'Check Twin', ${email.toUpperCase()}, 'Checker', ${department},
        'employee', '2026-01-01')`,
  );

  await expectRefusal(
    tx,
    "an employee who is their own manager",
    CHECK_VIOLATION,
    "employees_not_own_manager",
    (sp) => sp`update employees set manager_id = id where id = ${person}`,
  );

  await expectRefusal(
    tx,
    "a leave request decided by the person who asked",
    CHECK_VIOLATION,
    "leave_requests_no_self_decision",
    (sp) => sp`
      insert into leave_requests
        (id, employee_id, leave_type_id, start_date, end_date, status, decided_by, decided_at)
      values (${randomUUID()}, ${person}, ${leaveType}, '2026-03-02', '2026-03-02', 'approved',
        ${person}, now())`,
  );

  await expectRefusal(
    tx,
    "a leave request that ends before it starts",
    CHECK_VIOLATION,
    "leave_requests_end_not_before_start",
    (sp) => sp`
      insert into leave_requests (id, employee_id, leave_type_id, start_date, end_date)
      values (${randomUUID()}, ${person}, ${leaveType}, '2026-03-03', '2026-03-02')`,
  );

  await expectRefusal(
    tx,
    "a rejected request with no comment",
    CHECK_VIOLATION,
    "leave_requests_rejection_has_comment",
    (sp) => sp`
      insert into leave_requests (id, employee_id, leave_type_id, start_date, end_date, status)
      values (${randomUUID()}, ${person}, ${leaveType}, '2026-03-02', '2026-03-02', 'rejected')`,
  );

  // Why someone left (006 Story 11 check 36).
  await expectRefusal(
    tx,
    "an exit reason that is not one of the five",
    CHECK_VIOLATION,
    "employees_exit_reason_known",
    (sp) => sp`
      update employees
      set status = 'exited', exit_date = '2026-06-30', exit_reason = 'fired'
      where id = ${person}`,
  );

  await expectRefusal(
    tx,
    "an exit note over 500 characters",
    CHECK_VIOLATION,
    "employees_exit_note_length",
    (sp) => sp`
      update employees
      set status = 'exited', exit_date = '2026-06-30', exit_reason = 'other', exit_note = ${"a".repeat(501)}
      where id = ${person}`,
  );

  await expectRefusal(
    tx,
    "an exit reason on someone who has not exited",
    CHECK_VIOLATION,
    "employees_exit_reason_only_when_exited",
    (sp) => sp`update employees set exit_reason = 'resigned' where id = ${person}`,
  );

  await expectRefusal(
    tx,
    "a new exit with no reason",
    CHECK_VIOLATION,
    "employees_exited_has_reason",
    (sp) => sp`update employees set status = 'exited', exit_date = '2026-06-30' where id = ${person}`,
  );

  await expectRefusal(
    tx,
    "a template task with a due date",
    CHECK_VIOLATION,
    "onboarding_tasks_template_or_checklist",
    (sp) => sp`
      insert into onboarding_tasks (id, title, owner, sort_order, due_offset_days, due_date)
      values (${randomUUID()}, 'Check task', 'hr', 99, 1, '2026-03-02')`,
  );

  await expectRefusal(
    tx,
    "a checklist task without a due date",
    CHECK_VIOLATION,
    "onboarding_tasks_template_or_checklist",
    (sp) => sp`
      insert into onboarding_tasks (id, employee_id, title, owner, sort_order)
      values (${randomUUID()}, ${person}, 'Check task', 'hr', 99)`,
  );
}

async function checkShape(tx: postgres.TransactionSql) {
  const tables = await tx<{ name: string; rls: boolean }[]>`
    select relname as name, relrowsecurity as rls
    from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`;
  const found = new Set(tables.map((table) => table.name));
  report("the public schema has exactly the 9 tables", [
    ...TABLES.filter((name) => !found.has(name)).map((name) => `${name} is missing`),
    ...[...found].filter((name) => !TABLES.includes(name)).map((name) => `${name} is extra`),
  ]);

  const columns = await tx<{ name: string }[]>`
    select table_name || '.' || column_name as name
    from information_schema.columns
    where table_schema = 'public' and column_name ~* 'balance|used|remaining'`;
  report(
    "no column name contains balance, used or remaining",
    columns.map((column) => column.name),
  );

  report(
    "row level security is on for all 9 tables",
    TABLES.filter((name) => !tables.some((table) => table.name === name && table.rls)),
  );
}

async function checkLockdown(tx: postgres.TransactionSql) {
  const tableRights = await tx<{ name: string }[]>`
    select role || ' on ' || c.relname as name
    from pg_class c, unnest(array['anon', 'authenticated', 'service_role']) as role
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
      and has_table_privilege(role, c.oid,
        'select, insert, update, delete, truncate, references, trigger')`;
  report(
    "anon, authenticated and service_role have no rights on any table",
    tableRights.map((right) => right.name),
  );

  const sequenceRights = await tx<{ name: string }[]>`
    select role || ' on ' || c.relname as name
    from pg_class c, unnest(array['anon', 'authenticated', 'service_role']) as role
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'S'
      and has_sequence_privilege(role, c.oid, 'usage, select, update')`;
  report(
    "anon, authenticated and service_role have no rights on any sequence",
    sequenceRights.map((right) => right.name),
  );

  const functionRights = await tx<{ name: string }[]>`
    select role || ' on ' || p.proname as name
    from pg_proc p, unnest(array['anon', 'authenticated', 'service_role']) as role
    where p.pronamespace = 'public'::regnamespace
      and has_function_privilege(role, p.oid, 'execute')`;
  report(
    "anon, authenticated and service_role can run no function in public",
    functionRights.map((right) => right.name),
  );

  const [{ count }] = await tx<{ count: number }[]>`
    select count(*)::int as count
    from pg_default_acl d, aclexplode(d.defaclacl) a
    where d.defaclnamespace = 'public'::regnamespace
      and pg_get_userbyid(d.defaclrole) = current_user
      and pg_get_userbyid(a.grantee) in ('anon', 'authenticated', 'service_role')`;
  report(
    "anon, authenticated and service_role get no rights on new tables, sequences or functions",
    count === 0 ? [] : [`${count} default rights remain`],
  );
}

/**
 * Makes a function and a table as this role, then checks what rights they got by default
 * (contracts/database.md section 4). Runs after the shape and lockdown lines, so neither counts
 * the probe. The whole transaction is rolled back, so the probe is never saved.
 */
async function checkProbe(tx: postgres.TransactionSql) {
  await tx`create function public.db_check_probe() returns integer language sql as 'select 1'`;
  await tx`create table public.db_check_probe_table (id bigint generated always as identity primary key)`;

  const functionRights = await tx<{ role: string }[]>`
    select role
    from unnest(array['anon', 'authenticated', 'service_role']) as role
    where has_function_privilege(role, 'public.db_check_probe()'::regprocedure, 'execute')`;
  const [{ count: publicRights }] = await tx<{ count: number }[]>`
    select count(*)::int as count
    from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where p.oid = 'public.db_check_probe()'::regprocedure and a.grantee = 0`;
  report("a function made later can't be run by PUBLIC, anon, authenticated or service_role", [
    ...(publicRights === 0 ? [] : ["PUBLIC"]),
    ...functionRights.map((right) => right.role),
  ]);

  const tableRights = await tx<{ role: string }[]>`
    select role
    from unnest(array['anon', 'authenticated', 'service_role']) as role
    where has_table_privilege(role, 'public.db_check_probe_table',
      'select, insert, update, delete, truncate, references, trigger')`;
  report(
    "a table made later gives anon, authenticated and service_role no rights",
    tableRights.map((right) => right.role),
  );

  const sequenceRights = await tx<{ role: string }[]>`
    select role
    from unnest(array['anon', 'authenticated', 'service_role']) as role
    where has_sequence_privilege(role,
      pg_get_serial_sequence('public.db_check_probe_table', 'id'), 'usage, select, update')`;
  report(
    "a sequence made later gives anon, authenticated and service_role no rights",
    sequenceRights.map((right) => right.role),
  );
}

async function main() {
  const url = process.env.DATABASE_ADMIN_URL;
  if (!url) throw new Error("Missing setting: DATABASE_ADMIN_URL. See .env.example.");

  const sql = postgres(url, { ...connectionSecurity(), max: 1, onnotice: () => {} });

  try {
    await sql.begin(async (tx) => {
      await checkShape(tx);
      await checkLockdown(tx);
      await checkProbe(tx);
      await checkBadChanges(tx);
      throw new RollBack();
    });
  } catch (error) {
    if (!(error instanceof RollBack)) throw error;
  } finally {
    await sql.end();
  }

  if (failures > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
