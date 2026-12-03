// How every database connection checks the server before it sends a password (research.md section 0).
// No "server-only" import, so scripts can use it. It holds no secret: the certificate is public.

import { readFileSync } from "node:fs";
import { join } from "node:path";

let ca: string | undefined;

/** Options for every postgres client: check the server's certificate and sign in only with SCRAM. */
export function connectionSecurity() {
  // Read on the first call, so importing this file reads nothing.
  ca ??= readFileSync(join(process.cwd(), "supabase", "prod-ca-2021.crt"), "utf8");
  return {
    ssl: { ca, rejectUnauthorized: true },
    require_auth: "scram-sha-256",
  } as const;
}
