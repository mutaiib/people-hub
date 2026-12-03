// Loads the sample company: npm run db:seed (contracts/seed.md).
// There is one database. The laptop and the live site both use it, so this changes what both show.

import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import postgres from "postgres";
import { connectionSecurity } from "@/lib/data/connection-security";
import { todayInZone } from "@/lib/domain/dates";
import { generateCompany, type Company } from "@/lib/seed/generate";
import { validateCompany } from "@/lib/seed/validate";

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

// Exit codes (contracts/seed.md).
const BAD_DATA = 1;
const REFUSED = 2;
const DATABASE_ERROR = 3;

/** Stops the run with a message and an exit code. */
class Stop extends Error {
  constructor(
    readonly exitCode: number,
    message: string,
  ) {
    super(message);
  }
}

function readOptions() {
  const { values } = parseArgs({
    options: {
      size: { type: "string", default: "150" },
      today: { type: "string" },
      "dry-run": { type: "boolean", default: false },
    },
  });

  if (!/^[1-9]\d*$/.test(values.size)) throw new Error("--size must be a whole number.");
  const today = values.today ?? todayInZone("Asia/Kolkata", new Date());
  const moment = new Date(`${today}T00:00:00Z`);
  if (Number.isNaN(moment.getTime()) || moment.toISOString().slice(0, 10) !== today) {
    throw new Error("--today must be a date written as YYYY-MM-DD.");
  }
  return { size: Number(values.size), today, dryRun: values["dry-run"] };
}

/** The host and project ref of a database address. The ref is what follows "postgres." in the user name. */
function readAddress(url: string | undefined): { host: string; ref: string } | null {
  if (!url) return null;
  try {
    const { hostname, username } = new URL(url);
    const ref = /^postgres\.(.+)$/.exec(decodeURIComponent(username))?.[1];
    return ref ? { host: hostname, ref } : null;
  } catch {
    // The address is never repeated: it holds the password.
    return null;
  }
}

/** Prints the target, and refuses unless both addresses name the same project. */
function checkTarget(): string {
  const adminUrl = process.env.DATABASE_ADMIN_URL;
  const admin = readAddress(adminUrl);
  const app = readAddress(process.env.DATABASE_URL);
  console.log(admin ? `Target: ${admin.host} (project ${admin.ref})` : "Target: unknown");

  if (!adminUrl || !admin) {
    throw new Stop(REFUSED, "Refused: DATABASE_ADMIN_URL is missing or has no project ref.");
  }
  if (!app) throw new Stop(REFUSED, "Refused: DATABASE_URL is missing or has no project ref.");
  if (app.ref !== admin.ref) {
    throw new Stop(
      REFUSED,
      `Refused: DATABASE_URL names project ${app.ref}, but DATABASE_ADMIN_URL names ${admin.ref}.`,
    );
  }
  return adminUrl;
}

/** The seed never changes tables, so the database must already have the newest migration. */
async function checkMigrations(sql: postgres.Sql) {
  const newest = readdirSync(join(process.cwd(), "supabase", "migrations"))
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .at(-1)
    ?.split("_")[0];

  let applied: string | null = null;
  try {
    const [row] = await sql<{ version: string | null }[]>`
      select max(version) as version from supabase_migrations.schema_migrations`;
    applied = row.version;
  } catch (error) {
    // No such table: nothing has ever been applied.
    if (!(error instanceof postgres.PostgresError && error.code === "42P01")) throw error;
  }

  if (applied !== newest) {
    throw new Stop(
      REFUSED,
      `Refused: the database is at migration ${applied ?? "none"}, the newest file is ${newest}. Run npm run db:migrate.`,
    );
  }
}

function buildCompany(size: number, today: string): Company {
  let company: Company;
  let problems: string[];
  try {
    company = generateCompany({ size, today });
    problems = validateCompany(company);
  } catch (error) {
    // A size too small for the six sign-in users and their teams, for example.
    problems = [error instanceof Error ? error.message : String(error)];
  }
  if (problems.length > 0) {
    throw new Stop(BAD_DATA, ["The sample data failed its checks. Nothing was written.", ...problems].join("\n"));
  }
  return company!;
}

/** Replaces everything in one transaction: if anything fails, the database keeps what it had. */
async function load(sql: postgres.Sql, company: Company): Promise<[string, number][]> {
  return sql.begin(async (tx) => {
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
      const [{ count }] = await tx<{ count: number }[]>`select count(*)::int as count from ${tx(table)}`;
      rows.push([table, count]);
    }
    return rows;
  });
}

function edgeCases({ employees }: Company): string {
  const withStatus = (status: string) => employees.filter((e) => e.status === status).length;
  const reports = new Map<string, number>();
  for (const { manager_id } of employees) {
    if (manager_id !== null) reports.set(manager_id, (reports.get(manager_id) ?? 0) + 1);
  }
  const noManager = employees.filter((e) => e.manager_id === null).length;
  const twelve = [...reports.values()].filter((count) => count === 12).length;
  return `Edge cases: no-manager ${noManager}, onboarding ${withStatus("onboarding")}, exited ${withStatus("exited")}, twelve-reports ${twelve}`;
}

async function main() {
  const started = Date.now();
  let options: ReturnType<typeof readOptions>;
  try {
    options = readOptions();
  } catch (error) {
    throw new Stop(BAD_DATA, error instanceof Error ? error.message : String(error));
  }

  const adminUrl = checkTarget();
  const sql = postgres(adminUrl, { ...connectionSecurity(), max: 1, onnotice: () => {} });

  try {
    await checkMigrations(sql);
    const company = buildCompany(options.size, options.today);

    const counts: [string, number][] = options.dryRun
      ? TABLES.map((table) => [table, company[table].length])
      : await load(sql, company);

    if (options.dryRun) console.log("Dry run: nothing was written.");
    for (const [table, count] of counts) console.log(`${table}: ${count}`);
    console.log(edgeCases(company));
    console.log(`Checksum: ${createHash("sha256").update(JSON.stringify(company)).digest("hex")}`);
    console.log(`Time taken: ${((Date.now() - started) / 1000).toFixed(1)} s`);
  } finally {
    await sql.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = error instanceof Stop ? error.exitCode : DATABASE_ERROR;
});
