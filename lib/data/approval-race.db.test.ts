import { afterAll, describe, expect, it, vi } from "vitest";
import { authorize, leaveRequestTarget, type Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { approveLeave } from "@/lib/data/leave-changes";
import { todayInZone } from "@/lib/domain/dates";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import { makeCode } from "@/lib/domain/leave-settings";
import { sql } from "./db";

// Two approvals at once, against the real database (quickstart.md section 3; contracts/changes.md
// §2, "Race test"; research.md 6; spec SC-007 and US3-11; task T030).
//
// One person has an allocation of 1 day and two Pending one-day requests. Both are approved at the
// same moment: two approveLeave calls, so two transactions on two connections. The leave lock must
// let exactly one through, and the other must be refused with approve_over_balance. 100 rounds.
//
// Skipped unless RUN_DB_TESTS is 1, so `npm test` never reaches a database. Run it only with
// `npm run test:race`, which then reloads the sample data whether this passes or fails.
//
// It writes to the one shared database and removes nothing. It never removes or changes an
// activity_log row: the rows approveLeave writes stay, as do the leave type, the allocation and
// the two requests made here. There is no clean-up step; the reload puts the sample company back.
//
// It is in lib/data/ and imports the client as ./db, because lint refuses that import elsewhere.
// Every query outside approveLeave is awaited before the next one starts.
//
// The two grants are real: only the session, next/navigation and React's cache are mocked. The
// real leaveRequestTarget() and authorize() make them, once each, before the rounds.

const session = vi.hoisted(() => ({ employeeId: null as string | null }));

// The signed-in person is the HR Admin picked below.
vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: vi.fn(async () => session.employeeId),
  setSession: vi.fn(),
  clearSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
}));

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const ROUNDS = 100;
const TYPE_NAME = "ZZ race test";
// From the laptop 100 rounds take about 10 to 15 minutes; Vitest's usual 5 seconds would stop it.
const TIME_LIMIT_MS = 30 * 60 * 1000;

/** The days of `year` that count as one working day (no weekend, no holiday), in order. */
function workingDaysOf(year: number, holidays: ReadonlySet<string>): string[] {
  const days: string[] = [];
  for (let day = new Date(Date.UTC(year, 0, 1)); day.getUTCFullYear() === year; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    if (countWorkingDays(date, date, false, holidays) === 1) days.push(date);
  }
  return days;
}

