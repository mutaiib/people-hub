# Doc amendment A5: planner report

Date: 2026-12-04. Approval: `delivery/log.md`, owner decision at 00:06 (one Supabase instance) and
coordinator decision at 00:10 (lazy database client).

**Done:** the docs now describe one database, and T022 now makes the database client start on
first use. Changed files: `plan.md`, `research.md`, `quickstart.md`, `contracts/seed.md`,
`tasks.md`. I ticked nothing and committed nothing.

**`spec.md` did not change.** No requirement, success measure or assumption names two projects.
The spec speaks only of "the live URL" and "an empty or used database" (`spec.md:100-107`,
`spec.md:228`, `spec.md:236`). So this is a design change, not a behaviour change.

**Analyze:** no critical finding. One finding is for the owner to know (Y1). Three are choices for
the coordinator (Y2, Y3, Y4).

**For the commit:** `data-model.md`, and parts of `research.md` and `contracts/seed.md`, still
carry my A4 changes. Commit `74f43f7` took only `tasks.md`. They should go in with this commit.

Paths are inside `specs/001-foundation/`. `git diff` shows every line; below is each change in
short, with its reason.

## 1. One database: what I decided

| Thing | Decision | Reason |
|---|---|---|
| Project name | Keep `peoplehub-dev` | It is the project's real name. The docs now say the laptop and the live site both use it |
| Seed prints its target first | Kept | Still the first line of defence |
| Seed refuses an unexpected project | Kept, in a new form: `DATABASE_ADMIN_URL` and `DATABASE_URL` must name the same project ref | "Expected" now means "the database the app on this laptop reads". It needs no new setting and no change to `.env.local`. It catches the real risk: pasting another project's address into one of the two lines. See Y2 for its limit |
| Old dev-versus-live refusal (T041) | Removed | There is no second address to compare with |
| `--live` and `--confirm` | Removed | They existed only to reach and guard the second project. A `--confirm` typed on every run becomes a habit; research already turned that down |
| "`--size` refused on live" | Removed | The speed test needs 500 people (SC-006) and there is only this database. The live site shows 500 until the next seed |
| Migrations-behind check | Kept | Nothing to do with two projects |
| `db:migrate:live`, `db:seed:live` | Removed | No target left for them |
| `.env.live.local`, `LIVE_DATABASE_ADMIN_URL` | Removed | Same |
| `LIVE_SESSION_SECRET` | Removed. Render gets the same `SESSION_SECRET` as `.env.local` | See below |
| T054's project creation | Removed. T054 is now: Render service, two settings, migrate, seed | The project already exists (T008) |

**`measure` and the session secret.** `measure` signs its own cookies, so on the live URL it needs
the secret Render uses. I chose one shared value over a second variable:

- The laptop already holds the admin address of the database the live site reads. That is far more
  power than the cookie secret, so keeping the two secrets apart protects nothing.
- It removes a variable, a file and a branch in `measure`.
- If the values ever differ, `measure` now says so: T047 stops with a clear message when a
  signed-in address answers with a redirect to `/sign-in`.

If the owner would still like Render to have its own secret, that is Y4.

## 2. One database: the changes

### `plan.md`

- `plan.md:31-32`: "Two projects: `peoplehub-dev` and `peoplehub-live`" → "One project,
  `peoplehub-dev`: the laptop and the live site both use it".
- `plan.md:224-225` (Open Points 1): "against the dev database" → "against the database".

### `research.md`

- Section 0 (`research.md:19`): one new line. "There is one database. The laptop and the live
  site both use it (section 7, Environments)."
- Section 7, the safety list (`research.md:220-228`), rewritten:

```diff
-- **Safe on the live database**:
-  - It never runs against live by accident: the live run is a separate command …
-  - It always prints the target (host and project ref, never the password) before it writes.
-  - Dev needs no `--confirm` … dev refuses to run if `DATABASE_ADMIN_URL` and `LIVE_DATABASE_ADMIN_URL` point at the same database. …
-  - Live needs `--confirm <live project ref>`, matched exactly.
-  - It stops if the database is not on the latest migration …
-  - `--size 500` (for the speed test) is refused on live.
+- **Safe on the one database**:
+  - It always prints the target (host and project ref, never the password) before it writes.
+  - It refuses to run against an unexpected project. The expected project is the one the app
+    reads: `DATABASE_ADMIN_URL` and `DATABASE_URL` must name the same project. Supabase's pooler
+    host is shared between projects, so "same project" means the same project ref in the user
+    name (`postgres.<project ref>`).
+  - It needs no `--confirm`: the flag would be typed on every run and become a habit.
+  - It stops if the database is not on the latest migration …
```

