# Batch 08: planner answers (002-people), amendment B9

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.**
Asked: `delivery/batch-08-builder.md` section 6, and two coordinator decisions (log, 2026-12-04
08:5x) to word into the docs.
Files changed: `plan.md`, `research.md`, `contracts/routes.md`, `quickstart.md`, `tasks.md`,
`delivery/parking-lot.md`, `spec.md` (item c), and one line in `specs/001-foundation/research.md`. No app code.
**69 tasks now** (T069 added).

## (a) B8 part 2 is overruled: every app query gets a 10-second limit

B8 said "no change before 0.2.0" on two hangs, both on the laptop. There are now four, one on a
production build on the app's own connection path (`batch-08-builder.md` 4). The coordinator
decided the limit goes into 0.2.0. The docs now say so, before any code:

| Document | What it says now |
|---|---|
| `plan.md`, under "What 001 already does, and phase 2 must keep" | "One thing phase 2 adds to 001's database client": `query_timeout: 10` in `lib/data/db.ts`; the page shows its error screen and "Try again"; scripts have no such limit |
| `research.md` 10 | The decision, why, why 10 seconds, what happens inside `saveChange`, and what it does not do |
| `contracts/routes.md`, "Addresses" | A query that runs out of time is "something unexpected": it shows the error screens, not a page that never finishes |
| `tasks.md` | **T069**, after T062 and before T063; order line, `[Rule]` list and coverage table updated |

### T069, as written in `tasks.md`

1. **Failing test first**, in `lib/data/db.test.ts`: mock the `postgres` package, set
   `DATABASE_URL` and `SESSION_SECRET` for that test, use `sql` once, and expect the options
   passed to `postgres()` to hold `query_timeout: 10` beside `prepare: false`, `max: 5` and
   `connect_timeout: 5`. See it fail.
2. Add `query_timeout: 10` in `createClient()` in `lib/data/db.ts`. Change nothing else.
3. Re-run T062's check: `tests/write-coverage.test.ts` green, and quickstart section 3, "The
   log" (the count rises by exactly 5).
4. Done when `npm test`, `npm run lint`, `npm run build` and `npm run db:check` pass. Finish
   with `npm run db:seed`.

**`[Rule]` tag**: I tagged it `[Rule]`. By the list in `AGENTS.md` it is a border case (B8 said
"no, by the list"). But you want it on an Opus subagent, and the tag is the only thing
`/speckit-implement` reads to decide that. The reason given in the task: `db.ts` sits under
every one-transaction write.

### What the limit does, and does not do

- A timed-out query inside `saveChange` rejects, so the whole change rolls back (Principles IV
  and V hold).
- If the limit hits the `commit` itself, the person sees the error and can't know whether it
  saved. They look at the record before trying again. This is rare and was already true of a
  hang.
- It frees the app. It may not end the query inside the database when the network is dead. So
  B8's 3-minute rule for `npm run db:seed` stays.
- The cause is still not verified. It stays in the parking lot.

### Do the 001 docs need the same line?

