VERDICT: PASS

# Batch 02: reviewer report (T004, T005, T006, T007)

Date: 2026-12-03. Reviewer: Opus. I checked only uncommitted changes and skipped `.delivery/`,
`specs/001-foundation/delivery/` and `.env.local`. I did not open `.env.local`. I only ran
`git check-ignore` on it.

The batch does what each task's text says. It has one major finding, but the finding is about the
task text, not the builder's work. It needs a ruling from the planner (section 4). No `[Rule]`
tasks are in the batch, and none of the tasks in tasks.md lines 46 to 49 carry the tag. This is
not a test-only batch, so the test-first gate does not apply.

## 1. What I ran myself

| Check | Result |
|---|---|
| `npm test` | Exit 0: `tsc --noEmit` passes, then "No test files found" |
| `npm run lint` | Exit 0 |
| `npm run build` | Exit 0. Routes `/` and `/_not-found`. `AGENTS.md` and `CLAUDE.md` checksums unchanged |
| `git check-ignore .env.example` | Prints nothing (exit 1), so the file will be committed |
| `git check-ignore .env.local .env.live.local supabase/.temp` | Prints all three |
| tasks.md diff | Only T004, T005 and T006 are ticked. T007 is not ticked |
| Lint rule, 17 cases through `eslint --stdin` | Results in section 4 |
| `scripts/db-migrate.sh`, run on a scratchpad copy with fake settings and a fake `npx` | Results under T007 |
| `supabase/config.jsonc` | Plain `supabase init` output. Secrets appear only as `env(...)` references, with no values written in |

## 2. Task by task

**T004**: meets the task text and research.md section 10 (research.md:278-301).
- `.env.example` has `DATABASE_URL`, `DATABASE_ADMIN_URL` and `SESSION_SECRET` with no values, and
  `COMPANY_TIME_ZONE=Asia/Kolkata`. The two `LIVE_*` lines are commented out and marked as
  belonging in `.env.live.local`. No `NEXT_PUBLIC_` text appears, so the later scan in T036 will
  not trip on this file.
