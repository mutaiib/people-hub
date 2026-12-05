// Loads the sample company into the database: the one loader for `npm run db:seed`
// (scripts/seed.ts) and for Reset demo data (resetSampleData in lib/data/write.ts).
// It runs inside the caller's transaction and opens none. It does not import "server-only" or the
// client itself, so the seed script can use it outside Next.js: the handle's type is all it takes.

import type { sql } from "./db";
import { TABLES, type Company } from "@/lib/seed/generate";

// The handle a transaction gives its callback, as in lib/data/write.ts.
type TransactionHandle = Parameters<Parameters<typeof sql.begin>[1]>[0];

/**
 * Empties the nine tables and loads the company, with the caller's transaction handle. The activity
 * log starts with the sample's own history (006 Story 11 check 20), each row with its own time.
 */
export async function loadCompany(tx: TransactionHandle, company: Company): Promise<void> {
  await tx`truncate ${tx(TABLES.map((table) => `public.${table}`))} restart identity cascade`;

  await tx`insert into departments ${tx(company.departments)}`;

  // People first with no manager, then each manager: a manager may come later in the list.
  await tx`insert into employees ${tx(company.employees.map((e) => ({ ...e, manager_id: null })))}`;
  const managers = company.employees.filter((e) => e.manager_id !== null).map((e) => [e.id, e.manager_id!]);
  await tx`
    update employees set manager_id = link.manager_id::uuid
    from (values ${tx(managers)}) as link (id, manager_id)
    where employees.id = link.id::uuid`;

  await tx`insert into leave_types ${tx(company.leave_types)}`;
  await tx`insert into leave_allocations ${tx(company.leave_allocations)}`;
  await tx`insert into leave_requests ${tx(company.leave_requests)}`;
  await tx`insert into holidays ${tx(company.holidays)}`;
  await tx`insert into onboarding_tasks ${tx(company.onboarding_tasks)}`;
  await tx`insert into policy_documents ${tx(company.policy_documents)}`;
  if (company.activity_log.length > 0) {
    const history = company.activity_log.map((row) => ({
      ...row,
      before: row.before === null ? null : tx.json(row.before as Parameters<typeof tx.json>[0]),
      after: row.after === null ? null : tx.json(row.after as Parameters<typeof tx.json>[0]),
    }));
    await tx`insert into activity_log ${tx(history)}`;
  }
}

/** The row count of each of the nine tables, read with the caller's handle. */
export async function countRows(tx: TransactionHandle): Promise<[string, number][]> {
  const rows: [string, number][] = [];
  for (const table of TABLES) {
    const [{ count }] = await tx<{ count: number }[]>`select count(*)::int as count from ${tx(table)}`;
    rows.push([table, count]);
  }
  return rows;
}