- Section 7, Environments (`research.md:230-234`): one project. It also states what follows: a
  seed or migration from the laptop changes what the live site shows at once, and that this is
  accepted because all data is sample data and one command restores it.
- Section 9 (`research.md:264-271`): "Load the dev database" → "Load the database", with a note
  that the live site shows 500 people until the next seed. The secret sentence now says the secret
  is `SESSION_SECRET` and Render has the same value.
- Section 10 table: the two `LIVE_*` rows are gone. `SESSION_SECRET` says "The same value in both
  places". `DATABASE_ADMIN_URL` says "Migrations, seed and `db:check`".

### `contracts/seed.md`

- Commands table: three commands, not five. `db:seed` now reads `DATABASE_URL` too. A new line
  under the table says every command changes what the live site shows.
- Options: `--confirm` and `--live` rows removed. "Refused on live" removed from `--size`.
- Step 2: "Stops if the target is not the expected project: `DATABASE_ADMIN_URL` and
  `DATABASE_URL` must name the same project."
- The section 'What "the same database" means' is now 'What "the same project" means'. It says
  the seed compares the project ref in the two user names, and also stops if either address is
  missing or has no project ref.
- Exit code 2: "Refused: the target is not the expected project, or migrations are behind".

### `quickstart.md`

- What you need: one project.
- Set up: "dev project" → "the project"; step 4 names the new refusal; one new line says the live
  site reads the same database.
- Section 6: "In the dev database" → "In the database".
- Section 9, steps 1 and 2: set Render's three settings to the same values as `.env.local`; run
  `npm run db:migrate`, then `npm run db:seed`.

### `tasks.md`

| Task | Change |
|---|---|
| Rules for every task (`tasks.md:36-38`) | New bullet: there is one database; where a ticked task says "dev database" or names a `live` script, `.env.live.local` or a `LIVE_*` variable, T041 replaces that part |
| Checkpoint (`tasks.md:95`), T037, strategy line (`tasks.md:245`), owner steps (`tasks.md:302`) | "dev database" or "live database" → "the database" |
| T041 | Options are `--size`, `--today`, `--dry-run`. Refuse with exit code 2 unless both addresses have a project ref and the two are equal. The `--live` and `--confirm` text is gone. It also carries the rework (below) |
| T043 | The refusal test is now: run once with `DATABASE_URL` set in the shell to an address with another project ref, with `--dry-run`; expect exit code 2 and no connection |
| T047 | The secret is `SESSION_SECRET`. The `LIVE_SESSION_SECRET` and `.env.live.local` text is gone. New: stop with a clear message if a signed-in address redirects to `/sign-in` |
| T054 (owner) | No project to create, no `.env.live.local`. Create the Render service, set `DATABASE_URL` and `SESSION_SECRET` to the `.env.local` values, run `npm run db:migrate` and `npm run db:seed` |

**Rework of built code.** T003, T004 and T007 are ticked and their text is untouched. Their
leftovers go into **T041**, which is still open, is an agent task, and already rewrites the seed:

- `package.json`: delete `db:migrate:live` and `db:seed:live`; `db:migrate` runs
  `bash scripts/db-migrate.sh`.
- `scripts/db-migrate.sh`: no argument; always reads `DATABASE_ADMIN_URL` from `.env.local`;
  prints `Target: <host>`.
- `.env.example`: delete the two `LIVE_*` lines and their comment; "for the dev project" → "for
  the project".
- Done-check added to T041: `grep -rn -i "live" package.json scripts/db-migrate.sh .env.example`
  prints nothing, and the migrate script, on a scratchpad copy with no `.env.local`, says
  `DATABASE_ADMIN_URL` is empty and exits 1.

I did not use T054 for this: it is an owner step, and agents may not do owner steps.

Not changed: `render.yaml` (it never named a second project), `.gitignore`, `data-model.md`,
`contracts/routes.md`, `contracts/status.md`, `contracts/permissions.md`.

## 3. Lazy database client (reviewer finding F1, batch 06)

The reviewer is right. T004 says the settings are read "lazily through a `getConfig()` function"
(`tasks.md:49`), and `lib/data/db.ts:19` calls `createClient()`, and so `getConfig()`, as soon as
the file is imported.

T014 is ticked, so the fix is in **T022** (`tasks.md:86`), the next task and a `[Rule]` task. Added
at the end of its text:

> First, make the client in `lib/data/db.ts` start on first use, test first: write
> `lib/data/db.test.ts` (with `DATABASE_URL` unset and the module freshly loaded,
> `import('@/lib/data/db')` does not throw, and using `sql` as a query tag throws the
> `getConfig()` error that names `DATABASE_URL`), watch it fail, then change `db.ts` so nothing
> calls `getConfig()` or `postgres()` when the file is imported. Keep the export name `sql` and
> its type (for example a `Proxy` that creates the client the first time `sql` is called or one of
> its properties is read, then passes everything through), and keep the options and the
> `globalThis` reuse from T014.

