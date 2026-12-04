# Batch 02 + 03: builder report (004-onboarding)

**Who**: builder (Sonnet), with four fresh Opus subagents | **When**: 2026-12-04

## Result: green. One small part of T017 can't be done yet, so T017 is not ticked

`completeTask` and all the pure rules are written, test-first. `npm test`, `npm run lint` and
`npm run build` all pass. Stopped after T017. Nothing committed.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T001 | Done, ticked. `db:seed` run as the coordinator ruled | builder (Sonnet) |
| T007, T008, T014, T015 | Done, ticked | Opus subagent A (onboarding rules) |
| T020, T021 | Done, ticked | Opus subagent B (home rules), side by side with A |
| T029, T030 | Done, ticked | Opus subagent C (log rules), after A |
| T016 | Done, ticked | Opus subagent D (the save) |
| T017 | **Not ticked.** All done except one list entry (question 1) | Opus subagent D |

I (Sonnet) changed no `[Rule]` code. I re-ran the tests after each chain, and read
`lib/data/onboarding-changes.ts`: every `tx` query is awaited in turn, no `Promise.all`, no
`insert into onboarding_tasks`.

T001: the file and test checks were recorded in `batch-01-builder.md`. The seed ran once now:

```
departments: 6
employees: 150
leave_types: 4
leave_allocations: 891
leave_requests: 20
holidays: 33
onboarding_tasks: 48
activity_log: 0
policy_documents: 1
Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1
Checksum: d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029
Time taken: 6.3 s
```

`db:check` was not run again in this batch (batch 01 has its passing output).

## 2. Files changed (`git status --short`)

```
 M specs/004-onboarding/delivery/log.md          (the coordinator's, not mine)
 M specs/004-onboarding/delivery/parking-lot.md
 M specs/004-onboarding/tasks.md                 (ticks only)
 M tests/target-source.test.ts                   (one line in PER_PERSON_FILES)
?? lib/data/onboarding-changes.test.ts
?? lib/data/onboarding-changes.ts
?? lib/domain/activity.test.ts
?? lib/domain/activity.ts
?? lib/domain/home.test.ts
?? lib/domain/home.ts
?? lib/domain/onboarding.test.ts
?? lib/domain/onboarding.ts
?? tests/log-kinds.test.ts
```

(plus this report)

## 3. Test output

### Failing first (as the subagents reported it)

**T007** (`npx vitest run lib/domain/onboarding.test.ts`; 26 tests written, no module yet):

```
 FAIL  lib/domain/onboarding.test.ts [ lib/domain/onboarding.test.ts ]
Error: Cannot find package '@/lib/domain/onboarding' imported from /home/joj/work/apply/fde/people-hub/lib/domain/onboarding.test.ts
 ❯ lib/domain/onboarding.test.ts:2:1
 Test Files  1 failed (1)
      Tests  no tests
```

After T008: `Tests 26 passed (26)`.

**T014** (12 new tests; all fail because `decideCompleteTask` does not exist):

```
 FAIL  lib/domain/onboarding.test.ts > decideCompleteTask > refuses a missing task as task_not_found
TypeError: decideCompleteTask is not a function
 FAIL  ... > refuses an open task of an Exited new hire as hire_exited, with the full name
TypeError: decideCompleteTask is not a function
 FAIL  ... > the one before the last (one other task still open): not Active
TypeError: decideCompleteTask is not a function
 FAIL  ... > the last open task: Active, and the log holds employee_status onboarding → active
TypeError: decideCompleteTask is not a function
 FAIL  ... > two completions in a row: the second-to-last is not Active; the last, seeing it done, is
TypeError: decideCompleteTask is not a function
 Test Files  1 failed (1)
      Tests  12 failed | 26 passed (38)
```

After T015: `Tests 38 passed (38)`.

**T020** (`npx vitest run lib/domain/home.test.ts`; no module yet):

```
 FAIL  lib/domain/home.test.ts [ lib/domain/home.test.ts ]
Error: Cannot find package '@/lib/domain/home' imported from /home/joj/work/apply/fde/people-hub/lib/domain/home.test.ts
 ❯ lib/domain/home.test.ts:2:1
 Test Files  1 failed (1)
      Tests  no tests
```

After T021: `Tests 22 passed (22)`.

**T029** (`npm test`, then vitest on the two files; no module yet):

