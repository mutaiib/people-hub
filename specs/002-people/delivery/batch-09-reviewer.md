VERDICT: PASS

# Batch 09: reviewer report (002-people)

Scope: T069, reviewer finding n2 (batch 08) and T063. I checked uncommitted changes only:
`lib/data/db.ts`, `lib/data/db.test.ts` and `components/people/exit-confirm.test.ts`. As told, I
ignored the B10 work under `specs/002-people` and the tasks.md ticks for T069 and T063. I did not
open `.delivery/` or any `.env*.local` file. In `specs/002-people/delivery/` I read only the builder
report. I changed no code or spec.

Reviewer: Opus 5.5. No findings.

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 28 files, 963 tests |
| `npm run lint` | pass |
| Test-first, T069 | I copied the repo to the scratchpad, put back the HEAD `lib/data/db.ts`, and ran `lib/data/db.test.ts`. 1 test failed and 2 passed. The failure was the right one: the options object lacked only `"query_timeout": 10`. It did not fail from a typo, an import or a mock. |
| `[Rule]` on Opus | The builder report (section 1) says T069 ran in a fresh Opus subagent. Its failing count (1 failed, 962 passed) matches what I got. |

## 2. T069 (`tasks.md:221`; `research.md` 10, B9)

- **`lib/data/db.ts:17-18`** adds `query_timeout: 10` and a one-line comment. Nothing else in the
  file changed, and no app file other than the test changed. That matches "change nothing else in
  the file, and no other file".
- **The option really works in the installed package.** I checked `postgres` 4.2.0 in
  `node_modules` myself:
  - It accepts `query_timeout` as an option (`src/index.js:513`), and the default is 0
    (`:525`).
  - The timer is in seconds (`src/pool.js:124,506`: `options.query_timeout * 1000`).
  - A late query is cancelled and rejects with `QUERY_TIMEOUT` (`src/query.js:299`).
  - So the test checks a setting that does something. The builder's server log (`QUERY_TIMEOUT`
    twice, then the error screen after about 10 s) agrees.
- **The test** (`lib/data/db.test.ts:6-9, 43-61`):
  - It mocks `postgres` for the whole file. The two older tests fail in `getConfig()` before
    `postgres()` is called, so the mock does not weaken them.
  - The settings are put back in `finally` (`vi.unstubAllEnvs`). The cached client on
    `globalThis` is restored in `afterEach`.
  - No test can reach a database.
- **Effect on the one-transaction writes (Principles IV and V).**
  - Every write goes through `sql.begin` in `lib/data/write.ts`. A query that times out rejects
    inside that call, so the change and its log row roll back together. A timeout cannot split them.
  - A request that waits more than 10 s for the people lock (`pg_advisory_xact_lock`) now shows the
    error screen instead of waiting. That is what B9 intends.
- **Seed and db-check are not affected.** `scripts/seed.ts` and `scripts/db-check.ts` make their
  own `postgres` client, not the one in `lib/data/db.ts`, so the 10-second limit does not apply to
  the seed.
- **T062 re-check.**
  - The first run stopped on the hung query.
  - The second run, from a clean seed, passed: the count went 0 → 5, and the rows match T062's
    description.
  - `tests/write-coverage.test.ts` is green.
  - The run finished with `npm run db:seed`.
  - I did not re-run the count against the database.

## 3. n2 (batch 08)

`components/people/exit-confirm.test.ts:30` now also asserts that "will no longer be able to sign
in" is not shown after a refusal. That is the fix I asked for. The code was already right, so the
test passes. n2 is closed.

## 4. T063 (`tasks.md:222`, B9 wording)

- Section 2: the builder reports that `npm test`, lint, build and `db:check` all pass. I re-ran
  test and lint, and they pass.
- Section 3: B9 asks to repeat only one page load, one save, and the B8 refused-exit screen. The
  builder did all three, as Priya:
  - People loaded with 147 rows.
  - Exiting Sara gave "Sara has exited."
  - Meera's exit page showed the 12-reports refusal, one back link and no button.
  - A stale tab after Sara's exit showed only "Sara has already exited.": one back link, no
    confirmation text and no button.

  These results match `contracts/routes.md`, "Confirm exit" (lines 199-207).
- No page took 30 s. The run finished with `npm run db:seed`. Section 4 is T065's, as B9 says.
- The task is met as worded.

## 5. For the planner and owner (not findings against this batch)

- **The new lead is in the installed package.** The `max_pipeline: 1` advice is really there, at
  `node_modules/postgres/README.md:1576`. It says Supavisor before 2.10 hangs on pipelined queries
  in transaction mode. The app sets no `max_pipeline` (the default is 100, `src/index.js:528`).
- **The pooler's version and the fix are both unverified.** Nobody has checked the pooler's
  version or tried the setting. B10 covers this.
- **The time limit frees the page, not the database.** The cancel did not clear the database
  sessions: they stayed about 4.5 minutes. So the 3-minute seed rule in T064 and T065 is still
  needed.
