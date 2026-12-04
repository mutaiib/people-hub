VERDICT: IN SCOPE

# Audit: 003-leave batch 05 (T026 to T030)

2026-12-04. Branch `feature/003-leave`, HEAD `ab70038`, uncommitted changes only. `.delivery/` and
`.env*.local` were not opened. In the delivery folder I read only the builder report.

## What I ran

- `npm test`, with `RUN_DB_TESTS` and the database variables unset: 1551 passed, 1 skipped
  (the race test). Matches the report.
- `npm run lint`: no findings.
- Not run: `npm run build`, `npm run test:race`, anything against a database.

## Scope

| File | Task |
|---|---|
| `lib/domain/leave-decisions.test.ts`, `leave-decisions.ts` | T026, T027 |
| `lib/data/leave-changes.test.ts`, `leave-changes.ts` | T028, T029 |
| `lib/data/approval-race.db.test.ts` (new), `package.json` (`test:race` only) | T030 |
| `specs/003-leave/tasks.md` | ticks on T026 to T029 only |

- No screen, action, migration or package added. Nothing outside the tests calls `approveLeave` or
  `rejectLeave` yet.
- `specs/002-people/delivery/log.md` has two new lines about the 002 hotfix. They are not this
  batch's work (the builder says so too). Keep them out of the batch 05 commit.

## The points asked about

| Check | Result |
|---|---|
| Every `tx` query awaited in turn | Yes. Approve: lock 7003, request, requester, four snapshot reads, update, log. Reject: lock, request, requester, update, log. No `Promise.all` or un-awaited query. Tests count waiting queries and require at most 1 (approve saved and over balance, reject saved) |
| Balance check and approval in one transaction, under the lock | Yes. All inside one `saveChange`, lock first, all reads and the update on `tx` |
| Log row in the same transaction | Yes. `saveChange` inserts it with the same handle. Tests check the handle, one row on save, none and a rollback on refusal |
| Request id and decider | Id only from `grantedLeaveRequestId`; `deciderId` is `grant.user.id` |
| Real grants in tests | Yes. `leaveRequestTarget()` or `employeeTarget()`, then `authorize()`. `can` is overridden once for the wrong-target case, as the contract allows. Forged and copied grants appear only as refusal cases |
| C1: holiday years | `loadSnapshot(tx, requester, yearOf(request.startDate))`. Tests cover a 2025 request decided in 2026 and in 2027, a 2027 request decided in 2026, and a count that changes with the 2025 holiday |
| C1: request not there | Reads nothing after the request; `not_found` |
| C1: rows changed by the update | Not checked, as the contract says |
| "Two approvals one after the other", and the two 2-day requests with 3 days left | Both present |

## T030, written and not run

- Unticked, and `npm test` skips it. This is correct while T002b is not applied.
- By reading: it follows quickstart section 3, makes its two grants with the real functions, calls
  the real `approveLeave` twice at once for 100 rounds, has no `delete`, and has a 30-minute limit.
  The `test:race` script matches the task word for word.
- **Not proven**: the SQL on the real database, the lock under the pooler, run time, and the
  reload. SC-007 and US3-11 stay open until `npm run test:race` passes and T030 is ticked.

## Test-first and models

- Failing output is reported for T026 (40 tests) and T028 (50 tests, against a stub later
  removed). File times fit tests before code. I did not replay the failing runs.
- The report says fresh Opus subagents wrote all code. I cannot check the model from the files.

## For the coordinator (none changes the verdict)

1. **Contract is wrong in one case** (builder Q1). `contracts/changes.md` section 1 requires
   "request 2.5, available 2". With used 16 of 18 and one request, the builder tested used 16.5
   plus a 2-day request instead (available 1.5, needed 2). The boundary is still covered, but the
   contract should be corrected so spec and tests agree.
2. T029 says `status = 'pending'` in the update; the code sends the status it read, which is
   always `pending` there. Same effect, and it matches contract section 2.
3. Builder questions Q2 to Q6 record choices where the documents are silent. Q4 (approving a
   request of a switched-off type checks the balance as usual, with no test) is the one with a
   visible effect; confirm it.
