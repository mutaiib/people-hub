# Batch 07: planner answers (002-people), amendment B8

**Who**: planner (Fable) | **When**: 2026-12-04 08:05 | **Not committed.**
Asked: `delivery/batch-07-builder.md` section 8 (questions 1 to 3) and section 6 (the query that hung).
Files changed: `contracts/routes.md`, `contracts/changes.md`, `research.md`, `quickstart.md`,
`tasks.md`. No app code, no new task, no new package. Still 68 tasks.

## Part 1. Questions 1 to 3

| # | Question | Answer | Doc changed? |
|---|---|---|---|
| 1 | After a refused exit the back link shows twice. Which holds? | **`routes.md` holds: one link.** "Confirm exit" puts "A link back" at the top of the page, and says the refused action shows "the same as the page shows". The page shows the link once. My B7 line in T051 told `exit-confirm.tsx` to show a link of its own; that was my slip | Yes: `contracts/routes.md` "Confirm exit" (one bullet reworded, one added); T051 |
| 2 | Does "no function … takes an id from its caller" cover private helpers? | **No. It means exported functions.** `contracts/changes.md` §5 already says the scan fails "if any **exported** function has a parameter named `employeeId` or `managerId`", and `research.md` 2a gives the reason: a page or action must not be able to pass a different id from the one the guard checked. A helper that is not exported can't be called by a page. And `editEmployee` must load the new manager's row by an id, so some helper has to take one. The contract now says so, and T060 reads the callers | Yes: `contracts/changes.md` §5 "Coverage test"; T060. No code change: T060 already found both helpers get their id only from `grantedEmployeeId` |
| 3 | May a file under `components/` import a plain value from `lib/domain/`? | **Yes.** Only `lib/data` and `lib/auth` are barred (`research.md` 7; `tests/no-public-env.test.ts`). `lib/domain/` has "no database, clock or network" (`contracts/changes.md` §3), and no file there imports `server-only` (checked), so it is safe in browser code. B5 said "types" only because a type was all that was asked then. It also fits B5's rule that the `none` value is written once | Yes: `research.md` 7; T061 |

### Code for batch 08 from part 1 (none is `[Rule]`; Sonnet)

| Task | File | Change |
|---|---|---|
| T051 | `components/people/exit-confirm.tsx` | In the refused branch, remove the link. Show the message only |
| T061 | `components/people/text.ts` | `formatDate` uses `isCalendarDate` from `lib/domain/dates.ts` in place of its own copy of the check. The three T061 tests stay green |
| T061 | `components/people/employee-form.tsx` | Use `NO_MANAGER` from `lib/domain/employee-input.ts` in place of a second `"none"` |

The two T061 lines are small and remove a second copy of a rule. If time is short they can wait;
nothing a user sees depends on them.

## Part 2. The query that hung twice (section 6)

### Decision: no change to `lib/data/db.ts` before release 0.2.0

Reasons, in order of weight:

1. **The cause is not verified, and it has failed twice.** `AGENTS.md`: "If something fails twice,
   stop and explain the cause before changing more." A setting added now would be a guess.
2. **Release 0.2.0 does not add the risk.** The second hung query was phase 1 code (the read of
   the signed-in person). `lib/data/db.ts` is as 001 T014 wrote it, and that code is live now.
   002 adds no migration, no database function and no new kind of connection.
3. **Both hangs were on the laptop, and the evidence points at its network.** In run 4 pages 002
   never touched were 3 to 6 times slower, and an unrelated website was slow too (builder,
   section 5). The live site talks to the database from a data centre, not from this laptop.
4. **No document asks for a query time limit.** 001 T014 names four settings (`prepare: false`,
   `max: 5`, `connect_timeout: 5`, the security options) and the code has exactly those. Adding
   a fifth is new behaviour, so it needs a doc line first (Principle I). SC-008 is the only
   measure that touches this, and T065 measures it on the live site before the phase counts as
   done.

**My reading of the cause (not from our docs, not verified).** With `prepare: false` the client
sends a query in two steps and waits for an answer in between. If the network goes silent at
that moment, the database shows the query as "active, waiting on the client", which is what was
seen. The installed package's own README (`node_modules/postgres/README.md`, on
`query_timeout`) describes this: "a server or network that goes silent leaves a query waiting
for as long as TCP takes to notice, which is many minutes".

### The one live risk that is real, and its fix (docs only, applied)

