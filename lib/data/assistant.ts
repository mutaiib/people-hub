import "server-only";
import { sql } from "./db";
import { assertGrant, type Grant } from "@/lib/auth/guard";

// The reads the HR assistant uses that phase 3 does not have (contracts/assistant.md §4).
// None takes a person. Each runs one query with the shared client, outside any transaction. A
// query error is not caught here: the loop, or the action, turns it into "unavailable".
// The balances read is 003's getLeaveOverview.

/** Every leave policy document, as { title, text }, ordered by title. Needs assistant.read_policy. */
export async function listPolicyDocuments(grant: Grant): Promise<{ title: string; text: string }[]> {
  assertGrant(grant, "assistant.read_policy");
  const rows = await sql<{ title: string; body: string }[]>`
    select title, body
    from policy_documents
    order by title
  `;
  return rows.map((row) => ({ title: row.title, text: row.body }));
}

/**
 * The holidays of one calendar year, as { date, name } with date a YYYY-MM-DD string, ordered by
 * date. Needs assistant.read_holidays. Read the way listHolidays in lib/data/leave.ts reads a year,
 * without the id, and with the year as a query parameter.
 */
export async function listHolidaysOfYear(grant: Grant, year: number): Promise<{ date: string; name: string }[]> {
  assertGrant(grant, "assistant.read_holidays");
  const rows = await sql<{ date: string; name: string }[]>`
    select holiday_date::text as date, name
    from holidays
    where extract(year from holiday_date)::text = ${String(year)}
    order by holiday_date
  `;
  return rows.map((row) => ({ date: row.date, name: row.name }));
}

/**
 * D4: every employee's full name, whatever the status, ordered by name. Needs assistant.ask.
 * Not a tool: only askAction calls it, after the AI's last message, so the check on an answer can
 * tell whether it names someone else. What it returns is never sent to the AI, shown or logged.
 * It reads full_name and no other column: no id, email, role, status or department.
 */
export async function listEmployeeNames(grant: Grant): Promise<string[]> {
  assertGrant(grant, "assistant.ask");
  const rows = await sql<{ full_name: string }[]>`
    select full_name
    from employees
    order by full_name
  `;
  return rows.map((row) => row.full_name);
}
