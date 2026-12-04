VERDICT: IN SCOPE

# Batch 02 audit: T002a (tick), T002b (file only), T007 to T014 (003-leave)

Scope and process, plus the rule check you asked for. Out-of-scope items: **none**.
Specs read from the last commit (`6d21dbe`). The pure rules are in `contracts/changes.md` **§1**,
not §3 (§3 is the reads, not built in this batch), so I checked against §1, `data-model.md` and
`spec.md`.

## Every change has a task

| File | Task |
|---|---|
| `lib/domain/leave-days.test.ts`, `leave-days.ts` (new) | T007, T008 |
| `lib/domain/leave-overlap.test.ts`, `leave-overlap.ts` (new) | T009, T010 |
| `lib/domain/leave-balance.test.ts`, `leave-balance.ts` (new) | T011, T012 |
| `lib/domain/leave-input.test.ts`, `leave-input.ts` (new) | T013, T014 |
| `supabase/migrations/20261204044427_function_lockdown.sql` (new) | T002b |
| `specs/003-leave/tasks.md` | Only T002a and T007 to T014 ticked (word diff) |

**T002a tick:** the committed task and `database.md` section 5 now say three failures (amendment
B01), which is what batch 01 reported.

## T002b file

**Equal** to the SQL block in `contracts/database.md` section 3 (`diff` prints nothing). The two
001 migrations are unchanged. T002b is not ticked. Whether it is unapplied I could not check: I ran
no database command.

## Rules against the contract

| Rule | Result |
|---|---|
| Working day: not Saturday, Sunday or holiday; weekday worked out in UTC | matches (§1; FR-010) |
| Count: both ends included; end before start → 0 | matches |
| Half day: 0.5 if the start is a working day, else 0 | matches (FR-011). For a half day with end before start the code gives 0; the contract's two sentences disagree there (builder Q1) |
| Holidays: taken from the set passed in; set not changed | matches |
| Overlap: Pending or Approved, any shared date, earliest start; no half-day case | matches (LV-4) |
| Allocated: own (0 counts), else type's days, else no limit | matches (FR-002, FR-003) |
| Used and pending by leave type and start-date year; available may be negative; no rounding | matches |
| Cards: in `sortOrder`; inactive type only with used or pending above 0 | matches (FR-001 and the "switched off" edge case) |
| Apply input: trim; required, invalid, then cross-field; each error on the field named; cross-field only for two real dates; half day only for `on` | matches (§1; `data-model.md`) |
| Reason and comment: 500 allowed, 501 refused | matches |
| `parseYear` | matches |
| `LeaveMessageKey` | the same keys as the "Messages" table in `routes.md` (compared by script) |

The apply refusals, the approval check and cancel are later tasks and are not here.

Every case listed under "Required tests" for the four modules is in the test files. The extra
cases the builder declares stay on the same four modules.

## Process

- No commit by the builder. No change under `app/`, `components/`, `lib/types.ts` or
  `package.json`. No screen text, route, dependency or table.
- The imports the tasks ask for are used: `addDays`, `isCalendarDate`, `countWorkingDays`,
  `yearOf`. No module reads the clock.
- `npm test`: 32 files, 1112 tests pass. `npm run lint`: clean.

## Notes for the coordinator (not scope breaches)

1. **Test-first evidence is thin for T007, T011 and T013.** The only failing run shown is "Cannot
   find package": no test case ran and failed. T009 also showed all 13 cases red against a stub.
   The failing runs used `npx vitest run <file>`, not `npm test` (declared).
2. **Do not run `npm run db:migrate` in this worktree by accident:** it would apply the lockdown.
   Per the report, `db:seed` also stops here until it is applied.
3. **Builder questions Q1 to Q5** are points the contract leaves open or states two ways. None
   adds behaviour outside it.

## Not checked

`npm run build`, any database command, and the failing runs themselves. I did not open the log,
parking-lot or planner files.