A hung query holds a read lock on `employees`. `npm run db:seed` starts with `truncate`
(`scripts/seed.ts`), which must wait for that lock. While it waits, every new query on the same
tables waits behind it. That is how Postgres queues locks; it is not in our docs. So a seed
started behind a hung query would stop the **live site** until one of them ends. T064 and T065
both run the seed.

The fix is a rule for the person running the seed, not code:

| Document | Line added |
|---|---|
| `quickstart.md` section 1, step 2 | The seed takes under 2 minutes. If it runs longer than 3, stop it with Ctrl+C: it is waiting behind an open query, and the live site waits too |
| `tasks.md` T064, T065 | The same 3-minute rule for their `npm run db:seed` |
| `tasks.md` T063 | Run section 4 and the SC-001 timing on a good connection (`/api/status` near 100 ms first). If a page does not finish in 30 seconds, stop and report; change no code |
| `tasks.md` T065 | If any live page does not finish in 30 seconds, stop and report: the time limit below then becomes the next task |

One thing to check: the 3 minutes come from 001 T043 ("the run takes under 2 minutes", at 150
people). If the builder's size-500 seeds took longer than that, tell me the time and I will
change the number.

### What still has to happen before the release

- **T063 stays open.** Section 4 failed on a slow connection and SC-001 has no valid timing.
  Both need one more run. This is a re-run, not a code change.
- **T065 is the gate.** If the live site shows a hang or misses 2 seconds, 0.2.0 is not done,
  and the change below is made as a hotfix, docs first.

### Parking lot (for the coordinator to write; the builder's line is already there)

Suggested wording, to replace the builder's line:

> 2026-12-04 | planner (B8) | A page query stayed open for minutes, twice, on the laptop on a
> slow network; cause not verified (batch-07-builder.md 6, batch-07-planner.md part 2) | First
> task of 003, or a hotfix if T065 shows it on live: `query_timeout` in `lib/data/db.ts`, docs
> first. Also think about `lock_timeout` in `scripts/seed.ts`, so a seed can never queue behind
> a hung query.

### If you overrule and want it in 0.2.0: the smallest change, ready to use (not applied)

The installed `postgres` 4.2.0 already has the setting; no new package.

1. **Doc line** in `plan.md`, "What 001 already does, and phase 2 must keep", and the same
   words in `research.md` 10: *"The app's database client gives up on any query after 10
   seconds (`query_timeout: 10`). The page then shows its error screen and "Try again", and the
   connection is replaced. No app query should take more than a fraction of a second, and
   SC-008 allows a page 2 seconds."*
2. **Task T069**, after T062 and before T063:
   *"Add a failing test to `lib/data/db.test.ts`: mock the `postgres` package, set
   `DATABASE_URL`, use `sql` once, and expect the options passed to `postgres()` to hold
   `query_timeout: 10` beside `prepare: false`, `max: 5` and `connect_timeout: 5`. See it fail.
   Then add `query_timeout: 10` in `createClient()` in `lib/data/db.ts`; change nothing else.
   Done when `npm test`, `npm run lint` and `npm run build` pass, and one page load and one
   save still work as Priya."*
3. **`[Rule]`? No, by the list in `AGENTS.md`**: `db.ts` is not the guard, the session, a domain
   rule or a one-transaction write, and 001 T014 was not `[Rule]`. But it sits under every
   write, so I would still give it to Opus and have T062's check re-run after it. A query that
   times out inside `saveChange` rejects, so the transaction rolls back as a whole (Principles
   IV and V hold).
4. Known limit: it frees the app after 10 to 15 seconds. It does not by itself clear the query
   on the database side when the network is dead; that is why the seed rule above stays.

## `/speckit-analyze` after B8

51 requirements, 68 tasks, coverage 100% (no requirement or task added). Constitution: no
conflict. `[Rule]` check: B8 changes no rule code; T060's new wording is a reading check inside a
`[Rule]` task. 0 critical, 0 high, 1 medium, 1 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| C1 | Coverage | MEDIUM | SC-008, SC-001; T063 | The local speed run failed and SC-001 was not timed | Re-run T063 on a good connection before T064 |
| I1 | Inconsistency | LOW | T051, T061 | Ticked tasks carry B8 text not built yet | Expected, as with B1 to B7; batch 08 catch-up |

Still open for the coordinator from B4: the spec's "any calendar date" wording against the 1900
to 2100 limit (`delivery/b4-planner.md`).
