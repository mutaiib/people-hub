VERDICT: PASS

# Batch 05 review: 003-leave, T026 to T030 (approve and reject, race test)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/003-leave`. I reviewed the uncommitted changes
only. I read `lib/domain/leave-decisions.ts` and its test, `lib/data/leave-changes.ts` and its
test, the new `lib/data/approval-race.db.test.ts`, `package.json` and the `tasks.md` ticks. I
read them against `contracts/changes.md` §1 and §2 (with the three C1 paragraphs),
`quickstart.md` section 3 and the 001 migration. I read the builder report. I did not read the
rest of `specs/003-leave/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| Test-first: HEAD plus only the two changed test files, in a separate worktree (removed afterwards) | 90 failed, 96 passed. That is 40 for T026 and 50 for T028, as the report says. Each failure was "`decideApprove` / `decideReject` / `approveLeave` / `rejectLeave` is not a function" |
| `npm test` on the change | 37 files pass, 1 skipped (the race test). 1551 tests pass |
| `npm run lint` | exit 0 |
| Break 1, in a worktree: holiday year taken from `yearOf(now)` | The 3 C1 tests fail |
| Break 2, in a worktree: the requester read and `loadSnapshot` run with `Promise.all` | Both "answered before the next one starts" tests fail |

I did not run `npm run build` or `npm run test:race`. T030 needs the T002b migration first.

## The points asked for

**[Rule] on Opus, test-first.** The report says three fresh Opus subagents wrote all the code, and
I can't check which model ran from the files. Test-first is shown by my own run above, which
agrees with the report.

**Every `tx` query awaited in turn.** Every `tx` query in `leave-changes.ts` sits behind an
`await`: the lock, `loadRequest`, `loadRequester`, the four `loadSnapshot` reads and the two
updates. There is no `Promise.all` or `.then` on `tx`. The `tx([...])` inside the holiday read
builds a list for the query; it is not a query. `saveChange` awaits the log insert. The order:

- `approveLeave`: lock 7003, then the request, the requester, leave types, allocations,
  requests, holidays, then the update and the log row.
- `rejectLeave`: lock 7003, then the request, the requester, then the update and the log row.
- Request not found: the lock and the request read only.

The tests check this order. They also count queries still waiting, adding a timer tick to each
answer, and expect at most 1. Break 2 shows that this count catches queries sent together.

**The log row in the same transaction.** Both functions return `saved` with `decision.log` from
inside `saveChange`'s `work`. `saveChange` writes `activity_log` with the same `tx` before it
commits. A refusal throws `NotSaved`, which rolls back. The tests check that every query, the
log insert included, ran on the transaction's own handle. They also check that a save commits
exactly one update and one log insert, and that each refusal runs no update and no log insert and
ends "rolled_back".

**The balance check under the lock.** The lock comes first. Then the snapshot is read through
`tx`, `decideApprove` checks `used` + this request's working days against `allocatedDays`, and
the update follows. All of it happens in one transaction. The update is
`where id = … and status = <status read>`, and the number of rows changed is not checked, as C1
says. "Two approvals one after the other" is tested both as a pure rule and in the change function.

**Real grants in tests.** Every grant comes from `leaveRequestTarget()` or `employeeTarget()`
and `authorize()`. The wrong-target case wraps `can` once, as "Grants in tests" allows. The
grant tests cover: a grant for another action, a wrong target, a grant forged with a cast, and a
copy of a real grant. Each throws before any query, and `begin` is never called. The decider is
always `grant.user.id`, and `decided_by` is checked in the update values for both approve and
reject.

**C1, the request's own holiday years.** The code calls
`loadSnapshot(tx, request.employeeId, yearOf(request.startDate))`, never with `now`. The tests
cover these cases:
- a 2025 request decided in January 2026 reads 2025 and 2026, and not 2027;
- a 2025 request decided in 2027 reads the same;
- a 2027 request decided in December 2026 reads 2027 and 2028, and not 2026;
- the days are counted with the holidays that were read.

Break 1 shows that these tests catch the wrong year. "A request that is not there" reads
nothing after the request and passes `null`, `null` and an empty snapshot. That is C1 too.

**The pure rules.** `decideApprove` and `decideReject` follow §1 steps 1 to 6 in order. Every
required test case is there, plus some extra ones: order of checks, own type only, 0 working
days, the 500-character comment. The functions are pure: `now` and `deciderId` come from `ctx`.

**T030, written and not run.** It is correctly not ticked. The file follows quickstart section 3,
steps 1 to 7:
- It is inside `describe.skipIf(RUN_DB_TESTS !== "1")`, and `npm test` reports it skipped.
- It has no `delete`, and it never touches `activity_log`.
- Each setup query is awaited in turn.
- It mocks only the session, `next/navigation` and `cache`, and makes two real grants once,
  before the rounds.
- Its time limit is 30 minutes. A time-out stops the run with the round number.
- After each round it reads both rows back from the database.

Its inserts match the 001 schema: `leave_types` code, `is_paid`, `sort_order`; `leave_allocations`
id; `employees.role` and `demo_login_order`. The `test:race` script in `package.json` is the
task's text word for word.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| R1 | LOW (doc) | `contracts/changes.md` §1, required tests for `decideApprove` | The case "request 2.5 → available 2, needed 2.5" can't happen: a half day is a single date, so no request needs 2.5 days. The builder tested "0.5 over" with used 16.5 instead (builder Q1). This is the right intent | The spec owner corrects the contract's numbers. The code needs no change |
| R2 | LOW (doc) | `decideApprove`; race test | The contract doesn't say whether a request of a switched-off leave type can be approved (Q4). The code allows it, and the race test depends on that: its "ZZ race test" type is switched off. If a later amendment refuses such requests, the race test breaks | Settle it in the contract. Until then, leave it as built |
| R3 | NIT | `leave-changes.ts`, `leave-decisions.ts` | Both files declare the same `Requester` type | Optional: export it once from `leave-decisions.ts` |
| R4 | Not verified | T030 | The SQL on real Postgres through the pooler, run time, time-outs, the 100 real rounds and the seed's row counts | Run `npm run test:race` after T002b, then tick T030 |

## Note for the coordinator

- `specs/002-people/delivery/log.md` and `specs/003-leave/delivery/log.md` also have uncommitted
  changes. The builder says this batch did not make them. Keep them out of this batch's commit
  unless you mean to include them.
- `supabase/migrations/20261204044427_function_lockdown.sql` is already committed (in daddac9),
  but T002b is not ticked. So "needs the T002b migration" means it still has to be applied to the
  database. Writing the file is already done.