Why a unit test and not "the build passes without secrets": `next build` loads `.env.local` by
itself, so a build on the laptop cannot show the difference. The test can.

This names one new file, `lib/data/db.test.ts`. The plan puts tests beside the code they test
(`plan.md:170`, written for `lib/domain/`; no doc says the same for `lib/data/`), and the lint rule allows `lib/data/**` to import the client.

## 4. `/speckit-analyze` result

Run on the changed files. It reads only. I skipped its optional commit hooks.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| Y1 | Consequence of the decision | MEDIUM, for the owner | `research.md:230-234`, constitution "Ship Whole Phases" | From phase 2 on, a migration run during development changes the live database before the new code ships. The live site could break between the migration and the release | Nothing to fix in phase 1: its two migrations are already applied. The phase 2 plan must say how migrations are timed (for example: only changes the current live code can live with, or apply at release time) |
| Y2 | Underspecification | MEDIUM, a choice | `contracts/seed.md:38-44`, `tasks.md:141` | The new refusal compares two addresses from the same file. It catches one wrong address. It does not catch a `.env.local` where both point at another project. The printed target is then the only guard | Stronger option, not applied: write the expected project ref in a file in git (for example `SUPABASE_PROJECT_REF=…` in `.env.example`) and compare with that. It adds a setting and one line to `.env.local`, and puts the project ref in git. Owner's call |
| Y3 | Inconsistency (order) | MEDIUM | `tasks.md:141`, `package.json:12-14`, `scripts/db-migrate.sh`, `.env.example` | Until T041 runs (batch 23), the built files still have the `live` scripts and `LIVE_*` lines. They are harmless: with no `.env.live.local` they stop with "is empty". The new bullet in "Rules for every task" tells agents which text wins | Leave as is, or move T041's cleanup sentence into its own small batch now. I can split it into a new task if the coordinator wants it sooner; that would make 56 tasks |
| Y4 | Consequence of the decision | LOW | `research.md:270-271`, `tasks.md:174` | Laptop and Render share one `SESSION_SECRET`. Anyone with `.env.local` could sign cookies for the live site. They would also hold the database admin address, which is worse | No change. If the owner wants separate secrets, `measure` needs the Render value again, as an optional line in `.env.local` |
| Y5 | Underspecification | LOW | `tasks.md:141` (T041), `scripts/db-migrate.sh` | `db:migrate` prints the host only. The pooler host is shared by many projects, so the host does not show which project is the target. This was true before A5 | Optional: have the script print the project ref too. Not applied; not asked |
| Y6 | Consequence of the decision | LOW | `tasks.md:126` (T037), `tasks.md:167` (T047), `quickstart.md:106`, `quickstart.md:119` | Two checks change shared data for a while: Sara set to exited, and the 500-person seed. Both end with `npm run db:seed`. Before the deploy nobody sees it. After the deploy, visitors do | No change. Run them when nobody is being shown the site |
| Y7 | Inconsistency | LOW | `tasks.md:72` (T014), `lib/data/db.ts:19` | T014's tick now stands for code that T022 will change | Expected. Closed when T022 is done |

No finding on duplication, ambiguity or placeholders. No leftover `peoplehub-live`, `--live`,
`--confirm` (other than "turned down"), `.env.live.local` or `LIVE_*` outside the three ticked
tasks, which the new rules bullet covers.

| Check | Result |
|---|---|
| Requirements (FR and SC) | 30, all with at least one task (100%). The coverage table is unchanged |
| Tasks | 55, each ID used once. 21 ticked, none ticked or unticked by me |
| FR-019 (one command), SC-005 | Still T017, T041, T043. The command is simpler |
| FR-022, SC-007 (live URL) | Still T054, T055 |
| SC-006 (500 employees) | Still T047 and T055. `--size 500` is now allowed on the one database |
| `[Rule]` tags | T022 is `[Rule]`, so the client change runs on Opus. T041, T043, T047 and T054 are untagged, as before; nothing in the changes moves them onto the list |
| Constitution | "Never change the live schema by hand" still holds: every change is a migration. Principle II: unchanged. Principle IX: see Y1 |
| New dependency, route, table, column, screen text | None. One new file: `lib/data/db.test.ts` |
| Critical / High / Medium / Low | 0 / 0 / 3 / 4 |

## 5. Next steps

1. Coordinator: note Y1 for the owner; decide Y2 and Y3.
2. Batch 07: T022 starts with the client test and fix (Opus), then the two reads.
3. `batch-plan.md` (the coordinator's file) still says "(dev DB)" and "live DB" in places.
