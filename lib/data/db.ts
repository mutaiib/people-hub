import "server-only";
import postgres from "postgres";
import { getConfig } from "@/lib/config";
import { connectionSecurity } from "@/lib/data/connection-security";

// One client for the whole app. Kept on globalThis so a hot reload in development reuses it.
const store = globalThis as typeof globalThis & { peopleHubSql?: postgres.Sql };

function createClient(): postgres.Sql {
  return postgres(getConfig().DATABASE_URL, {
    // Never talk to the database without encryption.
    ...connectionSecurity(),
    // The transaction pooler does not support prepared statements.
    prepare: false,
    max: 5,
    connect_timeout: 5,
    // Give up on any query after 10 seconds, so a hung read shows the error screen (research.md 10).
    query_timeout: 10,
    // Supabase's transaction pooler (port 6543) hangs on pipelined queries (research.md 10).
    max_pipeline: 1,
  });
}

let client: postgres.Sql | undefined;

// Makes the client the first time it is needed, so importing this file reads no settings.
// If the settings are missing it throws, and the next use tries again.
function getClient(): postgres.Sql {
  if (client) return client;
  client = store.peopleHubSql ?? createClient();
  if (process.env.NODE_ENV !== "production") store.peopleHubSql = client;
  return client;
}

// Stands in for the client: calling it or reading a property makes the client, then passes
// the call or the property through unchanged. The target is a function so it can be called.
export const sql = new Proxy((() => {}) as unknown as postgres.Sql, {
  apply: (_target, _thisArg, args) => Reflect.apply(getClient(), undefined, args),
  get: (_target, property) => Reflect.get(getClient(), property),
  has: (_target, property) => Reflect.has(getClient(), property),
});
