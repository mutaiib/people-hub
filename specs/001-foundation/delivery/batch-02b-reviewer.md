VERDICT: PASS

# Batch 02b: reviewer report (T005 amended [Rule], T007 tick)

Date: 2026-12-03. Reviewer: Opus. I checked only uncommitted changes: `eslint.config.mjs` and the
T007 tick in `tasks.md`. I skipped `.delivery/`, `specs/001-foundation/delivery/` and
`.env*.local`, and did not open them. I checked T005 against its amended text at commit 6e71556
(tasks.md:47). The working copy still has that exact text. The only change to tasks.md is the
T007 tick.

## 1. What I ran myself

| Check | Result |
|---|---|
| T005's done-check, the 4 cases exactly as the task text gives them | All right (section 2) |
| A wider set of 35 cases | 35 of 35 right (section 3) |
| The same done-check against the old config at HEAD (fail-first) | The 3 cases that should be blocked are allowed. The `./db` case is allowed. So the old rule does fail the new check |
| `npm run lint` | Exit 0 |
| `npm test` | Exit 0 (`tsc --noEmit`, then "No test files found") |
| `npm run build` | Exit 0. Routes `/` and `/_not-found`. `AGENTS.md` and `CLAUDE.md` unchanged |
| `supabase/config.jsonc` and `scripts/db-migrate.sh` compared with commit 7a5f566 | Unchanged. `bash -n` passes |

## 2. T005: meets its amended text

The done-check, run as `printf '<import>' | npx eslint --stdin --stdin-filename <file>`:

| Import | File | Task says | Result |
|---|---|---|---|
| `import { sql } from "../lib/data/db"` | `app/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import { sql } from "../data/db"` | `lib/auth/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import x from "postgres/src/index.js"` | `app/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import { sql } from "./db"` | `lib/data/x.ts` | pass | exit 0. The only message is an unused-variable warning, which does not change the exit code |

The rule against each part of the task text:
- "`postgres` only in `lib/data/db.ts` and `scripts/**`": `^postgres(/.*)?$` is in every block
  except the last one, which turns the rule off for `lib/data/db.ts` and `scripts/**`. It blocks
  the package and any file inside it. It does not block look-alike packages such as
  `postgres-array`.
- "the client only in `lib/data/**` and `scripts/**`, written as `@/lib/data/db` or as a relative
  path": the general block bans `@/lib/data/db`, and any `./` or `../` path through `lib/`, with or
  without a file extension. The new `lib/**` block also bans `./data/db` and `../data/db`, which
  can reach the client from inside `lib/` without naming `lib/`. The `lib/data/**` block keeps only
  the driver ban.
- The block order is right. In ESLint's flat config, a later block replaces an earlier block's
  options for the same rule. So `lib/data/**` overrides `lib/**`, and `lib/data/db.ts` and
  `scripts/**` turn the rule off.

**[Rule] handling:** the builder's report says an Opus subagent wrote the change, as AGENTS.md
requires for `[Rule]` tasks. The subagent's case files are in the scratchpad the report names,
with timestamps that match. I cannot see which model ran from here, so I am relying on the report,
as my role says to.

**Test-first:** the report says the subagent ran the done-check on the old config first and saw it
fail. I confirmed this myself. I copied the HEAD config to my scratchpad and ran the same four
cases with `--config`. The old rule allowed all three cases that should be blocked. It still
blocked `@/lib/data/db`, which shows the copied config was really in use.

## 3. Wider cases (35, all right)

**Blocked, as they should be (20):**
- `@/lib/data/db` from `app/page.tsx` and from `lib/auth/guard.ts`.
- `../../../lib/data/db` from `app/(app)/people/page.tsx`.
- `../lib/data/db.ts` and `../lib/data/db.js` from `app/x.ts`.
- `./lib/data/db` from a root file (`proxy.ts`).
- `../lib/data/db` from `components/` and from `tests/`.
- `./data/db` from `lib/x.ts`.
- `../../lib/data/db` from `lib/auth/`.
- `../../data/db` from `lib/domain/sub/`.
- `../data/db` from `lib/seed/`.
- `export { sql } from "../data/db"` and `export * from "@/lib/data/db"` from `lib/auth/`.
- `import type { Sql } from "postgres"` from `lib/auth/`.
- `postgres` from `app/` and from `lib/data/employees.ts`.
- `postgres/cf/src/index.js` from `components/`.
- `postgres/src/index.js` from `lib/data/employees.ts`.
- `Postgres` (capital P) from `lib/auth/`.

**Allowed, as they should be (15):**
- From `lib/data/employees.ts`: `./db`, `@/lib/data/db` and `../data/db`.
- From `lib/data/sub/`: `../db`.
- From `lib/data/db.ts`: `postgres`.
- From `scripts/seed.ts`: `postgres`, `../lib/data/db` and `@/lib/data/db`.
- From `scripts/sub/`: `postgres/src/index.js`.
- Look-alikes, no false positives: `@/lib/data/employees`, `../data/dbx`, `@/lib/database`,
  `../lib/data/db-types`, `postgres-array`, `pg`.
- The two known gaps, which the coordinator has sent to T050: `../lib/./data/db`, and a dynamic
  `import("@/lib/data/db")`. I tested them to confirm they still get through, which matches the
  builder's description.

## 4. T007: the tick is correct

The amended text at 6e71556 names `supabase/config.jsonc`. That file exists and has not changed
since 7a5f566. `scripts/db-migrate.sh` has not changed either, and in batch 02 I checked it against
the same text (`batch-02-reviewer.md`, T007), which this amendment did not change apart from the
file name. One thing is still unproven: that `db push` reads `config.jsonc` (log F5). T012 will
show it.

## 5. Findings

None.

## 6. Notes, no action needed

- Builder note 2, a rare false block: a non-data folder under `lib/` with its own `data/db` file
  could not import it as `./data/db`. I agree it is harmless, because the plan's source tree
  (plan.md:166-184) has no such file. If a later phase adds one, the lint error will make it
  obvious.
- I also checked the amended T001 text from the same commit, though it is outside this batch.
  `next.config.ts:5-7` still has `agentRules: false` and `experimental.agentUpgrade: false`. It has
  no `cacheComponents` or `partialPrefetching`, which matches the new text.
