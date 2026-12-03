// Loads the sample company: npm run db:seed.
// Basic version with no safety checks yet (T041 adds them). Run it only against the dev database.

import postgres from "postgres";
import { connectionSecurity } from "@/lib/data/connection-security";
import { todayInZone } from "@/lib/domain/dates";
import { generateCompany } from "@/lib/seed/generate";

const TABLES = [
  "departments",
  "employees",
  "leave_types",
  "leave_allocations",
  "leave_requests",
  "holidays",
  "onboarding_tasks",
  "activity_log",
  "policy_documents",
] as const;

async function main() {
  const url = process.env.DATABASE_ADMIN_URL;
  if (!url) throw new Error("Missing setting: DATABASE_ADMIN_URL. See .env.example.");

  const company = generateCompany({ size: 150, today: todayInZone("Asia/Kolkata", new Date()) });
  const sql = postgres(url, { ...connectionSecurity(), max: 1, onnotice: () => {} });

  try {
    // One transaction: if anything fails, the database keeps what it had.
    const counts = await sql.begin(async (tx) => {
      await tx`truncate ${tx(TABLES.map((table) => `public.${table}`))} restart identity cascade`;

      await tx`insert into departments ${tx(company.departments)}`;

      await tx`insert into employees ${tx(company.employees.map((e) => ({ ...e, manager_id: null })))}`;
      const managers = company.employees
        .filter((e) => e.manager_id !== null)
        .map((e) => [e.id, e.manager_id!]);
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
      // The activity log starts empty.

      const rows: [string, number][] = [];
      for (const table of TABLES) {
        const [{ count }] = await tx`select count(*)::int as count from ${tx(table)}`;
        rows.push([table, count]);
      }
      return rows;
    });

    for (const [table, count] of counts) console.log(`${table}: ${count}`);
  } finally {
    await sql.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
