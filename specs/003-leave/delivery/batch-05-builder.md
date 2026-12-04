# Batch 05 builder report: 003-leave (US3 approve and reject, race test)

**Who**: builder (Sonnet 5.5 coordinating; all code by fresh Opus subagents) | **When**: 2026-12-04 | **Not committed.**

**For the coordinator**: T030 is written but **not run**, so it is **not ticked**. After T002b is
applied, run `npm run test:race` (10 to 15 minutes; it ends with `npm run db:seed`). Tick T030 when
all 100 rounds pass and the seed's row counts are reported.

## 1. Tasks

| Task | State | Opus subagent |
|---|---|---|
| T026 failing tests for `decideApprove`, `decideReject` | done, ticked | first |
| T027 the two rules | done, ticked | first |
| T028 failing tests for `approveLeave`, `rejectLeave` (with C1) | done, ticked | second |
| T029 the two change functions (with C1) | done, ticked | second |
| T030 race test and `test:race` script | written, **not run, not ticked** | third |

Stopped after T030.

## 2. Files changed (`git status --short`)

```
 M lib/data/leave-changes.test.ts
 M lib/data/leave-changes.ts
 M lib/domain/leave-decisions.test.ts
 M lib/domain/leave-decisions.ts
 M package.json
 M specs/002-people/delivery/log.md
 M specs/003-leave/delivery/log.md
 M specs/003-leave/delivery/parking-lot.md
 M specs/003-leave/tasks.md
?? lib/data/approval-race.db.test.ts
?? specs/003-leave/delivery/batch-05-builder.md
```

`specs/002-people/delivery/log.md` and `specs/003-leave/delivery/log.md` were not changed by this
batch's agents; leave them to whoever wrote them. In `tasks.md` the only change is four ticks.
`parking-lot.md` gained two lines.

## 3. Test output

Final run by the builder, after all three subagents:

```

 Test Files  37 passed | 1 skipped (38)
      Tests  1551 passed | 1 skipped (1552)
   Start at  13:36:45
   Duration  1.40s (tests 41%, import 41%, transform 16%, worker 3%)

```

`npm run lint`: exit 0. `npm run build`: exit 0, run with `DATABASE_URL` set to a dead local
address, because Next loads `.env.local` by itself. The skipped file is
`lib/data/approval-race.db.test.ts`.

### T026, failing first

`npm test` stopped at the type check (`TS2305`: no exported member `decideApprove`,
`decideReject`). Vitest on the file alone: all 40 new tests failed with "is not a function",
because the functions did not exist. The 59 older tests passed.

```
    1024|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[35/36]⎯

 FAIL  lib/domain/leave-decisions.test.ts > decideReject: the comment > does not change the request it was given
TypeError: decideReject is not a function
 ❯ lib/domain/leave-decisions.test.ts:1029:5
    1027|     const request = twoDays();
    1028|     const copy = JSON.stringify(request);
    1029|     decideReject(request, SARA, { comment: "No" }, DECIDE);
       |     ^
    1030|     expect(JSON.stringify(request)).toBe(copy);
    1031|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[36/36]⎯


 Test Files  1 failed (1)
      Tests  40 failed | 59 passed (99)
   Start at  13:23:25
   Duration  160ms (transform 63%, tests 20%, import 15%, worker 2%)

```

After T027: the file 99/99; whole suite 1501 passed.

### T028, failing first

Run 1: `tsc` stopped on the two missing exports. Run 2, with a type-correct stub that checks no
grant, opens no transaction and returns a plain refusal (removed before T029): all 50 new tests
failed. Grant tests: the promise resolved instead of rejecting. Query tests: no transaction or
query happened. Outcome tests: the stub's result never matched.