- **`specs/001-foundation/research.md`, the first decision ("The app uses `DATABASE_URL`: the
  pooler in transaction mode…")**: yes. It is where the phase 3 planner will read how the app
  connects. I added one sentence there that points to 002 `research.md` 10 and T069.
- **001 `tasks.md` T014**: no. It is a ticked record of what phase 1 built, and it was true
  then. 002's T069 is the task that changes the file.
- 001 `quickstart.md` and `contracts/`: no. They name the pooler address only, not the client's
  settings.

## (b) Speed and the SC-001 timing move to the live URL

| Document | Change |
|---|---|
| `tasks.md` T063 | Rewritten: section 2 (the four commands) and section 3 on the local app. Section 4 is no longer part of it. Batch 07's section 3 run stands; after T069 only one page load, one save and the B8 refused-exit screen are repeated. B8's "good connection" line is gone |
| `tasks.md` T065 | Now also does section 4 on the live URL: seed 500, warm the app, `npm run measure -- --url <live URL>` (SC-008), and the timed search in a browser as Priya (SC-001). The 3-minute seed rule holds |
| `quickstart.md` section 4 | Retitled "Speed and the 10-second search (on the live URL, after the deploy)". Five steps; no local `npm start` run |
| `quickstart.md` section 5 | One box points to section 4 in place of the old measure line |
| `quickstart.md` section 3, "Priya" line 1 | The step stays; the 10-second timing is taken on the live URL |
| `tasks.md` coverage table | SC-001 → T029, T065. SC-008 → T057, T065 (unchanged tasks; "on the live URL" added) |

Does this still meet the spec? Yes. SC-008 says "with 500 employees" and names no machine; SC-002
already puts the phase's exit checks on the live URL. Local runs 2 and 3 in batch 07 passed, so
the code is not the open question; the link is.

One cost to know: T065 now seeds 500 people on the one database after the release, so the live
site shows 500 people for a few minutes, then 150 again. That was already true of every local
speed run.

## (c) Spec wording for the join date (B4 item 1, now applied)

On the coordinator's instruction, `spec.md` Edge Cases, "Join date" now reads: "any calendar
date, past or future, with a year from 1900 to 2100." It was "any calendar date, past or
future." This matches the limit already in `data-model.md` and the code (B4). No task or code
changes. It closes the item left open in `delivery/b4-planner.md`.

## Builder's questions

| # | Question | Answer | Doc changed? |
|---|---|---|---|
| 1 | With the database down, opening or reloading `/people` or a profile shows the app-wide "Something went wrong" with no menu. Is that right? | **Yes.** 001 `research.md` (the table of states): "The app can't reach its data \| The same error screen". 001 `contracts/routes.md`: "If something breaks while a page loads, the person sees 'Something went wrong' and a 'Try again' button." Every signed-in page starts with the read of the signed-in person, and with no database that read fails before the page's own error screen can show. The directory's and the profile's own texts show when the page's own read fails, as the builder saw on moves inside the app. Principle VIII is met: there is an error state with a way to retry | Yes: one bullet in `contracts/routes.md`, "Addresses". No code change |
| 2 | Does section 4 change the B8 decision? | Yes: see (a) | Yes |
| 3 | T063 needs a better connection, or T065 may stand in | Settled by (b) | Yes |

## Parking lot

Added the builder's two lines to `delivery/parking-lot.md`:

- After a database outage, "Try again" can fail for about 20 seconds.
- The hung query: four times now, cause not verified. The line notes that the app-side limit is
  now T069, and that finding the cause and a `lock_timeout` in `scripts/seed.ts` are still open.

My B8 line above them is left as written; its "first task of 003, or a hotfix" is overtaken by
T069.

## What batch 09 does

| Order | Task | Who |
|---|---|---|
| 1 | T069: failing test, then the one setting, then T062's check again | Opus subagent (`[Rule]`) |
| 2 | T063: the four commands; one page load, one save, the refused-exit screen; reseed | builder |
| 3 | T064, then T065 with section 4 on the live URL | coordinator, then builder |

## `/speckit-analyze` after B9

51 requirements, 69 tasks, coverage 100%. Constitution: no conflict; Principle I is kept (doc
lines before code), and VIII is better served (a hang becomes an error state). `[Rule]` check:
T069 is tagged and listed. 0 critical, 0 high, 1 medium, 2 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| C1 | Coverage | MEDIUM | SC-001, SC-008; T065 | Both are now proven only after the release, on the live URL | Accepted by the coordinator's decision. If T065 fails, 0.2.0 is not done and the fix is a hotfix, docs first |
| U1 | Underspecification | LOW | `research.md` 10; parking lot | The cause of the hang is not known; the limit treats the effect | Parking lot, for phase 3 |
| I1 | Inconsistency | LOW | m2 (batch 07 reviewer); T059 | The loading screens of the four form pages and the search submit were not seen at run time | They borrow the directory's or profile's skeleton, which did pass; already a parking-lot line. See them once in T063's short pass if the connection allows |

The B4 item on the spec's "any calendar date" wording is closed by (c).
