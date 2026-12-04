import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The client starts on first use, so importing db.ts needs no settings (a build has none).
// No test here may reach a database: with DATABASE_URL unset, no client can be made.

// A stand-in for the postgres package, so a test can see the options the client is made with.
// It never opens a connection.
const postgresMock = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>(() => vi.fn()));
vi.mock("postgres", () => ({ default: postgresMock }));

const store = globalThis as typeof globalThis & { peopleHubSql?: unknown };

let savedUrl: string | undefined;
let savedClient: unknown;

beforeEach(() => {
  savedUrl = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  // A client cached by an earlier import would hide the error.
  savedClient = store.peopleHubSql;
  delete store.peopleHubSql;
  // Load db.ts and config.ts afresh, so no settings or client are left from before.
  vi.resetModules();
});

afterEach(() => {
  if (savedUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = savedUrl;
  if (savedClient === undefined) delete store.peopleHubSql;
  else store.peopleHubSql = savedClient;
});

describe("database client", () => {
  it("can be imported with DATABASE_URL unset", async () => {
    await expect(import("@/lib/data/db")).resolves.toHaveProperty("sql");
  });

  it("throws the missing-setting error naming DATABASE_URL when used as a query tag", async () => {
    const { sql } = await import("@/lib/data/db");
    expect(() => sql`select 1`).toThrow("Missing setting: DATABASE_URL");
  });

  it("gives every query a 10-second limit (research.md 10)", async () => {
    postgresMock.mockClear();
    // The address is never reached: postgres is the stand-in above.
    vi.stubEnv("DATABASE_URL", "postgres://nobody:nothing@127.0.0.1:1/none");
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    try {
      const { sql } = await import("@/lib/data/db");
      expect(() => sql`select 1`).not.toThrow();
      expect(postgresMock).toHaveBeenCalledTimes(1);
      expect(postgresMock.mock.calls[0][1]).toMatchObject({
        prepare: false,
        max: 5,
        connect_timeout: 5,
        query_timeout: 10,
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("sends one query at a time on each connection (research.md 10)", async () => {
    postgresMock.mockClear();
    // The address is never reached: postgres is the stand-in above.
    vi.stubEnv("DATABASE_URL", "postgres://nobody:nothing@127.0.0.1:1/none");
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    try {
      const { sql } = await import("@/lib/data/db");
      expect(() => sql`select 1`).not.toThrow();
      expect(postgresMock).toHaveBeenCalledTimes(1);
      expect(postgresMock.mock.calls[0][1]).toMatchObject({
        max_pipeline: 1,
        query_timeout: 10,
        prepare: false,
        max: 5,
        connect_timeout: 5,
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