```
=== T028 run 1: npm test, no approveLeave/rejectLeave yet (tsc stops it) ===

> people-hub@0.1.0 test
> tsc --noEmit && vitest run

lib/data/leave-changes.test.ts(3,25): error TS2305: Module '"@/lib/data/leave-changes"' has no exported member 'approveLeave'.
lib/data/leave-changes.test.ts(3,52): error TS2305: Module '"@/lib/data/leave-changes"' has no exported member 'rejectLeave'.

=== T028 run 2: npm test, with a type-correct stub that checks nothing, opens no transaction and returns { ok: false, fieldErrors: {} } ===
     × a grant for another action (approveLeave, with Arjun's real leave.reject grant for the same request) throws before any query 16ms
     × a grant for another action (approveLeave, with Sara's real leave.cancel grant) throws before any query 1ms
     × a grant for another action (rejectLeave, with Arjun's real leave.approve grant for the same request) throws before any query 1ms
     × a grant for another action (rejectLeave, with Sara's real leave.cancel grant) throws before any query 1ms
     × approveLeave: a grant whose target is not a leave request throws before any query 1ms
     × rejectLeave: a grant whose target is not a leave request throws before any query 1ms
     × approveLeave, a grant forged with a cast: throws before any query, and begin is never called 1ms
     × approveLeave, a copy of a real grant: throws before any query, and begin is never called 1ms
     × rejectLeave, a grant forged with a cast: throws before any query, and begin is never called 1ms
...
⎯⎯⎯⎯⎯⎯ Failed Tests 50 ⎯⎯⎯⎯⎯⎯⎯
 Test Files  1 failed | 36 passed (37)
      Tests  50 failed | 1501 passed (1551)
--- distinct first error lines ---
```

After T029:

```
 Test Files  37 passed (37)
      Tests  1551 passed (1551)
   Duration  1.37s (import 40%, tests 38%, transform 20%, worker 3%)
leave-changes.test.ts alone:  Test Files  1 passed (1)
leave-changes.test.ts alone:       Tests  87 passed (87)
npm run lint: exit 0, no findings
```

The subagent also broke the code on purpose five ways (`Promise.all` of two `tx` reads, an
un-awaited update, holiday years from `now`, the decider's snapshot, an extra un-awaited query in
reject). Each broke tests. It then restored the file.

### The one-transaction approval: `tx` queries in order, each awaited

- **approveLeave**: lock 7003; the request; the requester's status and name; leave types;
  allocations; the requester's requests; holidays (request's year and the next); the update; the
  log row. A refusal stops before the update.
- **rejectLeave**: lock 7003; the request; the requester; the update; the log row.
- Request not found: lock and request read only.

### T030, checked without a database

- `npm test` reports it skipped. No `delete` anywhere in the file.
- The SQL was checked by reading against the 001 migration.
- A temporary copy ran against an in-memory fake with `DATABASE_URL` unset: 100 rounds passed; with
  the fake's lock turned off it failed at round 1 with two approvals. The copy was removed.
- **Not verified**: the SQL on real Postgres and the pooler, time-outs, run time, the 100 real
  rounds, the seed's row counts.

## 4. Questions (none blocks)

| # | Question | As built |
|---|---|---|
| Q1 | `contracts/changes.md` §1 asks for "request 2.5 → refused, available 2, needed 2.5". No single request can need 2.5 days (a half day is one date). Should the contract's numbers change? | Tested "0.5 over" instead: used 16.5 + request 2 against 18 → refused, available 1.5, needed 2 |
| Q2 | Requester row missing (not just Exited): there is no first name for the message | `requester_exited` with no `details`. Cannot happen today: each request points at an employee row |
| Q3 | Request's leave type not in the snapshot: is "no limit, no `typeName`" right? | As described. Cannot happen today: types are never deleted |
| Q4 | Approving a request of a switched-off type: the contract has no step for it | Checks the balance as for any type. No test either way |
| Q5 | Quickstart §3 step 3 gives no `code`, `is_paid` or `sort_order` for "ZZ race test" | `makeCode` (`zz_race_test`), `false`, highest + 1 |
| Q6 | Quickstart §3 step 2 does not say which HR Admin or person | HR Admin from the sign-in list first; an Active person off that list, never the same one |

## 5. Deviations from the task text

1. **T030**: `npm run test:race` not run and the 100 rounds not reported, on the coordinator's
   order (T002b not applied).
2. **T026**: the "request 2.5" case uses other numbers (Q1).
3. **T029**: the task says `status = 'pending'`; the code sends the status that was read, as
   contract §2 step 5 says and `cancelLeave` does. It is always `pending` at that point.

Small additions beyond the text: T030 also reads both rows back each round, and closes the
database connections at the end; the new test files add a few test-only helpers.

## 6. Parking lot

Two lines added: a per-round log-row count in the race test; the `thisYear` parameter name in
`loadSnapshot` (and what the reviewer's note N1 would mean for the C1 tests; N1 was not changed).
