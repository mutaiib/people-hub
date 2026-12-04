# Batch 01: builder report (003-leave)

**Who**: builder (Sonnet 5.5; `[Rule]` tasks in fresh Opus subagents) | **When**: 2026-12-04 | Not committed.

## Needs a ruling: T002a failed on 3 names, not 5

`contracts/database.md` section 5 step 1 expects `db:check` to fail on exactly five names. It fails
on three. T002a and the contract both say to stop and report, so **T002a is not ticked and the T002b
migration file was not written**. You asked for the file; that was before this result. Nothing was
applied to the database.

These two lines pass, but the contract expects them to fail:

- anon, authenticated and service_role have no rights on any sequence
- a sequence made later gives anon, authenticated and service_role no rights

Why (the T002a subagent's read-only queries; not re-checked by me):

- The only sequence in `public` is `activity_log_id_seq`, ACL `{postgres=rwU/postgres}`.
- The `public` defaults of role `postgres` already give `service_role` nothing on sequences or
  functions. On tables it still gets REFERENCES, TRIGGER, MAINTAIN and TRUNCATE.
- `postgres` has no global default, so PUBLIC can run a new function. CR9 is real.
- Applied migrations: `20261203182555 foundation` and `20261203182820 lockdown` only.

So CR9b holds for tables, not for sequences.

**Question (planner, then owner, since it is a design gap):** accept three failures as T002a's
test-first result and amend section 5 step 1? If yes, T002a can be ticked, and T002b's file can be
written from section 3 word for word and applied later. My view, not tested: the section 3 SQL still
makes every line pass, and its two sequence statements change nothing today. I recommend yes.

This blocks T002a and T002b only. T003 to T006 do not touch the database, so I finished them.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T001 | **Not ticked.** All checks pass; `npm run db:seed` not run, on your instruction | builder (Sonnet) |
| T002a | **Not ticked.** Script widened; fails on 3 names, not 5 (above) | Opus subagent 1 |
| T002b | **Not started.** No file, not applied | – |
| T003 | Done, ticked | Opus subagent 2 |
| T004 | Done, ticked | Opus subagent 2 |
| T005 | Done, ticked | Opus subagent 3 |
| T006 | Done, ticked | Opus subagent 3 |

T001 detail: 001 and 002 tasks are ticked as the task lists (open: owner steps, and 002 T065, which
the task does not name). `lib/data/db.ts` holds `query_timeout: 10` and `max_pipeline: 1`. The
seven named files exist. Before any change: `npm test` 964 passed, lint and build clean,
`db:check` 14 of 14 PASS.

## 2. Files changed (`git status --short`)

```
 M lib/auth/guard.test.ts            T005
 M lib/auth/guard.ts                 T006
 M lib/data/employees.ts             T006
 M lib/domain/permissions.test.ts    T003
 M lib/domain/permissions.ts         T004
 M lib/types.ts                      T003
 M scripts/db-check.ts               T002a
 M specs/003-leave/delivery/log.md   not mine (coordinator)
 M specs/003-leave/tasks.md          ticks T003 to T006
 M tests/target-source.test.ts       T005
?? lib/data/leave-facts.ts           T006
```

Also written by me: this report, and two lines in `parking-lot.md`.
`supabase/migrations/` still holds only the two 001 files.

## 3. Test output

### Final, on the finished tree (run by the builder)

```
 Test Files  28 passed (28)
      Tests  1012 passed (1012)
```

`npm run lint`: exit 0. `npm run build`: exit 0 (the old warning about `/home/joj/pnpm-lock.yaml`
remains). `db:check` was last run at T002a, below; it fails until T002b is applied.

### T002a: failing `db:check` (exit 1)

```
PASS  the public schema has exactly the 9 tables
PASS  no column name contains balance, used or remaining
PASS  row level security is on for all 9 tables
PASS  anon, authenticated and service_role have no rights on any table
PASS  anon, authenticated and service_role have no rights on any sequence
PASS  anon, authenticated and service_role can run no function in public
FAIL  anon, authenticated and service_role get no rights on new tables, sequences or functions: 4 default rights remain
FAIL  a function made later can't be run by PUBLIC, anon, authenticated or service_role: PUBLIC; anon; authenticated; service_role
FAIL  a table made later gives anon, authenticated and service_role no rights: service_role
PASS  a sequence made later gives anon, authenticated and service_role no rights
PASS  two employees with the same work email, in different letter case
PASS  an employee who is their own manager
PASS  a leave request decided by the person who asked
PASS  a leave request that ends before it starts
PASS  a rejected request with no comment
PASS  a template task with a due date
PASS  a checklist task without a due date
```

The three failures are the gap T002b closes. `npm test` (964) and lint passed after this change.

### T003: failing before T004

```
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.list_pending, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.list_pending, active manager, none → yes
AssertionError: expected false to be true // Object.is equality
 Test Files  1 failed | 27 passed (28)
      Tests  2 failed | 974 passed (976)
```

Both fail because `can()` had no `leave.list_pending` rule. The "no" rows for this action passed
already, since a missing rule answers no. Every 001 and 002 row passed. After T004: 976 passed.

### T005: failing before the code

Scanner self-tests, before the scanner change:

```
     × catches a plain parameter named requestId (003)
     × catches ({ requestId }) and ({ id: requestId }), destructured (003)
     × catches ({ requestId: id }), destructured by the property name (003)
AssertionError: expected [] to deeply equal [ 'a(requestId)' ]   (and the two like it)
      Tests  3 failed | 11 passed (14)
```

Temporary `lib/data/zz-bad.ts` (since deleted):

```
 FAIL  tests/target-source.test.ts > an employee target is made only by employeeTarget() > no file under app/ or lib/ writes kind: "leave_request" by hand (003)
AssertionError: These files make a leave request target by hand: lib/data/zz-bad.ts
```

`npm test` before T006 stopped at `tsc`:

```
lib/auth/guard.test.ts(6,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'filterDecidable'.
lib/auth/guard.test.ts(9,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'grantedLeaveRequestId'.
lib/auth/guard.test.ts(10,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'leaveRequestTarget'.
lib/auth/guard.test.ts(824,22): error TS7006: Parameter 'row' implicitly has an 'any' type.
```

`npx vitest run` before T006: `Tests  28 failed | 984 passed (1012)`.

| Failing tests | Reason |
|---|---|
| `leaveRequestTarget` cases, and the grant cases that build on it | `TypeError: leaveRequestTarget is not a function` |
| `grantedLeaveRequestId`, grants with an `employee` or `none` target | `expected undefined to be type of 'function'` |
| `employeeTarget`: Exited person with a manager gives `managerId` null | the manager's id came back: `status` was not read |
| `employeeTarget`: Arjun refused `leave.view` of an Exited former report | `expected true to be false` |
| the 8 `filterDecidable` cases | `TypeError: filterDecidable is not a function` |

The Active and Onboarding `employeeTarget` cases, and Priya viewing an Exited person, passed before
T006, as they should.

## 4. Questions

1. The T002a ruling at the top. Nothing else.

## 5. Deviations from the task text

- T001: `db:seed` not run (your instruction).
- T002b: migration file not written, against your instruction, because T002a's stop rule fired.
- T002a: besides `db:check`, the subagent ran two read-only queries (read-only transaction, rolled
  back) from a temporary script it then deleted, to find why two lines passed.
- T005: the `zz-bad.ts` object was wrapped in `export const bad = …`; a bare object is a syntax
  error.

## 6. Parking lot

Two lines added: rename the test block that now also holds the `leave_request` check; add a test
that only the guard uses the two fact reads.

## For the coordinator, when T002b is applied

Applying it makes `db:seed` and `db:migrate` stop on every branch that lacks the file, including the
hotfix builder's. T001's `db:seed` is still owed after that.
