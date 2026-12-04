VERDICT: PASS

# Batch 02 (with 03) review: 004-onboarding T001 tick, T007, T008, T014, T015, T020, T021, T029, T030, T016, T017

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/004-onboarding`, on top of `bcc1702`. I reviewed
the uncommitted changes only:
- `lib/domain/onboarding.ts`, `home.ts` and `activity.ts`, with their tests;
- `lib/data/onboarding-changes.ts` and its test;
- `tests/log-kinds.test.ts`;
- the one line in `tests/target-source.test.ts`;
- the ticks in `tasks.md`.

I read them against `contracts/changes.md` §1 and §2 (§3 for the two exported types),
`contracts/permissions.md`, `lib/data/write.ts`, 002's people lock and the builder report. I did
not read the rest of `specs/004-onboarding/delivery/`, `.delivery/` or `.env*.local`. I changed no
code.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` | 43 files pass, 1 skipped. 1882 tests pass |
| `npx tsc --noEmit` | ok |
| `npm run lint` | exit 0 |
| `npm run build` | Not run by me (it shares `.next` with the dev server). The builder reports exit 0 |
| The new test files plus the domain tests, in a separate worktree (removed afterwards) | 1354 pass |
| 16 mutations, one at a time, in that worktree (table below) | **Every one was caught** |
| Test-first | The builder's red runs are "module not found" for T007, T020, T029 and T016. T014 shows 12 assertion failures, and T016 has a stub run with 33 failures. Since the modules are new files, I re-proved the tests' strength with mutations instead (below) |
| `getOnboardingTaskFacts` importers | Only `lib/auth/guard.ts`. `employees.ts` only names it in a comment |
| Stray proof files (`zz-bad.ts`) | None left |

| # | Mutation | Tests failing |
|---|---|---|
| M1 | Read the new hire and their tasks with `Promise.all` | 3 (the counter) |
| M2 | Do not await the lock | 3 |
| M3 | Status update through the shared `sql`, not `tx` | 2 |
| M4 | Task update without `and done_by is null` | 1 |
| M5 | Doer taken from the task, not the grant | 4 |
| M6 | Status update without `and status = 'onboarding'` | 1 |
| M7 | Check Exited before "already done" | 1 |
| M8 | `becomesActive` without leaving this task out | 3 |
| M9 | Percent without the cap at 99 | 1 |
| M10 | Overdue when due today | 3 |
| M11 | Week overlap with strict `<` and `>` | 3 |
| M12 | Week starting on Sunday | 5 |
| M13 | Headcount counting Exited people | 2 |
| M14 | Page 0 allowed | 1 |
| M15 | `holiday.delete` dropped from `LOG_KINDS` | 3 (with `log-kinds.test.ts`) |
| M16 | Filter values not trimmed | 1 |

## T016 and T017: the one-transaction save

`completeTask(grant, now)` follows the seven steps of `contracts/changes.md` §2:

1. **The task id comes only from the grant.** `grantedTaskId(grant, 'onboarding.complete_task')`
   runs before `saveChange`, so a wrong grant throws before any query. `saveChange` checks the
   grant again before `begin`. There is no id parameter. The file is now in `PER_PERSON_FILES`,
   so the scanner checks it.
2. **The lock comes first.** `select pg_advisory_xact_lock(7002)` on `tx` is 002's people lock,
   the same key as edit and exit. So a completion and an exit of the same person can't cross.
3. **The reads run on `tx`, one at a time.** The task is read by id with `and employee_id is not
   null`, so no template row is read. Then the new hire, then the new hire's tasks. An unknown
   task reads nothing more.
4. **`decideCompleteTask`** runs with `doerId = grant.user.id` and `now` from the caller.
5. **A refusal writes nothing.** It returns `refused`, `saveChange` rolls back, and no log row is
   written.
6. **The writes are on `tx`.** The task update has `and done_by is null`. The status update runs
   only when `becomesActive`, and has `and status = 'onboarding'`. The number of rows changed is
   not counted, as the contract says.
7. **`saved` carries the rule's log entry.** `saveChange` inserts the one `activity_log` row with
   the same `tx`, inside the same `begin`.

**Every `tx` query is awaited before the next one starts**: lock, task, new hire, tasks, task
update, status update, and then the log insert. There is no `Promise.all`, no array of queries,
and nothing left un-awaited. M1 and M2 prove the counter test catches a break here. There is no
`insert into onboarding_tasks`.

**Real grants.** Each test grant comes from `authorize()`, after the target is made with
`onboardingTaskTarget()`:
- The wrong-action cases use `onboarding.view` and `onboarding.list` grants.
- The wrong-kind cases wrap `can` in a mock for that one test, as `leave-changes.test.ts` does.
  The target itself is still made by the guard.
- The only casts are the forged grant, which must throw before `begin`, and fake database rows.