```
lib/domain/activity.test.ts(2,44): error TS2307: Cannot find module '@/lib/domain/activity' or its corresponding type declarations.
tests/log-kinds.test.ts(5,27): error TS2307: Cannot find module '@/lib/domain/activity' or its corresponding type declarations.

 FAIL  tests/log-kinds.test.ts [ tests/log-kinds.test.ts ]
Error: Cannot find package '@/lib/domain/activity' imported from .../tests/log-kinds.test.ts
 FAIL  lib/domain/activity.test.ts [ lib/domain/activity.test.ts ]
Error: Cannot find package '@/lib/domain/activity' imported from .../lib/domain/activity.test.ts
 Test Files  2 failed (2)
      Tests  no tests
```

After T030: `Tests 36 passed (36)`. Proof the coverage test bites (temporary
`lib/domain/zz-bad.ts`, then deleted; I confirmed it is gone):

```
 FAIL  tests/log-kinds.test.ts > every logged action is in LOG_KINDS > has no logged action missing from LOG_KINDS
AssertionError: These logged actions are not in LOG_KINDS: lib/domain/zz-bad.ts: onboarding.reopen_task: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 11 passed (12)
```

**T016** (`npm test`, then `npx vitest run`; no module yet):

```
lib/data/onboarding-changes.test.ts(10,30): error TS2307: Cannot find module '@/lib/data/onboarding-changes' or its corresponding type declarations.

 FAIL  lib/data/onboarding-changes.test.ts [ lib/data/onboarding-changes.test.ts ]
Error: Cannot find package '@/lib/data/onboarding-changes' imported from /home/joj/work/apply/fde/people-hub/lib/data/onboarding-changes.test.ts
 Test Files  1 failed | 42 passed | 1 skipped (44)
      Tests  1848 passed | 1 skipped (1849)
```

With a temporary stub that only threw `completeTask is not built yet (T017)`:
`Tests 33 failed (33)`.

- Grant tests (6: wrong action, wrong target kind, forged, copied): got the stub's error instead of
  the guard's refusal.
- One transaction, one query at a time (10): no query ran.
- Reads, writes, log, refusals, never inserts (17): same.

The subagent also swapped two reads for a `Promise.all` for one run: 3 counter tests failed. It
then restored the file.

### Final (run by me)

```
npm test       Test Files  43 passed | 1 skipped (44)
               Tests  1882 passed | 1 skipped (1883)
npm run lint   eslint, no output, exit 0
npm run build  exit 0
```

### Order of `tx` queries in `completeTask`, each awaited before the next

lock 7002 → task → new hire → new hire's tasks → task update → status update (last task only) →
`saveChange`'s log insert. An unknown task runs only the lock and the task read. Grants in the
tests come from `authorize()`; the only casts are the forged-grant case and fake rows.

## 4. Questions (parked; none blocks batch 04)

1. **T017's list entry for `lib/data/onboarding.ts` (needed before T017 can be ticked).** T017
   says to add it and `onboarding-changes.ts` to `PER_PERSON_FILES` "(both exist now)".
   `lib/data/onboarding.ts` does not exist: T009 makes it, and the batch plan puts T009 in batch
   04. The test fails on a listed file that is missing (`contracts/permissions.md`,
   "`tests/target-source.test.ts`"). Only `onboarding-changes.ts` was added.
   **Suggestion:** add the line in batch 04 right after T009, by an Opus subagent. It needs a
   planner change to the T009 or T017 text. Until then no test checks T009's file for id
   parameters.
2. How do names compare in "then name"? `offThisWeek`, `headcount` and `sortOpenTasks` use a plain
   text compare, so "Zara" sorts before "de Souza". No test depends on it.
3. Two people with the same start date and full name in "Off this week" keep their input order.
   The contract does not say.

## 5. Deviations from the task text

1. T017: `lib/data/onboarding.ts` not added to `PER_PERSON_FILES` (question 1).
2. T007, T014 and T020 say "run `npm test`". Their failing runs used `npx vitest run` on the one
   test file, because two chains were writing side by side. `npm test` is green on the whole tree
   afterwards.
3. T016's test also mocks `@/lib/data/leave-facts`, which the task's list does not name. It is
   needed to build a real leave-request target for the wrong-kind case.

The failing runs for T007, T020, T029 and T016 are "module not found", not failed assertions (T016
also has the stub run above).

## 6. Parking-lot ideas

Six lines added to `parking-lot.md`: a shared name compare, accented name order, the log-kinds
scan reading comments, upper-case UUID in the log filter (check in T034/T036), a shared waiting
counter, a shared `lockPeople`.
