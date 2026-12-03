import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The client starts on first use, so importing db.ts needs no settings (a build has none).
// No test here may reach a database: with DATABASE_URL unset, no client can be made.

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
});
