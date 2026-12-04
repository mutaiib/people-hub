# Batch 09: planner answers (002-people), amendment B10

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.**
Asked: `delivery/batch-09-builder.md` section 3 and question 1, and the coordinator's decision
(log, 2026-12-04 09:4x).
Files changed: `plan.md`, `research.md`, `tasks.md`, `delivery/parking-lot.md`, and the pointer
line in `specs/001-foundation/research.md`. No app code. **70 tasks now** (T070 added).

## The answer to question 1

**`max_pipeline: 1` goes into `lib/data/db.ts` before 0.2.0. `query_timeout: 10` stays.**
The live app uses the same pooler, so without it a live page could still fail after 10 seconds.

## The cause, and the evidence (now in `research.md` 10)

By default the `postgres` package sends up to 100 queries on one connection before their answers
come back. Supabase's pooler on port 6543, in transaction mode, hangs on that.

| Evidence | Source |
|---|---|
| The package's README says so, and names the fix: "Use `max_pipeline: 1` there until you are on 2.10 or later" | `node_modules/postgres/README.md`, on Supavisor |
| All five hangs looked the same: reads active and waiting on the client, no blocker, on pages that make several reads at once | builder reports, batches 07, 08, 09 |
| The coordinator's read-only experiment: four reads at once on one connection. Default setting: hung at once, more than 5 minutes. `max_pipeline: 1`: 25 of 25 rounds clean, 55.7 s | 002 log, 2026-12-04 09:4x |

Not checked: the pooler's version. My B8 guess (a silent laptop network) was wrong; the slow
link only made the hang more likely to be noticed.

## What the docs say now

| Document | Change |
|---|---|
| `plan.md`, "One thing phase 2 adds to 001's database client" | A second bullet: one query at a time on each connection, why, and that the 10-second limit stays as the backstop |
| `research.md` 10 | New decision "One query at a time on each connection": cause, the three pieces of evidence, the cost, why the time limit stays, when the setting can go. The B9 decision's "cause is not verified" is corrected and now counts five hangs |
| `specs/001-foundation/research.md`, first decision | The pointer line now names both settings |
| `tasks.md` | **T070** after T069; order line, `[Rule]` list and coverage table updated |
| `delivery/parking-lot.md` | The hung-query line: cause found, fixed by T070 with T069 as backstop. Still open: `lock_timeout` in `scripts/seed.ts`; drop the setting once the pooler is on 2.10 or later |

Two things worth knowing, both written into `research.md` 10:

- **Why keep the time limit.** In the coordinator's experiment the limit did not fire on the hung
  connection. In the app (batch 09) it did, twice. So it can't be trusted alone. `max_pipeline: 1`
  is the fix; the limit covers any other way a query can go silent.
- **Cost.** Queries on one connection now wait for each other. A page's parallel reads spread
  over the 5 connections, and otherwise queue. That should be a few milliseconds here. T065
  measures SC-008 on the live URL with the setting in place, so the cost is checked before the
  phase is called done.

The seed and `db:check` use the pooler in session mode, not this mode. They are not changed.
The 3-minute seed rule stays for now.

## T070, as written in `tasks.md` (`[Rule]`, Opus subagent)

1. **Failing test first**, in `lib/data/db.test.ts`, beside T069's: the options passed to
   `postgres()` hold `max_pipeline: 1`, and still `query_timeout: 10`, `prepare: false`,
   `max: 5` and `connect_timeout: 5`. It must fail on `max_pipeline` only.
2. Add `max_pipeline: 1` in `createClient()` in `lib/data/db.ts`, with a one-line comment that
   names the pooler. Change nothing else.
3. `tests/write-coverage.test.ts` green (the T062 test).
4. With `npm run dev`, as Priya: Meera's profile, Meera's exit page (the page that hung in batch
   09), and one save (edit a job title). No "Something went wrong", no `QUERY_TIMEOUT` in the
   server log.
5. Done when `npm test`, `npm run lint`, `npm run build` and `npm run db:check` pass. Finish with
   `npm run db:seed`.

T063 is already ticked and is not run again; step 4 is the browser check for this change. Then
T064 and T065.

## `/speckit-analyze` after B10

51 requirements, 70 tasks, coverage 100%. Constitution: no conflict; Principle I is kept (doc
lines before code). `[Rule]` check: T070 is tagged and listed. 0 critical, 0 high, 1 medium,
1 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| C1 | Coverage | MEDIUM (carried) | SC-001, SC-008; T065 | Both are proven only after the release, on the live URL, and now with `max_pipeline: 1` in place | Accepted by the coordinator (B9). If T065 fails, 0.2.0 is not done |
| U1 | Underspecification | LOW | `research.md` 10 | The pooler's version is not known, so we can't say when the setting may be dropped | Parking lot |

B9's U1 (cause not known) is closed.
