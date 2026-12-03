VERDICT: IN SCOPE

# Batch 02 audit: T004, T005, T006, T007 (scope and process)

Date: 2026-12-03. Uncommitted changes only, against `7a635cf`. I did not open `.env.local`. I did
not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## Trace of changes

| File | Task | Check against the task |
|---|---|---|
| `.env.example` | T004 | The four names, no secret values, `COMPANY_TIME_ZONE=Asia/Kolkata`, and the two `LIVE_` lines commented |
| `lib/config.ts` | T004 | `server-only`, lazy `getConfig()`, 32-character minimum, zone default, error names the variable, `getVersion()`. Keeping the first read follows research.md section 10 |
| `eslint.config.mjs:9-35` | T005 | The two bans and the allowed paths match the task text |
| `render.yaml` | T006 | Every value in the task is there. `name: peoplehub` (line 3) is the only extra; the one web service needs a name |
| `scripts/db-migrate.sh` | T007 | `dev`/`live`, the right file and variable, `db push --db-url`, host only, error when empty. The usage and bad-address errors (lines 14-16, 42-45) support those |
| `supabase/config.jsonc` | T007 | Output of `npx supabase init`. Name accepted by the coordinator |
| `supabase/.gitignore` | T007 | Output of `init`. Kept by coordinator decision |
| `specs/001-foundation/tasks.md` | – | Only the ticks for T004, T005, T006 |

- Dependencies: `package.json` and `package-lock.json` are unchanged.
- Routes, tables, columns, screen text: none added. The messages in `lib/config.ts`,
  `eslint.config.mjs` and `db-migrate.sh` are for developers, not screens.
- Minor: `lib/config.ts:3` also exports the type `Config`. T004 names `getConfig()` and
  `getVersion()` only. It is the return type of `getConfig()`, so I count it under T004.

## Process

| Check | Result |
|---|---|
| Ticks | T004-T006 ticked. T007 is still unticked, which was right when the builder stopped. With `config.jsonc` now accepted, the coordinator needs to get it ticked when the batch closes |
| Spec, plan, contracts unchanged | Pass |
| `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.specify/`, root `.gitignore` unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `7a635cf` |
| No `NEXT_PUBLIC_*` | Pass: none in `app/`, `lib/`, `scripts/`, `supabase/`, `render.yaml`, `.env.example`, `eslint.config.mjs` |
| Nothing from a later task | Pass: no migration, `lib/types.ts`, `lib/data/`, tests or seed |

## The builder's note: relative imports pass the T005 rule

**The code is in scope and matches T005 as written.** T005 names the path `@/lib/data/db`. The
builder was right to flag the gap and not widen the rule alone.

**The gap is real, and it is in the task text.** research.md section 3 (the lint rule, item 2) says
only `lib/data/` may import the database client. `eslint.config.mjs:15` matches that exact path
string only. So `../lib/data/db` or `../data/db` from `app/`, `components/` or `lib/auth/` passes
lint.

**What it lets through:** such a file can query the database directly, with no grant. The grant
type only protects calls that go through `lib/data/` functions. The planned coverage test (T035)
only checks that a file calls `authorize(` or `requireUser(`. So neither would catch it.

**My view:** do not change the code in this batch. Send it to the planner as a design gap: one
added sentence in T005 saying relative paths to `lib/data/db` are banned too, then
`/speckit-analyze`. Best settled before T014 creates `lib/data/db.ts`. I read the rule only; I did
not run lint against a relative import.

## Not checked

- Whether `supabase/config.jsonc` and `supabase/.gitignore` are unedited `init` output. I rely on
  the builder's report.
- I did not re-run the tests, lint, build or the migrate script.
