import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

// Only lib/data/ reaches the database (research.md section 3, "How we stop a new route from
// skipping it", point 2). The lint rule must catch every way of writing the import, not only the
// usual spellings: odd relative paths and dynamic import() too (T050).

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const eslint = new ESLint({ cwd: ROOT });

// The rules that keep the database client and driver inside lib/data/ and scripts/.
const BOUNDARY_RULES = new Set(["no-restricted-imports", "peoplehub/database-boundary"]);

/** Lints the code as if it were this file, and returns the boundary messages (and any parse error). */
async function boundaryMessages(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  const fatal = result.messages.filter((message) => message.fatal);
  expect(fatal, "the snippet must parse").toEqual([]);
  return result.messages.filter((message) => message.ruleId && BOUNDARY_RULES.has(message.ruleId));
}

// A path that leaves the repo and comes back in through its own folder name.
const ROUND_TRIP = `../../${basename(ROOT)}/lib/data/db`;

describe("the database client and driver stay inside lib/data/ and scripts/", { timeout: 30_000 }, () => {
  it.each([
    // The spellings T005 already covers, so they stay covered.
    ["app/x.ts", `import { sql } from "@/lib/data/db"; export { sql };`],
    ["app/x.ts", `import { sql } from "../lib/data/db"; export { sql };`],
    ["lib/auth/x.ts", `import { sql } from "../data/db"; export { sql };`],
    ["app/x.ts", `import x from "postgres/src/index.js"; export { x };`],
    // Odd relative spellings.
    ["app/x.ts", `import { sql } from "../lib/./data/db"; export { sql };`],
    ["app/x.ts", `import { sql } from "../lib//data/db"; export { sql };`],
    ["app/x.ts", `import { sql } from "../lib/data/../data/db"; export { sql };`],
    ["app/x.ts", `import { sql } from "@/lib/./data/db"; export { sql };`],
    ["app/x.ts", `import { sql } from "${ROUND_TRIP}"; export { sql };`],
    ["lib/auth/x.ts", `import { sql } from "../data//db"; export { sql };`],
    ["lib/auth/x.ts", `import { sql } from "../../app/../lib/data/db.ts"; export { sql };`],
    // Re-exports.
    ["app/x.ts", `export { sql } from "@/lib/./data/db";`],
    ["app/x.ts", `export * from "../lib/data/./db";`],
    // Dynamic import() and require().
    ["app/x.ts", `export const f = () => import("@/lib/data/db");`],
    ["app/x.ts", "export const f = () => import(`@/lib/data/db`);"],
    ["lib/auth/x.ts", `export const f = () => import("../data/db");`],
    ["app/x.ts", `export const f = () => import("postgres");`],
    ["lib/auth/x.ts", `export const f = () => import("postgres/src/index.js");`],
    ["app/x.ts", `export const f = () => require("../lib/data/db");`],
    ["app/x.ts", `export const f = () => require("postgres");`],
    // lib/data/ may use the client, but only db.ts may use the driver.
    ["lib/data/x.ts", `export const f = () => import("postgres");`],
  ])("refuses, in %s: %s", async (filePath, code) => {
    expect(await boundaryMessages(filePath, code)).not.toEqual([]);
  });

  it.each([
    ["lib/data/x.ts", `import { sql } from "./db"; export { sql };`],
    ["lib/data/x.ts", `export const f = () => import("./db");`],
    ["lib/data/x.ts", `import { sql } from "@/lib/data/db"; export { sql };`],
    ["lib/data/db.ts", `import postgres from "postgres"; export { postgres };`],
    ["scripts/x.ts", `export const f = () => import("postgres");`],
    ["scripts/x.ts", `import { sql } from "../lib/data/db"; export { sql };`],
    // Other files in lib/data/ are not the client.
    ["app/x.ts", `import { listDemoUsers } from "@/lib/data/employees"; export { listDemoUsers };`],
    ["app/x.ts", `export const f = () => import("@/lib/data/status");`],
    // A dynamic import whose address is only known when it runs is not judged.
    ["app/x.ts", `export const f = (name: string) => import(name);`],
  ])("allows, in %s: %s", async (filePath, code) => {
    expect(await boundaryMessages(filePath, code)).toEqual([]);
  });
});
