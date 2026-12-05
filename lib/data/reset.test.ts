import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorizePublic } from "@/lib/auth/guard";
import { resetSampleData } from "@/lib/data/write";
import { resetActorId, resetLogEntry } from "@/lib/domain/demo-reset";
import { generateCompany, TABLES } from "@/lib/seed/generate";

// Reset demo data (006 Story 9 check 1, T061). The database client is the fake in
// tests/helpers/fake-tx.ts, so no test here reaches a database: nothing is reset or seeded.
// The point: one transaction that takes a lock, asks the database how long since the last reset,
// and only then puts back the seed generator's data (the same loader `npm run db:seed` uses) and
// writes one log row. A refusal or a failure changes nothing.

const { fake } = await vi.hoisted(async () => {
  const { createFakeSql } = await import("@/tests/helpers/fake-tx");
  return { fake: createFakeSql() };
});

vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const company = generateCompany({ size: 150, today: "2026-12-05" });
// The reset is handed a maker, so it builds the company only once it knows a reset may go ahead.
const make = () => company;
// The grant the sign-in action gets from can() for Reset demo data (006 Story 12 check 18).
const gate = await authorizePublic("demo.reset");
if (!gate.ok) throw new Error("demo.reset should be open to anyone");
const GRANT = gate.grant;

const LOCK = "pg_advisory_xact_lock";
const LAST_RESET = "from activity_log";
const TRUNCATE = "truncate";
// The reset's own row names its columns; the sample's history goes in through the loader's helper.
const LOG_INSERT = "insert into activity_log (actor_id";

/** The index of the first query whose text has this fragment. */
function at(fragment: string): number {
  return fake.queries.findIndex((q) => q.text.includes(fragment));
}

/** The rows the fake was given for an insert into this table. */
function insertedRows(table: string): unknown {
  const query = fake.queries.find((q) => q.text.startsWith(`insert into ${table} `));
  const helper = query?.values[0] as { helper: { first: unknown } } | undefined;
  return helper?.helper.first;
}

beforeEach(() => {
  fake.reset();
});

describe("resetSampleData: the grant", () => {
  it("a grant for another public action throws before any query", async () => {
    const other = await authorizePublic("status.read");
    if (!other.ok) throw new Error("status.read should be open to anyone");
    await expect(resetSampleData(other.grant, make)).rejects.toThrow('A grant for "status.read" was used where only [demo.reset] is allowed.');
    expect(fake.queries).toHaveLength(0);
  });
});

