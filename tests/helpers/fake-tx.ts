// A fake for the `sql` client in lib/data/db.ts, for tests of code that writes through
// saveChange() (contracts/changes.md sections 1 and 2; task T009).
// It imports neither @/lib/data/db nor postgres: this file is outside lib/data/, so the lint rule
// peoplehub/database-boundary refuses both. It types its own small shapes instead.
//
// A test mocks the module with it:
//   const { fake } = await vi.hoisted(async () => {
//     const { createFakeSql } = await import("@/tests/helpers/fake-tx");
//     return { fake: createFakeSql() };
//   });
//   vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));
// and calls fake.reset() before each test.

/**
 * Something that can run a query: the shared client, or the handle begin() gives its callback.
 * Called as a template it runs a query. Called with anything else, as in
 * tx`insert into t ${tx(rows, "id", "name")}`, it is a postgres.js helper: it runs nothing and gives
 * back what it was called with, so the query records it among its values.
 */
export type FakeHandle = {
  (strings: TemplateStringsArray, ...values: unknown[]): Promise<unknown[]>;
  (first: unknown, ...rest: unknown[]): FakeHelper;
  json(value: unknown): FakeJson;
};

/** What handle.json(value) gives back: the value, marked as sent as json. */
export type FakeJson = { readonly json: unknown };

/** What a helper call handle(first, ...rest) gives back: for an insert, the rows and the column names. */
export type FakeHelper = { readonly helper: { readonly first: unknown; readonly rest: unknown[] } };

/** One query as it ran. */
export type FakeQuery = {
  /** The text, with `$1`, `$2`, … for the values and each run of white space made one space. */
  text: string;
  values: unknown[];
  /** The handle that ran it: the shared client, or one transaction's handle. */
  handle: FakeHandle;
};

/** One begin() call, and how it ended. */
export type FakeTransaction = {
  handle: FakeHandle;
  /** "open" while its callback runs, "committed" when it resolved, "rolled_back" when it threw. */
  state: "open" | "committed" | "rolled_back";
};

/** A Postgres error, as the driver raises it: the fields the app reads. */
export type FakePostgresError = Error & { code?: string; constraint_name?: string };

type QueuedRows = { fragment: string; rows: unknown[] };
type Failure = { fragment: string; code?: string; constraint_name?: string };

export function createFakeSql() {
  const queries: FakeQuery[] = [];
  const transactions: FakeTransaction[] = [];
  let queued: QueuedRows[] = [];
  let failures: Failure[] = [];

  function makeHandle(): FakeHandle {
    const handle = ((first: unknown, ...rest: unknown[]) => {
      // A template's strings are an array with a `raw` list; rows for a helper are not.
      if (!(Array.isArray(first) && "raw" in first)) {
        const helper: FakeHelper = { helper: { first, rest } };
        return helper;
      }

      const text = (first as TemplateStringsArray)
        .reduce((all, part, index) => `${all}$${index}${part}`)
        .replace(/\s+/g, " ")
        .trim();
      queries.push({ text, values: rest, handle });

      const failure = failures.find((f) => text.includes(f.fragment));
      if (failure) {
        const error: FakePostgresError = new Error(`Fake failure on a query with "${failure.fragment}"`);
        if (failure.code !== undefined) error.code = failure.code;
        if (failure.constraint_name !== undefined) error.constraint_name = failure.constraint_name;
        return Promise.reject(error);
      }

      // The first rows queued for a fragment in this text, used once.
      const index = queued.findIndex((q) => text.includes(q.fragment));
      if (index === -1) return Promise.resolve([]);
      const [{ rows }] = queued.splice(index, 1);
      return Promise.resolve(rows);
    }) as FakeHandle;
    handle.json = (value: unknown) => ({ json: value });
    return handle;
  }

  /** The shared client. Its queries are recorded too, so a test can see one that skipped `tx`. */
  const sql = makeHandle() as FakeHandle & {
    begin<T>(fn: (tx: FakeHandle) => T | Promise<T>): Promise<T>;
  };

  // Like postgres.js: the callback's result is the transaction's result. It commits when the
  // callback resolves, and rolls back and rejects with the same error when it throws.
  sql.begin = async <T>(fn: (tx: FakeHandle) => T | Promise<T>): Promise<T> => {
    const transaction: FakeTransaction = { handle: makeHandle(), state: "open" };
    transactions.push(transaction);
    try {
      const result = await fn(transaction.handle);
      transaction.state = "committed";
      return result;
    } catch (error) {
      transaction.state = "rolled_back";
      throw error;
    }
  };

  return {
    sql,
    /** Every query run so far, in order, through any handle. */
    queries,
    /** Every begin() call so far, in order. */
    transactions,
    /** The next query whose text contains `fragment` returns these rows (once). Others return []. */
    queueRows(fragment: string, rows: unknown[]) {
      queued.push({ fragment, rows });
    },
    /** Every query whose text contains `fragment` rejects, with this Postgres code and constraint. */
    failOn(fragment: string, error: { code?: string; constraint_name?: string } = {}) {
      failures.push({ fragment, ...error });
    },
    /** The queries whose text contains `fragment`. */
    queriesWith(fragment: string) {
      return queries.filter((q) => q.text.includes(fragment));
    },
    /** Forgets every query, transaction, queued row and failure. */
    reset() {
      queries.length = 0;
      transactions.length = 0;
      queued = [];
      failures = [];
    },
  };
}

export type FakeSql = ReturnType<typeof createFakeSql>;
