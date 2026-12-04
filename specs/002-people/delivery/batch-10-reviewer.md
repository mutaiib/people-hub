VERDICT: PASS

# Batch 10: reviewer report (002-people)

Scope: T070. I checked uncommitted changes only: `lib/data/db.ts` and `lib/data/db.test.ts`. I did
not open `.delivery/` or any `.env*.local` file. In `specs/002-people/delivery/` I read only the
builder report. I changed no code or spec.

Reviewer: Opus 5.5. No findings.

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 964 tests |
| `npm run lint` | pass |
| Test-first, T070 | I copied the repo to the scratchpad and put back the HEAD `lib/data/db.ts`, which already holds T069's `query_timeout: 10`. Then I ran `lib/data/db.test.ts`. 1 test failed and 3 passed. The failure was on `"max_pipeline": 1` only, which is what T070 asks for, and the right reason. |
| `[Rule]` on Opus | The builder report (section 1) says T070 ran in a fresh Opus subagent. Its failing count (1 failed, 963 passed) matches what I got. |

## 2. T070 against `tasks.md:222` and `research.md` 10 (lines 316-324)

- **`lib/data/db.ts:19-20`** adds `max_pipeline: 1` with a one-line comment that names the pooler
  (Supabase's transaction pooler, port 6543). Nothing else in the file changed, and no other app
  file changed. That matches "change nothing else in the file, and no other file".
- **The installed package really uses the option.** `postgres` 4.2.0 accepts `max_pipeline`
  (`node_modules/postgres/src/index.js:512`), and the default is 100 (`:528`). The pool checks it
  before it puts an ordinary query on a connection (`src/pool.js:287, 334, 647, 650`).
- **`lib/data/db.test.ts:63-82`** follows T069's test:
  - `postgres` is mocked, so no database is reached.
  - It uses `sql` once.
  - It asserts `max_pipeline: 1` together with `query_timeout: 10`, `prepare: false`, `max: 5`
    and `connect_timeout: 5`.
  - The settings are put back in `finally`, and the cached client in `afterEach`.

  This is exactly what the task text asks for.
- **The rest of the task, which I read but did not repeat:**
  - `tests/write-coverage.test.ts` is green; it is in my `npm test` run.
  - The browser checks as Priya passed: Meera's profile, Meera's exit page, and one job-title save.
    There was no "Something went wrong" and no `QUERY_TIMEOUT`.
  - Build and `db:check` pass.
  - The run finished with `npm run db:seed` (12.5 s, inside the 3-minute rule).

## 3. The builder's claim: every `tx` query in `lib/data` is awaited one at a time

**Confirmed.** Here is what I read:

- **One transaction.** `sql.begin` appears only in `lib/data/write.ts:55`. `saveChange` is the
  app's one transaction, and only `lib/data/people-changes.ts` calls it.
- **No parallel calls.** There is no `Promise.all`, `Promise.allSettled` or `.then(` anywhere in
  `lib/data/` outside tests.
- **Every query call is awaited, in order:**
  - `write.ts:57` calls `await work(tx)`, then `:62` awaits the log insert.
  - `lockPeople` (`people-changes.ts:35`).
  - `loadSnapshot` runs three queries, one after another (`:43, :53, :60`).
  - `loadEmployeeRow` (`:79`).
  - `loadPeopleReportingTo` (`:107`).
  - The inserts at `:147` and `:183`.
  - The updates at `:219, :262, :313`.
  - Each `saveChange` callback awaits these helpers in turn: `:137-138`, `:205-207`, `:251-254`
    and `:294-295`. On line 254, `loadPeopleReportingTo` is awaited inside the expression before
    `countDirectReports` runs.
- **Calls that are not queries.** `tx(rows, …)`, `tx(set, …)` (`:184, :221, :264, :315`) and
  `tx.json(…)` (`write.ts:69-70`) build parts of a query. They are not queries, so they send
  nothing on their own.
- **The limit the builder names is real.** Inside a transaction the package sends a query
  straight on the transaction's connection, without checking `max_pipeline` (`src/pool.js:179-182`).
  So today the app sends nothing in parallel only because the code awaits each `tx` query in turn.
  No test or lint rule enforces that.

## 4. For the planner (not a finding against this batch)

- **Builder question 1:** I support writing down the limit in section 3, in `research.md` 10, or
  at least in the parking lot: "inside `saveChange`, await each `tx` query; never run them in
  parallel". Phase 3's approval write will add `tx` queries, and nothing today would catch a
  `Promise.all`.
- **Not verified:** Meera's profile is slower than Sara's (3.4 to 5.8 s against 1.3 to 1.9 s, on
  the dev server). The cause is not known. T065 measures SC-008 on the live URL.