The tests also pin these points:
- The upper-case id resolves to the task as stored.
- "The last open task" gives one task update, one status update and one log row, all on one
  handle, and `after.employee_status` is `active`.
- "Two completions one after the other" works.
- `task_already_done` and `hire_exited` write nothing.

**T017 is rightly not ticked.** It says to add `lib/data/onboarding.ts` to `PER_PERSON_FILES`
"(both exist now)". That file is T009's, and T009 is planned for batch 04. The test fails on a
listed file that is missing. So the builder added only `onboarding-changes.ts`. This is the
right call. It needs a planner change to the T009 or T017 text (F2).

## T007, T008, T014, T015: `onboarding.ts`

- **`isOverdue`**: open and `dueDate < today`, compared as text.
- **`progress`**:
  - `percent` is null for no tasks, 100 only when all are done, otherwise
    `Math.min(99, round)`;
  - `overdue` counts open tasks only;
  - `nextTask` is the earliest due date, then the lowest `sortOrder`;
  - the input is not changed.
- **`sortOpenTasks`** returns a new list.
- **`OnboardingMessageKey`** has the five keys.
- **`decideCompleteTask`** follows the six steps in order: not found, then already done, then
  Exited (with `fullName`), then not Onboarding, then ok.
  - `becomesActive` is true when every other task is done, and a checklist of one task gives
    true.
  - The log entry is field for field the contract's, and `employee_status` appears only when the
    hire becomes Active.
  - The rule does not check who the doer is and never reads the clock.
- Every required case is there, including the pair "the one before the last" and "the last",
  and "two completions in a row".

## T020, T021: `home.ts`

- **`weekOf`** works out the weekday with `Date.UTC` from the text and steps with 002's
  `addDays`, so no time zone shifts it.
- **`offThisWeek`** keeps `approved` rows that share at least one date with the week, with both
  ends inclusive. It sorts a new list by start date, then name.
- **`headcount`** leaves out `exited`, lists every department (0 if empty) and ignores unknown
  ids. It orders by count high to low, then name. `total` and `largest` are right, and an empty
  company gives 0.
- Every required case is there, including New Year.

## T029, T030: `activity.ts` and `tests/log-kinds.test.ts`

- **`LOG_KINDS`** has the 15 actions in the contract's order.
- **`parseLogFilters`**:
  - takes the first item of an array and trims;
  - checks the actor with `UUID_PATTERN` and the dates with 002's `isCalendarDate`, with no
    pattern of its own;
  - checks `kind` against `LOG_KINDS`;
  - takes `page` as digits only, from 1 to 10000;
  - never throws.
- **`LogRow` and `LogNames`** match §3 exactly.
- **The coverage test** scans the non-test files under `lib/domain/`. The `zz-bad.ts` proof
  shows it names the file and the action. The label half is left to T031, as the task says.

## T001

It is now ticked. The coordinator ruled on the seed, and the output (150 employees, 48 tasks,
edge cases, checksum, 6.3 s) is in the report. The other T001 checks were recorded in batch 01.
`db:check` was not run again, which is acceptable, since no migration changed.

## Findings

No HIGH findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | MEDIUM (carried from batch 01, still open) | `contracts/permissions.md` "Exited people"; `research.md` line 57; T006 text; the comment in `onboardingTaskTarget` | The reason given for keeping the manager on an Exited new hire's task target is "as 003's `leaveRequestTarget()` does". Since C3, that function does the opposite. It matters now, because T017's `hire_exited` path is built. As built, a former Manager who posts "Mark as done" for an Exited hire's `manager` task passes the guard and gets the `hire_exited` message, not "You don't have access to this". Nothing is saved either way | The planner rules (a) follow C3 in the guard, `[Rule]` and test-first, or (b) keep it and fix the four texts. Do this before the "Mark as done" action (T018 onward) chooses its messages |
| F2 | LOW (task text) | T017 | "(both exist now)" is wrong: `lib/data/onboarding.ts` comes with T009 in batch 04. So T017 can't be ticked as written, and T009's file is not yet scanned for id parameters | The planner moves that list entry into T009, or a later `[Rule]` task, done by Opus right after the file exists. Then T017 can be ticked |
| F3 | LOW (question for the planner) | `sortOpenTasks`, `offThisWeek`, `headcount` | "Then name" is a code-point compare, so "Zara" comes before "de Souza", and accented names sort after "z". No test pins it, and the contract does not say | The planner says whether names compare in code-point order or with a locale compare. One shared helper either way (parked) |
| F4 | NIT | Builder deviation 2 | The red runs for T007, T014 and T020 used `npx vitest run` on one file, not `npm test`, because the two chains ran side by side. `npm test` is green after, and my mutations show the tests bite | Accept |

## Note for the coordinator

All ticked tasks are sound and ready to commit with T017's code. Leave T017 unticked until F2 is
settled. Send F1 to the planner before the screens batch builds the "Mark as done" action.