describe.skipIf(process.env.RUN_DB_TESTS !== "1")("two approvals at once (real database)", () => {
  // Closes the connections so the run can end. It changes no data.
  afterAll(async () => {
    await sql.end({ timeout: 5 });
  });

  it(
    "approves exactly one of two requests that together need more than the allocation, in 100 rounds of 100",
    { timeout: TIME_LIMIT_MS },
    async () => {
      // 1. Stop if an earlier run's leave type is still there.
      const types = await sql<{ name: string; code: string; sortOrder: number }[]>`
        select
          name,
          code,
          sort_order as "sortOrder"
        from leave_types
      `;
      if (types.some((type) => type.name === TYPE_NAME)) {
        throw new Error("Run npm run db:seed first");
      }

      // 2. One HR Admin (the one on the sign-in list first), and one Active person who is not a
      // sign-in user and is not that HR Admin.
      const [hrAdmin] = await sql<{ id: string }[]>`
        select id
        from employees
        where role = 'hr_admin' and status = 'active'
        order by demo_login_order nulls last, id
        limit 1
      `;
      if (hrAdmin === undefined) throw new Error("The sample data has no active HR Admin. Run npm run db:seed first");
      const [person] = await sql<{ id: string }[]>`
        select id
        from employees
        where status = 'active' and demo_login_order is null and id <> ${hrAdmin.id}
        order by id
        limit 1
      `;
      if (person === undefined) {
        throw new Error("The sample data has no active person off the sign-in list. Run npm run db:seed first");
      }

      // Two working days of this year, in the company's time zone, so each request needs exactly 1.
      const year = yearOf(todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
      const holidayRows = await sql<{ date: string }[]>`
        select holiday_date::text as date
        from holidays
        where holiday_date between ${`${year}-01-01`} and ${`${year}-12-31`}
      `;
      const [firstDay, secondDay] = workingDaysOf(year, new Set(holidayRows.map((row) => row.date)));

      // 3. A leave type that is switched off and has no days per year, last in the order, and an
      // allocation of 1 day this year for the person.
      const typeId = crypto.randomUUID();
      const code = makeCode(TYPE_NAME, types.map((type) => type.code));
      const sortOrder = Math.max(0, ...types.map((type) => type.sortOrder)) + 1;
      await sql`
        insert into leave_types (id, code, name, days_per_year, is_paid, is_active, sort_order)
        values (${typeId}, ${code}, ${TYPE_NAME}, null, false, false, ${sortOrder})
      `;
      await sql`
        insert into leave_allocations (id, employee_id, leave_type_id, year, days)
        values (${crypto.randomUUID()}, ${person.id}, ${typeId}, ${year}, 1)
      `;

      // 4. Two Pending one-day requests of that type, on two different working days.
      const requestIds = [crypto.randomUUID(), crypto.randomUUID()];
      const [firstId, secondId] = requestIds;
      await sql`
        insert into leave_requests (id, employee_id, leave_type_id, start_date, end_date, half_day, reason, status)
        values (${firstId}, ${person.id}, ${typeId}, ${firstDay}, ${firstDay}, false, null, 'pending')
      `;
      await sql`
        insert into leave_requests (id, employee_id, leave_type_id, start_date, end_date, half_day, reason, status)
        values (${secondId}, ${person.id}, ${typeId}, ${secondDay}, ${secondDay}, false, null, 'pending')
      `;

      // The HR Admin's two real grants, made once, before the rounds.
      session.employeeId = hrAdmin.id;
      const grants: Grant[] = [];
      for (const requestId of requestIds) {
        const target = await leaveRequestTarget(requestId);
        if (target === null) throw new Error(`leaveRequestTarget found no request ${requestId}.`);
        const gate = await authorize("leave.approve", target);
        if (!gate.ok) throw new Error(`authorize refused leave.approve for request ${requestId}.`);
        grants.push(gate.grant);
      }

      for (let round = 1; round <= ROUNDS; round += 1) {
        // 7. Between rounds, both requests back to Pending, with no decider and no time.
        if (round > 1) {
          await sql`
            update leave_requests
            set
              status = 'pending',
              decided_by = null,
              decided_at = null
            where id in (${firstId}, ${secondId})
          `;
        }

        // 5. Both approvals at the same moment: two transactions on two connections.
        const now = new Date().toISOString();
        const results = await Promise.all(grants.map((grant) => approveLeave(grant, now))).catch((error: unknown) => {
          // A query time-out lands here. Stop: the 10-second limit in ./db stays as it is.
          throw new Error(`Round ${round} stopped: ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
          });
        });

        // 6. Exactly one is Approved; the other is refused with approve_over_balance.
        const approvedIds = results.flatMap((result) => (result.ok ? [result.requestId] : []));
        const refusals = results.flatMap((result) => (result.ok ? [] : [result.formError]));
        expect(approvedIds, `round ${round}: approvals`).toHaveLength(1);
        expect(refusals, `round ${round}: refusals`).toEqual(["approve_over_balance"]);

        // And the database agrees: that one is Approved and the other is still Pending.
        const rows = await sql<{ id: string; status: string }[]>`
          select id, status
          from leave_requests
          where id in (${firstId}, ${secondId})
        `;
        const approvedRows = rows.filter((row) => row.status === "approved").map((row) => row.id);
        const pendingRows = rows.filter((row) => row.status === "pending");
        expect(approvedRows, `round ${round}: approved rows`).toEqual(approvedIds);
        expect(pendingRows, `round ${round}: pending rows`).toHaveLength(1);
      }
    },
  );
});
