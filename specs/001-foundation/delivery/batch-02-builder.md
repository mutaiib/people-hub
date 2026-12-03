# Batch 02: builder report (T004, T005, T006, T007)

Date: 2026-12-03. Stopped after T007. Nothing committed.
**T004, T005 and T006 are done. T007 is not ticked: one file name does not match. See question 1.**

## 1. Tasks

| Task | Result | Check |
|---|---|---|
| T004 | Done, ticked | `git check-ignore .env.example` prints nothing. `git check-ignore .env.local` prints `.env.local`. I did not open, print or write `.env.local` |
| T005 | Done, ticked | `npm run lint` passes |
| T006 | Done, ticked | `render.yaml` parses and holds every value in the task |
| T007 | **Partly done, not ticked** | `scripts/db-migrate.sh` is written and tested with fake settings. `npx supabase init` ran, but wrote `supabase/config.jsonc`, not `supabase/config.toml` |

No task is tagged `[Rule]`, and I judged none of them to fit the `[Rule]` list. No Opus subagent ran.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M eslint.config.mjs
 M specs/001-foundation/tasks.md          (ticks for T004–T006 only)
?? .env.example
?? lib/config.ts
?? render.yaml
?? scripts/db-migrate.sh
?? supabase/config.jsonc                  (written by `supabase init`, not edited)
?? supabase/.gitignore                    (written by `supabase init`, not edited)
?? specs/001-foundation/delivery/batch-02-builder.md   (this report)
```

`delivery/log.md` also shows in `git status`; it is not mine. `supabase/.temp/` exists and git ignores it. `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.specify/` and the root `.gitignore` show no change.

## 3. Test output

`npm test` (exit 0):

```
> tsc --noEmit && vitest run

 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub

No test files found, exiting with code 0

include: **/*.test.ts
exclude:  **/node_modules/**, **/.git/**
```

`npm run lint`: exit 0. `npm run build`: passes (routes `/`, `/_not-found`).

Extra checks, run from stdin or the scratchpad, so no test files were added to the repo:

- **Lint rule** (T005): `postgres` is blocked in `app/page.tsx`, `components/x.tsx`, `lib/auth/guard.ts` and `lib/data/employees.ts`, and allowed in `lib/data/db.ts` and `scripts/seed.ts`. `@/lib/data/db` is blocked in the first three, and allowed in `lib/data/employees.ts`, `lib/data/db.ts` and `scripts/seed.ts`.
- **Migrate script** (T007), on a copy in the scratchpad with fake settings and a stand-in `npx`:
  - no argument: prints usage, exit 1;
  - missing file or empty value: names the variable and the file, exit 1;
  - `dev` and `live`: print `Target (dev|live): <host>`, then call `supabase db push --db-url <the right variable>`;
  - bad address: says it is not valid without repeating it, exit 1.
- **`lib/config.ts`** with fake values: names `DATABASE_URL` or `SESSION_SECRET` when missing; refuses a 31-character secret; accepts 32; zone defaults to `Asia/Kolkata`; `getVersion()` gives `dev`, or the first 7 characters of the commit.

No command ran against a remote database or Supabase project. No `supabase link` or `login`. No browser was used.

## 4. Questions

1. **T007: `config.toml` or `config.jsonc`?** The installed CLI (`supabase@3.5.0`, from T002) writes `supabase/config.jsonc`. `supabase init --help` has no option for TOML; its `--force` text says it removes any `config.toml` when writing the JSONC file. `tasks.md` (T007) and the plan's source tree (`plan.md:190`) say `config.toml`. I did not convert the file by hand or install an older CLI. Choices I see:
   - **A (I suggest this):** accept `config.jsonc` and change the name in T007 and the plan tree. No code changes.
   - **B:** require `config.toml`. The planner would need to name how to make it (for example an older CLI version).

   Not tested: that `db push` reads `config.jsonc`. It needs a database, which this batch may not touch. T012 is the first real run.
2. **`supabase/.gitignore`.** `init` also wrote this file. No doc names it. The root `.gitignore` already ignores `.env*`, `supabase/.temp/` and `supabase/.branches/`, so it adds nothing needed. I left it. Keep it or delete it?

Notes, no answer needed:
- T005 bans the import path `@/lib/data/db`, as written. A relative import such as `../lib/data/db` is not caught by the rule.
- The CLI's output suggests an "experimental stack" with `supabase init --force`. I did not run it.

## 5. Deviations from the task text

1. **T007:** `supabase/config.jsonc` instead of `supabase/config.toml` (question 1). `supabase/.gitignore` was also created (question 2).
2. No other deviation. Choices the task text left open:
   - `render.yaml` needs a service name; I used `peoplehub`.
   - `db-migrate.sh` takes the value only from the named file, read with Node's `parseEnv`, so nothing in the file runs as shell code and a value left in the shell is not used.
   - `lib/config.ts` keeps the settings after the first successful read (research.md section 10, "reads the variables once").
   - I ran `supabase init` with `DO_NOT_TRACK=1`.

## 6. Parking-lot ideas

None.
