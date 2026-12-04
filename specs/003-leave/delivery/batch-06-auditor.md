VERDICT: IN SCOPE

# Audit: 003 batch 06, tasks T035, T036, T042-T045, T050, T051

Uncommitted changes only, on `feature/003-leave` (on top of 5e37864). `.delivery/` and
`.env*.local` not opened. I read the builder report named for this audit and no other file's
contents in `specs/003-leave/delivery/`. I ran `npm test` (37 files, 1461 passed) and
`npm run lint` (clean). I did not re-run the build or the break tests. Nothing was run against a
database.

## Scope

| File | Task | Result |
|---|---|---|
| `lib/domain/leave-decisions.ts` and its test | T035, T036 | OK. Adds `decideCancel` only |
| `lib/data/leave-changes.ts` and its test | T035, T036 | OK. Adds `cancelLeave` and the private `loadRequest` |
| `lib/domain/leave-settings.ts` and test (new) | T042, T043, T050, T051 | OK. The ten functions in contract §1 |
| `lib/data/leave-settings-changes.ts` and test (new) | T044, T045, T050, T051 | OK. The six functions in contract §2 |
| `specs/003-leave/tasks.md` | ticks | Only the eight boxes changed |

No screen, action, read function, migration or dependency. No approve or reject code.

## What you asked me to check

| Check | Result |
|---|---|
| Real grants in tests | Pass. Working grants come from `authorize()`, for cancel through `leaveRequestTarget()`. Casts and copies appear only in refusal cases. The wrong-target cancel case wraps `can` once |
| Each `tx` query awaited in turn | Pass in all seven new functions. No `Promise.all`. Each has a waiting-query counter test |
| One transaction with its log row | Pass. One `saveChange` each, writes on `tx`, `saved` carries one log. Refusal and no-change write nothing and roll back |
| Contract §2 | Pass. `assertGrant(grant, 'leave.configure')` before `saveChange` in all six; lock 7003 first; non-UUID ids query nothing after the lock; both `23505` rules mapped. `cancelLeave` takes the id from the grant and updates `status` only, with the status condition |
| Contract §1 | Pass. `decideCancel` follows its five steps. Settings rules, log shapes and required cases match what I read and the test names |
| SQL against the schema | Table, column and unique-rule names match the foundation migration. `activity_log.entity_id` is text, so `<type id>:<year>` fits |

## "Set days for everyone" (builder Q7)

- It is the one statement the contract gives: `insert … select … from employees where
  status <> 'exited' on conflict (employee_id, leave_type_id, year) do update set days =
  excluded.days`, ids from `gen_random_uuid()`.
- The conflict columns match the rule `leave_allocations_one_per_year`. The casts `::uuid`,
  `::smallint` and `::numeric` match the column types.
- Tests check the text and the three values, for 3 and for 200 people. They cannot show that
  Postgres accepts it. Run it on a real database (T049) before calling US6 done.
- Small gap, from reading the code: people changes take a different lock (7002). Someone added
  or exited between the read and the upsert can make `people_changed` and `previous` in the log
  differ by that person from the rows written. The contract asks for this lock and this shape,
  so it is not a scope fault. Worth a parking-lot line.

## Deviations (reported by the builder, all acceptable)

1. `setAllocationForEveryone` also calls `checkAllocationInput`, to know which rows to load.
2. Extra exported types in `leave-settings.ts`.
3. `loadHolidays` reads every year.
4. `loadRequest` helper, one type-narrowing throw, and a few extra boundary tests.

## Notes (none changes the verdict)

1. None of the new SQL has run against a database. This includes the two `set ${tx(columns,
   …)}` updates, which the fake only records.
2. Test-first and "on Opus" rest on the builder report. For T050 it shows reasons for 60 of the
   85 failures; the other 25 are not shown.
3. Contract §2 lists "`decided_by` is `grant.user.id`" for cancel too, but `data-model.md` keeps
   the decision fields. The code follows `data-model.md` (Q9). The planner should fix the line.
4. A cancel whose update matched no row would still log (Q10). Every leave change takes lock
   7003, so I see no way for the app to reach it.
5. Q1 (form field names) and Q8 (holiday year for the redirect) need answers before T047, T053
   and T054.
6. `specs/002-people/delivery/log.md` is also modified. It is not part of this batch.
7. The AGENTS.md code review on Opus or Fable is separate from this audit.
