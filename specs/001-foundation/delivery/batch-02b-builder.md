# Batch 02b: builder report (T005 amended, T007)

Date: 2026-12-03. Stopped after T005 and T007. Nothing committed.

## 1. Tasks done

| Task | Result | Who |
|---|---|---|
| T005 `[Rule]` (amended text) | Done. Its `[X]` from batch 02 was stale; the new done-check now passes, so the tick stands | **Opus subagent** wrote the change. I reran the done-check, lint and tests myself |
| T007 (amended text) | Done, ticked. No code change: `supabase/config.jsonc` exists, `scripts/db-migrate.sh` passes `bash -n`, and both are unchanged since commit `7a5f566`. The script's behaviour test is in `batch-02-builder.md` section 3 | Me (Sonnet) |

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M eslint.config.mjs                      (T005, by the Opus subagent)
 M specs/001-foundation/tasks.md          (tick for T007 only)
 M specs/001-foundation/delivery/log.md   (not mine: the coordinator's line)
?? specs/001-foundation/delivery/batch-02b-builder.md   (this report)
```

What changed in `eslint.config.mjs`:
- The exact-name entries became regex `patterns` in the same `no-restricted-imports` rule.
- `postgres` and any `postgres/...` path are banned.
- The database client is banned as `@/lib/data/db` or a relative path through `lib/`, with or without a file extension.
- A new `lib/**` block also bans `../data/db`-style paths that skip `lib/`.
- `lib/data/**` may import the client but not the driver. `lib/data/db.ts` and `scripts/**` may import both.

## 3. Test output

**Fail first** (Opus subagent, old config): the three "fail" cases of the done-check were all **allowed** (exit 0), which is wrong. The `./db` case passed, which is right. In its wider set of 70 cases, 50 were right and 20 were wrong, all of them imports that should have been blocked.

**After the change, rerun by me** with `printf '<import>' | npx eslint --stdin --stdin-filename <file>`:

| Import | As file | Expected | Result |
|---|---|---|---|
| `import { sql } from "../lib/data/db"` | `app/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import { sql } from "../data/db"` | `lib/auth/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import x from "postgres/src/index.js"` | `app/x.ts` | fail | exit 1, `no-restricted-imports` |
| `import { sql } from "./db"` | `lib/data/x.ts` | pass | exit 0 (only an unused-variable warning) |

The subagent reports 70 of 70 right in its wider set after the change. I did not rerun that set. Its case files are in the scratchpad: `/tmp/claude-1000/s/660825222252/scratchpad/cases.sh`, `done-check.txt`, `wide.txt`, `gaps.txt`.

`npm run lint`: exit 0, no output.

`npm test`: exit 0.

```
 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub

No test files found, exiting with code 0

include: **/*.test.ts
exclude:  **/node_modules/**, **/.git/**
```

`npm run build`: passes (routes `/`, `/_not-found`).

No browser was used. No command touched a remote database. No `.env*.local` file was opened.

## 4. Questions and known gaps

1. **Odd path spellings get through.** `../lib/./data/db`, `../lib/data/../data/db` and `..//lib/data/db` are allowed, because the rule matches the import text, not the file it points to. Closing this needs a different rule (for example `import/no-restricted-paths`), and T005 names `no-restricted-imports`. The subagent suggests leaving it to the T050 security review, with dynamic `import()` (already sent there: `log.md`, F4). Planner or owner to decide.
2. **Rare false block, no answer needed unless the layout changes.** Inside `lib/`, a non-data folder with its own `data/db` file (for example `lib/auth/data/db.ts`) could not be imported as `./data/db`. The plan's layout has no such file.
3. The patterns ignore letter case (ESLint's default), so `@/lib/Data/DB` is blocked too.
4. Still unproven: that `supabase db push` reads `config.jsonc` (`log.md`, F5; first real run is T012).

## 5. Deviations from the task text

None. The task does not say how to build the rule; the choices are listed in section 2.

## 6. Parking-lot ideas

None added.