describe("resetSampleData", () => {
  it("with no reset before: puts the data back and writes one log row, all in one transaction", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);

    await expect(resetSampleData(GRANT, make)).resolves.toEqual({ outcome: "done" });

    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("committed");
    // After the first read, every query ran on the transaction's handle, none on the shared client.
    const tx = fake.transactions[0].handle;
    expect(fake.queries.length).toBeGreaterThan(1);
    expect(fake.queries.slice(1).every((q) => q.handle === tx)).toBe(true);
  });

  it("reads the last reset, then takes the lock and reads it again, then empties the tables, then writes the log row", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    await resetSampleData(GRANT, make);

    // The first read is a quick check on the shared client, before any lock or transaction.
    expect(at(LAST_RESET)).toBe(0);
    expect(fake.queries[0].handle).toBe(fake.sql);
    expect(at(LOCK)).toBe(1);
    expect(fake.queriesWith(LAST_RESET)).toHaveLength(2);
    expect(fake.queriesWith(LAST_RESET)[1].handle).toBe(fake.transactions[0].handle);
    expect(at(TRUNCATE)).toBeGreaterThan(at(LAST_RESET));
    expect(at(LOG_INSERT)).toBeGreaterThan(at("insert into policy_documents"));
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
  });

  it("asks the database's own clock how long since the last demo.reset row", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    await resetSampleData(GRANT, make);

    const [query] = fake.queriesWith(LAST_RESET);
    expect(query.text).toContain("clock_timestamp()");
    expect(query.text).toContain("max(created_at)");
    expect(query.values).toContain("demo.reset");
  });

  it("empties all nine tables and loads every row the seed generator made", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    await resetSampleData(GRANT, make);

    const [truncate] = fake.queriesWith(TRUNCATE);
    expect(truncate.text).toContain("restart identity cascade");
    const tables = (truncate.values[0] as { helper: { first: unknown } }).helper.first;
    expect(tables).toEqual(TABLES.map((table) => `public.${table}`));

    expect(insertedRows("departments")).toEqual(company.departments);
    expect(insertedRows("leave_types")).toEqual(company.leave_types);
    expect(insertedRows("leave_allocations")).toEqual(company.leave_allocations);
    expect(insertedRows("leave_requests")).toEqual(company.leave_requests);
    expect(insertedRows("holidays")).toEqual(company.holidays);
    expect(insertedRows("onboarding_tasks")).toEqual(company.onboarding_tasks);
    expect(insertedRows("policy_documents")).toEqual(company.policy_documents);
    // The sample's Activity log history (006 Story 11 check 20, T135), before and after as JSON.
    expect(company.activity_log.length).toBeGreaterThan(0);
    expect(insertedRows("activity_log")).toEqual(
      company.activity_log.map((row) => ({
        ...row,
        before: row.before === null ? null : { json: row.before },
        after: row.after === null ? null : { json: row.after },
      })),
    );
    // People first with no manager, then each manager set: a manager may come later in the list.
    expect(insertedRows("employees")).toEqual(company.employees.map((e) => ({ ...e, manager_id: null })));
    expect(fake.queriesWith("update employees set manager_id")).toHaveLength(1);
  });

  it("writes the log row with the sample HR Admin as the actor and the reset's entry", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: "75.5" }]);
    await resetSampleData(GRANT, make);

    const [log] = fake.queriesWith(LOG_INSERT);
    const entry = resetLogEntry(company);
    expect(log.values).toEqual([
      resetActorId(company),
      entry.action,
      entry.entityType,
      entry.entityId,
      null,
      { json: entry.after },
    ]);
  });

  it.each([
    [0, 60],
    [30, 30],
    ["59.2", 1],
  ])("refuses %s seconds after the last reset: says to wait %s, and changes nothing", async (seconds, wait) => {
    fake.queueRows(LAST_RESET, [{ seconds }]);

    await expect(resetSampleData(GRANT, make)).resolves.toEqual({ outcome: "too_soon", waitSeconds: wait });

    expect(fake.queriesWith(TRUNCATE)).toEqual([]);
    expect(fake.queriesWith("insert into")).toEqual([]);
    expect(fake.queriesWith("update")).toEqual([]);
  });

  it("refused by the first read: never makes the company, takes no lock and opens no transaction", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: 10 }]);
    const maker = vi.fn(make);

    await expect(resetSampleData(GRANT, maker)).resolves.toEqual({ outcome: "too_soon", waitSeconds: 50 });

    expect(maker).not.toHaveBeenCalled();
    expect(fake.queriesWith(LOCK)).toEqual([]);
    expect(fake.transactions).toEqual([]);
  });

  it("refused by the locked read (another reset just finished): changes nothing and rolls back", async () => {
    // The quick read saw no reset; by the time the lock was taken, one had committed.
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    fake.queueRows(LAST_RESET, [{ seconds: 2 }]);

    await expect(resetSampleData(GRANT, make)).resolves.toEqual({ outcome: "too_soon", waitSeconds: 58 });

    expect(fake.queriesWith(LOCK)).toHaveLength(1);
    expect(fake.queriesWith(TRUNCATE)).toEqual([]);
    expect(fake.queriesWith("insert into")).toEqual([]);
  });

  it("makes the company once, only after the first read allows it", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    const maker = vi.fn(make);
    await resetSampleData(GRANT, maker);
    expect(maker).toHaveBeenCalledTimes(1);
    expect(fake.queriesWith(TRUNCATE)).toHaveLength(1);
  });

  it("a maker that throws (the sample data failed its checks): no lock, no transaction, the error goes on", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    await expect(
      resetSampleData(GRANT, () => {
        throw new Error("bad sample");
      }),
    ).rejects.toThrow("bad sample");
    expect(fake.queriesWith(LOCK)).toEqual([]);
    expect(fake.transactions).toEqual([]);
  });

  it("allows a reset 60 seconds after the last one", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: "60.000" }]);
    await expect(resetSampleData(GRANT, make)).resolves.toEqual({ outcome: "done" });
    expect(fake.queriesWith(TRUNCATE)).toHaveLength(1);
  });

  it("rolls back and passes the error on when a load step fails: no log row is kept", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    fake.failOn("insert into leave_requests");

    await expect(resetSampleData(GRANT, make)).rejects.toThrow();

    expect(fake.transactions).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("rolled_back");
    expect(fake.queriesWith(LOG_INSERT)).toEqual([]);
  });

  it("rolls back when the log row fails", async () => {
    fake.queueRows(LAST_RESET, [{ seconds: null }]);
    fake.failOn(LOG_INSERT);

    await expect(resetSampleData(GRANT, make)).rejects.toThrow();
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

describe("one seed, not two", () => {
  it("npm run db:seed loads the data with the same loader as the reset", () => {
    const script = readFileSync(`${ROOT}scripts/seed.ts`, "utf8");
    expect(script).toMatch(/import \{[^}]*\bloadCompany\b[^}]*\} from "@\/lib\/data\/sample-data"/);
    expect(script).not.toMatch(/\btruncate\b/i);
    expect(script).not.toMatch(/insert into/i);
  });

  it("the reset makes its data with the seed's own size and time zone", () => {
    const script = readFileSync(`${ROOT}scripts/seed.ts`, "utf8");
    expect(script).toContain("SEED_SIZE");
    expect(script).toContain("SEED_TIME_ZONE");
  });
});
