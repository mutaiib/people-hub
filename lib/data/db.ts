import "server-only";
import postgres from "postgres";
import { getConfig } from "@/lib/config";

// One client for the whole app. Kept on globalThis so a hot reload in development reuses it.
const store = globalThis as typeof globalThis & { peopleHubSql?: postgres.Sql };

function createClient(): postgres.Sql {
  return postgres(getConfig().DATABASE_URL, {
    // Never talk to the database without encryption.
    ssl: "require",
    // The transaction pooler does not support prepared statements.
    prepare: false,
    max: 5,
    connect_timeout: 5,
  });
}

export const sql = store.peopleHubSql ?? createClient();

if (process.env.NODE_ENV !== "production") store.peopleHubSql = sql;
