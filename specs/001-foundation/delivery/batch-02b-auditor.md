VERDICT: IN SCOPE

# Batch 02b audit: T005 (amended, [Rule]) and T007 (tick only)

Date: 2026-12-03. Uncommitted changes only, against `6e71556`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## Trace of changes

| File | Task | What |
|---|---|---|
| `eslint.config.mjs:5-25` | T005 | Ban entries are now regex patterns, with a longer comment. Still `no-restricted-imports` |
| `eslint.config.mjs:30-50` | T005 | The existing blocks use `patterns`. The new `lib/**` block (lines 36-44) bans `../data/db` from inside `lib/`, which the amended text and done-check ask for |
| `specs/001-foundation/tasks.md:49` | T007 | Tick only |

Blocking file extensions (`.ts`, `.js` and so on, line 8) is a form of the relative path T005
bans, so I count it under T005. No new file, dependency, export, route, table or screen text.

## T005 done-check, run by me

`printf '<import>' | npx eslint --stdin --stdin-filename <file>`

| Import | As file | Expected | Result |
|---|---|---|---|
| `import { sql } from "../lib/data/db"` | `app/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import { sql } from "../data/db"` | `lib/auth/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import x from "postgres/src/index.js"` | `app/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import { sql } from "./db"` | `lib/data/x.ts` | pass | exit 0 |
| `npm run lint` | – | pass | exit 0 |

More cases against the task sentence, all as expected:

| Import | As file | Result |
|---|---|---|
| `@/lib/data/db` | `app/x.ts` | blocked |
| `../../lib/data/db` | `components/a/x.tsx` | blocked |
| `./data/db` | `lib/x.ts` | blocked |
| `@/lib/data/db` | `lib/data/x.ts`, `scripts/x.ts` | allowed |
| `../lib/data/db` | `scripts/x.ts` | allowed |
| `postgres` | `app/x.ts`, `lib/auth/x.ts`, `lib/data/x.ts` | blocked |
| `postgres` | `lib/data/db.ts`, `scripts/x.ts` | allowed |

## T007 tick

`scripts/` and `supabase/` show no change from `7a5f566`. `supabase/config.jsonc` exists, as the
amended text says. `bash -n scripts/db-migrate.sh` passes. I did not run the script or
`supabase init` again. The tick is justified.

## Process

| Check | Result |
|---|---|
| Ticks | Pass. T007 ticked now. T005 was already ticked at `6e71556`; its amended done-check now passes |
| Spec, plan, contracts unchanged | Pass. The only `tasks.md` change is the T007 tick |
| No commits by the builder | Pass: `HEAD` is still `6e71556` |
| `[Rule]` task on Opus | The builder reports an Opus subagent wrote T005, and `log.md` planned it. I cannot check the model myself, nor the fail-first run |
| Nothing from a later task | Pass |
| No `NEXT_PUBLIC_*` | Pass: none in the diff |

## Note (does not change the verdict)

The odd path spellings and dynamic `import()` are deferred to T050 by the coordinator. I did not
re-test them. The T050 text (`tasks.md:167`) names neither, so the deferral lives only in
`delivery/log.md`. Whoever runs T050 needs to be handed those two lines, or the planner needs to
add them to the task.
