# Batch 02: builder report (003-leave)

**Who**: builder (Sonnet 5.5; `[Rule]` tasks in fresh Opus subagents) | **When**: 2026-12-04 | Not committed.
Asked: tick T002a, write the T002b file without applying it, then T007 to T014. Stopped after T014.

## Read first: `db:seed` now stops on this worktree

The T002b file is in `supabase/migrations/` but not applied. `db:seed` stops (exit 2) when the
newest applied migration is not the newest file (`contracts/database.md` section 3; 001
`contracts/seed.md` step 3). So on this branch it stops until the migration is applied. I did not
run it to see. `npm run db:migrate` run here, for any reason, **will apply the lockdown**.

No database command was run: no `db:migrate`, `db:seed` or `db:check`.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T002a | Ticked, per the ruling in `b01-planner.md` | builder (a tick only) |
| T002b | **Not ticked.** File written, not applied | Opus subagent B |
| T007, T008 | Done | Opus subagent A |
| T011, T012 | Done | Opus subagent A |
| T009, T010 | Done | Opus subagent B |
| T013, T014 | Done, one follow-up fix (section 5) | Opus subagent C |

The three subagents were fresh and ran side by side, one per chain. T001 is still not ticked (its
seed is owed; T002b's seed settles it).

T002b still needs, when the coordinator says: `npm run db:migrate`, `npm run db:check` (all 17
lines PASS), `npm run db:seed`, `npm test`.

**T002b file check** (subagent B, and repeated by me): the file equals the SQL block in
`contracts/database.md` section 3 (`diff` prints nothing). It sorts after the two 001 migrations,
which are unchanged. It has no `create`, `grant` or `drop` statement.

## 2. Files changed (`git status --short`)

```
 M specs/003-leave/delivery/log.md          (not mine)
 M specs/003-leave/delivery/parking-lot.md
 M specs/003-leave/tasks.md                 (ticks T002a, T007-T014)
?? lib/domain/leave-balance.test.ts
?? lib/domain/leave-balance.ts
?? lib/domain/leave-days.test.ts
?? lib/domain/leave-days.ts
?? lib/domain/leave-input.test.ts
?? lib/domain/leave-input.ts
?? lib/domain/leave-overlap.test.ts
?? lib/domain/leave-overlap.ts
?? specs/003-leave/delivery/batch-02-builder.md
?? supabase/migrations/20261204044427_function_lockdown.sql
```

## 3. Test output

### Final run, whole tree (builder)

`npm test`:

```
 Test Files  32 passed (32)
      Tests  1112 passed (1112)
```

1012 after batch 01, plus 100 new (days 22, balance 22, overlap 13, input 43).
`npm run lint`: no findings. `npm run build`: compiled, TypeScript passed, 13/13 static pages.

### Failing runs, before the code (from the subagents, `npx vitest run <file>`)

**T007**

```
 FAIL  lib/domain/leave-days.test.ts [ lib/domain/leave-days.test.ts ]
Error: Cannot find package '@/lib/domain/leave-days' imported from /home/joj/work/apply/fde/people-hub/lib/domain/leave-days.test.ts
 Test Files  1 failed (1)
      Tests  no tests
```

Why: `leave-days.ts` did not exist. Passing after T008: 22 of 22.

**T011**

```
 FAIL  lib/domain/leave-balance.test.ts [ lib/domain/leave-balance.test.ts ]
Error: Cannot find package '@/lib/domain/leave-balance' imported from /home/joj/work/apply/fde/people-hub/lib/domain/leave-balance.test.ts
 Test Files  1 failed (1)
      Tests  no tests
```

Why: `leave-balance.ts` did not exist (`leave-days.ts` already did). Passing after T012: 22 of 22
(44 of 44 with the days file).

**T009**

```
 FAIL  lib/domain/leave-overlap.test.ts [ lib/domain/leave-overlap.test.ts ]
Error: Cannot find package '@/lib/domain/leave-overlap' imported from /home/joj/work/apply/fde/people-hub/lib/domain/leave-overlap.test.ts
 Test Files  1 failed (1)
      Tests  no tests
```

Then, with a stub `findOverlap` that only throws:

```
     × finds nothing when there are no rows
     × finds nothing when a row ends the day before the new start (ends 5th, new starts 6th)
     × finds nothing when a row starts the day after the new end
     × finds a row that shares the new start day
     × finds a row that shares the new end day
     × finds a row when the new range is inside it
     × finds a row that is inside the new range
     × finds a row on the same single day (two half days)
     × finds nothing for a rejected row on the same dates
     × finds nothing for a cancelled row on the same dates
     × finds a pending row on the same dates
     × finds an approved row on the same dates
     × gives the row that starts first when two rows overlap, whatever their order
⎯⎯⎯⎯⎯⎯ Failed Tests 13 ⎯⎯⎯⎯⎯⎯⎯
Error: findOverlap is not written yet      (all 13)
```

Why: the rule was not written. Passing after T010: 13 of 13. The subagent also tried three wrong
versions of the rule (`<` for `<=`, no status filter, first row instead of earliest); the tests
caught each, and the real code was restored.

**T013**

```
 FAIL  lib/domain/leave-input.test.ts [ lib/domain/leave-input.test.ts ]
Error: Cannot find package '@/lib/domain/leave-input' imported from /home/joj/work/apply/fde/people-hub/lib/domain/leave-input.test.ts
 Test Files  1 failed (1)
      Tests  no tests
```

Why: `leave-input.ts` did not exist. Passing after T014: 43 of 43.

For T007, T011 and T013 the failure is the missing module, so no single case ran red. Only T009
also showed each case failing.

`LeaveMessageKey` has 40 keys. Subagent C compared them by script with the key column of the
"Messages" table in `contracts/routes.md`: no difference.

## 4. Questions (none blocks; for the planner's round after batch 07)

| # | Question | What the code does now |
|---|---|---|
| Q1 | `countWorkingDays`: a half day whose end is before its start. "Half day gives 0.5" and "end before start gives 0" disagree. Which wins? | Gives 0. `checkLeaveInput` refuses such input first |
| Q2 | `buildCards`: what order for two types with the same `sortOrder`? | Keeps the order passed in |
| Q3 | `findOverlap`: which row when two overlapping rows start on the same day? No test covers it | The first in the list |
| Q4 | A range such as 2025-12-30 to 2026-01-02 (today in 2026-12): both errors, or one? | Returns `year_not_allowed` on the start date and `crosses_year` on the end date ("every field error at once") |
| Q5 | `parseYear`: should ' 2027' (with a space) count as next year? | No: it does not trim, so it gives this year |

## 5. Deviations from the task text

| Deviation | Why |
|---|---|
| The test tasks say "Run `npm test`" for the failing run. The subagents ran `npx vitest run <own file>` (and `tsc --noEmit` judged on their own files) | The three chains ran side by side in one tree; `npm test` type-checks everything, including the others' unfinished files. The full `npm test` ran at the end |
| Tests beyond the listed cases, all inside the batch's own test files: holiday set unchanged after more calls; an inactive type with approved days gets a card; several input edge cases (spaces only, "required" before "invalid", no cross-field rule on a bad date, five errors at once, half-day value other than `on`, more `parseYear` values) | Added by the subagents; each follows from the contract text. `builder.md` and `_common.md` ask for no extra tests outside the batch; remove them if the reviewer reads that more strictly |
| T014 first read the year with a private helper instead of `yearOf` | **Fixed** in this batch by the same Opus subagent: `leave-input.ts` now imports `yearOf`. 43 of 43 still pass |

## 6. Parking-lot ideas added

Three lines in `parking-lot.md`: `isWorkingDay` accepts text that is not a date; no test that
`findOverlap` leaves its input unchanged; duplicate `length`/`trimmed` helpers in the two input
modules.
