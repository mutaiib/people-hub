VERDICT: IN SCOPE

# Batch 01 audit: T001, T002a (not ticked), T003 to T006 (003-leave)

Scope and process only. Out-of-scope items: **none**.

## Every change has a task

Task and contract wording read from the last commit (`52ff667`).

| File | Change | Task |
|---|---|---|
| `lib/types.ts` | `leave.list_pending` after `leave.view`; `requestId` on the `leave_request` target | T003 |
| `lib/domain/permissions.test.ts` | `requestId` on old targets (no expected answer changed); new table rows; the two named cases | T003 |
| `lib/domain/permissions.ts` | The `leave.list_pending` rule only | T004 |
| `lib/auth/guard.test.ts` | Every case in `contracts/permissions.md` for the three functions and Exited people, plus a few extra cases on the same functions | T005 |
| `tests/target-source.test.ts` | `leave_request` check, `requestId` in the id names, scanner self-tests; the leave files not yet listed | T005 |
| `lib/data/leave-facts.ts` (new) | `getLeaveRequestFacts`, `server-only`, imported by `guard.ts` only (and mocked in its test) | T006 |
| `lib/auth/guard.ts` | `leaveRequestTarget`, `grantedLeaveRequestId`, `filterDecidable`; `employeeTarget` gives an Exited person no manager | T006 |
| `lib/data/employees.ts` | `getEmployeeFacts` also reads `status`; comments name five grant-free reads | T006 |
| `scripts/db-check.ts` | See below | T002a |
| `specs/003-leave/tasks.md` | Only T003 to T006 changed from `[ ]` to `[X]` | process |

## T002a, reviewed as a test only

The change matches `contracts/database.md` section 4:
- `service_role` added to the sequence, function and default-rights lines; the three new names are
  word for word.
- Probe function and table, the three probe lines, their names, queries and pass conditions match.
- The probe runs after the shape checks, inside the transaction that still ends in a rollback.
- Nothing else in the script changed.

The report shows 14 lines passing and 3 failing, where section 5 step 1 expects 5. The builder
stopped, as the task and contract say: T002a is not ticked, and `supabase/migrations/` still holds
only the two 001 files. The two sequence lines have therefore never been seen failing.

## Test-first evidence for the `[Rule]` tasks

The builder says Opus subagents ran them. The output in the report fits the code:
- T003: 2 failed of 976, both `leave.list_pending` "yes" rows. Exited roles are covered by the
  existing loop over `ACTIONS`.
- T005: 3 scanner self-tests failed; the `zz-bad.ts` check failed naming the file; before T006,
  `tsc` failed on the three missing exports and `vitest` had 28 failures of 1012.
- Now: `npm test` 28 files, 1012 tests pass; `npm run lint` clean (my runs).

## Process

- No commit by the builder.
- No dependency, migration, table, column, route or screen text. The one new file is named in T006;
  the new exports are named in T005 and T006.
- The temporary `lib/data/zz-bad.ts` is gone.
- Nothing from T002, T002b, T007 or later.

## Notes for the coordinator (not scope breaches)

1. **`npm run db:check` fails on this branch** until T002b is applied (per the report). If the
   `db-check.ts` change is committed before the ruling, the branch carries a red check.
2. **T003 to T006 are done while T001 is not ticked.** `tasks.md` says Foundational needs T001.
   The report says its checks passed and only `db:seed` is owed, held back on your instruction.
3. **Extra database reads under T002a:** the subagent ran two read-only queries on the shared
   database from a temporary script, then deleted it. The task asks only for `db:check`. The
   builder declared it; no such script is left in the tree.

## Not checked

`npm run db:check`, `npm run build`, anything in the database (including the builder's account of
why two lines pass), and the failing test runs themselves. I did not open the log or parking-lot
changes.