- `lib/config.ts:1` imports `server-only`. `getConfig()` reads the settings on first use, not
  when the file loads, and keeps them after the first successful read (research.md:296, "reads the
  variables once").
- A missing value raises an error that names the variable (`lib/config.ts:16`). A short secret
  raises an error that gives the minimum length, not the value (`:28`). The time zone defaults to
  `Asia/Kolkata`.
- `getVersion()` returns the first 7 characters of `RENDER_GIT_COMMIT`, or `dev`.
- The key names (`getConfig().DATABASE_URL`) match what T014 will use.

**T005**: meets the task text.
- `postgres` is allowed only in `lib/data/db.ts` and `scripts/**`.
- `@/lib/data/db` is allowed only in `lib/data/**` and `scripts/**`.
- The three config blocks are layered correctly. In ESLint's flat config, a later block replaces
  an earlier block's options for this rule. So the `lib/data/**` block lists `postgres` again, and
  the comment at `eslint.config.mjs:18` explains why.
- My own runs agree with the builder's (section 4, table).
- I found no later task that needs `import type ... from "postgres"` outside `db.ts`, which the
  rule would also block. I searched tasks.md, plan.md, research.md, data-model.md and contracts/.

**T006**: meets the task text. Every value the task names is present: `runtime: node`,
`region: singapore`, `plan: free`, `branch: main`, the build and start commands,
`healthCheckPath: /api/status`, `NODE_VERSION` as the string `"22"`, `COMPANY_TIME_ZONE`, and
`DATABASE_URL` and `SESSION_SECRET` with `sync: false`. No secret values are in the file. The
service name `peoplehub` is not given in any doc, but Render needs a name, and this one matches
the project names in plan.md:31. I accept it.

**T007**: meets the task text, given the coordinator's ruling on `config.jsonc`.
- I ran the script on a scratchpad copy, with fake settings and a fake `npx` that hides the
  password:
  - No argument: prints usage, exit 1.
  - `dev` with no `.env.local`, or with `DATABASE_ADMIN_URL=` empty: "DATABASE_ADMIN_URL is empty.
    Add it to .env.local.", exit 1.
  - A value that is not an address: an error that does not repeat the value, exit 1.
  - A real-looking address: prints `Target (dev): aws-0-ap-southeast-1.pooler.supabase.com` (host
    only), then calls `npx supabase db push --db-url <address>`.
  - `live` uses `LIVE_DATABASE_ADMIN_URL` from `.env.live.local`. A `DATABASE_ADMIN_URL` set in the
    shell is ignored, which is correct.
  - A line `X=$(touch …)` in the env file did not run. The script reads the file with Node's
    `parseEnv` (Node v22.23.1 here), not with `source`.
- One thing I could not check: whether the Supabase CLI's own error messages ever print the full
  address. Only a real run can show that, and T012 does the first one.
- T007 is still unticked in tasks.md. Now that `config.jsonc` is accepted, someone should tick it
  when the docs are renamed.
- `supabase/.gitignore` is kept, as the coordinator decided. It adds nothing harmful.

## 3. Findings

### F1: major, needs a planner ruling. This is not a builder defect.

- **Task:** T005. **File:** `eslint.config.mjs:6-9` and `:19-34`.
- **Rule or text broken:** research.md:105, "A lint rule: only `lib/data/` may import the database
  client." The task text (tasks.md:47) names only the import path `@/lib/data/db`, and the builder
  did exactly that. But the same file reached through a relative path gets past the rule. So the
  rule does not do what research.md asks of it.
- **Why it matters:** research.md:84-106 lists three layers that stop a route from skipping the
  guard. Layer 1, the grant type, protects only the functions in `lib/data/`. A page that imports
  `sql` directly never calls those functions, so it never needs a grant. Layer 3, the
  guard-coverage test, checks only that `authorize(` is called somewhere in the file. It does not
  check whether a raw query also runs. That leaves layer 2, this lint rule, as the only thing that
  stops a page from querying the database directly. Right now a relative import gets past it.
- **Fix (for the planner to put in T005's text, then a builder to make):** add a `patterns` entry
  next to the existing `paths` entries, in both the general block and the `lib/data/**` block:
  - database client: `{ regex: "(^|/)data/db(\\.[cm]?[jt]sx?)?$", message: … }`
  - driver subpaths: `{ regex: "^postgres/", message: … }`

  I tried both through `--rule`. Results below, under "with the fix". There were no false
  positives on `@/lib/data/employees` or `@/lib/database`.

## 4. My view on the builder's note: "a relative import of lib/data/db is not caught"

The builder is right, and the gap matters (see F1). Here is everything I ran. "Blocked" means
`no-restricted-imports` reported it.

| File | Import | Now | With the fix |
|---|---|---|---|
| `app/page.tsx` | `postgres` | blocked | blocked |
| `app/page.tsx` | `@/lib/data/db` | blocked | blocked |
| `app/page.tsx` | `../lib/data/db` | **not blocked** | blocked |
| `app/(app)/people/page.tsx` | `../../../lib/data/db` | **not blocked** | blocked |
| `lib/auth/guard.ts` | `../data/db` | **not blocked** | blocked |
| `lib/auth/guard.ts` | `export { sql } from "@/lib/data/db"` | blocked | blocked |
| `lib/auth/guard.ts` | `import type { Sql } from "postgres"` | blocked | blocked |
| `components/x.tsx` | `postgres/cf/src/index.js` (a file inside the package) | **not blocked** | blocked |
| `tests/x.test.ts` | `@/lib/data/db` | blocked | blocked |
| `lib/data/employees.ts` | `@/lib/data/db`, `./db` | allowed | allowed |
| `lib/data/employees.ts` | `postgres` | blocked | blocked |
| `lib/data/db.ts`, `scripts/seed.ts` | `postgres`, `@/lib/data/db` | allowed | allowed |

Other ways around the rule, and what already covers them:
- `require("postgres")`: `@typescript-eslint/no-require-imports` already reports it, from Next's
  TypeScript config.
- `@/lib/data/db.ts` (with the extension): `tsc` rejects `.ts` in import paths because
  `allowImportingTsExtensions` is off, so `npm test` would fail.
- `import("@/lib/data/db")` (dynamic import): **not caught.** `no-restricted-imports` ignores
  dynamic imports, and the suggested patterns would not catch them either. Catching them needs a
  `no-restricted-syntax` rule on `ImportExpression`, which no doc names. This is far less likely
  to happen by accident than a relative import. I suggest the planner decide whether it is worth a
  line in the plan, or whether the T050 security review is enough to catch it.

Question for the planner: this rule is layer 2 of the guard's protection (research.md:102-106).
AGENTS.md says a task is `[Rule]` if it writes or changes "the server-side guard every request
passes through". If T005 is changed to add the fix, the planner should decide whether that change
counts as `[Rule]` work and has to run on Opus.

## 5. Notes, no action needed

- The builder chose not to run `supabase init --force` for the "experimental stack". That was
  correct: no task asks for it.
- The ESLint 10 question from batch 01 is still open, and T005 now depends on ESLint. Lint passes
  on 10.16.0. The JSON formatter works. The `unix` formatter has moved out of ESLint 10's core,
  which matters only to anyone who uses it from the command line.
