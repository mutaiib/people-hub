# Batch 01: builder report (004-onboarding)

**Who**: builder (Sonnet), with two fresh Opus subagents | **When**: 2026-12-04

## Result: BLOCKED on one question. `npm test` is not green (1 failed, 1751 passed, 1 skipped)

T003 and T004 are done. The code for T005 and T006 is written and all 120 guard tests pass, but
the new target-source check that T005 asks for fails on code that was already there. T006 says
"done when `npm test` is green", so T005 and T006 are not ticked. Nothing after T006 was started.

## Question for the planner (blocking)

T005 says `tests/target-source.test.ts` must fail on `kind: "onboarding_task"` in any file under
`app/` or `lib/` except `lib/auth/guard.ts` and `lib/types.ts`. `contracts/permissions.md`
("Rules") also says not to write those words "in a type outside the guard either".

`lib/domain/permissions.ts:132` (there since phase 1, so the sync check missed it):

```ts
  task: Extract<Target, { kind: "onboarding_task" }>,
```

It is the parameter type of `canCompleteTask`, not a hand-made target. But the check reads text,
so it flags it. No task in this batch says to change that line.

Options:

- **A (recommended).** Change only that line to `task: Extract<Target, { taskId: string }>,`.
  Only the task target has `taskId`, so it should name the same type. `can()` behaves the same,
  and the test and the contract stay as written. Not tried yet. It is `[Rule]` code, so an Opus
  subagent makes the change.
- **B.** Export a named type from `lib/types.ts` and use it in `permissions.ts`. Same result,
  two files.
- **C.** Let the new check skip `lib/domain/permissions.ts`. This needs a change to the T005 text
  and the contract, and a hand-made task target in that file would then go unnoticed.

## Questions parked (not blocking this code)

1. **`npm run db:seed` (T001) was not run.** T001 asks for it. It rewrites the one database, which
   also serves the live site. The builder rules say never to touch the live database. 0.3.0 was
   released just before this batch (`specs/003-leave/delivery/log.md`, last line), and 003 T064
   (checks on the live URL) is not ticked in this folder, so a reseed could wipe data during those
   checks. **Coordinator: may it run now, and who runs it?** T001 stays unticked until then.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T001 | **Not ticked.** Every check passes; `db:seed` not run (above) | builder (Sonnet) |
| T003 | Done, ticked | Opus subagent 1 |
| T004 | Done, ticked | Opus subagent 1 |
| T005 | **Not ticked.** Tests written and seen failing; one new check also fails on `permissions.ts` | Opus subagent 2 |
| T006 | **Not ticked.** Code written; `npm test` not green because of that one check | Opus subagent 2 |

T001 detail: open tasks are only 001 T008 and T054 (owner), 002 T072 (stopped), and 003 T063 and
T064 (release). 003 T001 to T062 are ticked. `lib/data/db.ts` holds `query_timeout: 10` and
`max_pipeline: 1`. The lockdown migration and all the named files exist. `approve-button.tsx`
takes `action` as a prop. Before any change: `npm test` 1579 passed, 1 skipped; `npm run lint`
and `npm run build` exit 0. `npm run db:check` (its changes are rolled back): exit 0, every line
PASS:

```
PASS  the public schema has exactly the 9 tables
PASS  no column name contains balance, used or remaining
PASS  row level security is on for all 9 tables
PASS  anon, authenticated and service_role have no rights on any table
PASS  anon, authenticated and service_role have no rights on any sequence
PASS  anon, authenticated and service_role can run no function in public
PASS  anon, authenticated and service_role get no rights on new tables, sequences or functions
PASS  a function made later can't be run by PUBLIC, anon, authenticated or service_role
PASS  a table made later gives anon, authenticated and service_role no rights
PASS  a sequence made later gives anon, authenticated and service_role no rights
PASS  two employees with the same work email, in different letter case
PASS  an employee who is their own manager
PASS  a leave request decided by the person who asked
PASS  a leave request that ends before it starts
PASS  a rejected request with no comment
PASS  a template task with a due date
PASS  a checklist task without a due date
```

## 2. Files changed (`git status --short`)

```
 M lib/auth/guard.test.ts
 M lib/auth/guard.ts
 M lib/data/employees.ts
 M lib/domain/permissions.test.ts
 M lib/domain/permissions.ts
 M lib/types.ts
 M specs/003-leave/delivery/log.md
 M specs/004-onboarding/delivery/log.md
 M specs/004-onboarding/delivery/parking-lot.md
 M specs/004-onboarding/tasks.md
 M tests/target-source.test.ts
?? lib/data/onboarding-facts.ts
?? specs/004-onboarding/delivery/batch-01-builder.md
```

The two `delivery/log.md` changes were there before this batch. `parking-lot.md` has one new line.
`tasks.md` has only the ticks for T003 and T004. The temporary `lib/data/zz-bad.ts` is deleted.

## 3. Tests

The grants in the new guard tests come from `authorize()`. The one cast grant is the forged-grant
test, which proves it is refused.

### T003: failing before T004 (26 failed, 1690 passed, 1 skipped)

All 26 are in `lib/domain/permissions.test.ts`. Each is a "yes" row that got "no", because
`can()` had no rule for it yet. The new "no" rows passed already, since an action with no rule is
refused. `tsc` passed. Every earlier row passed.

```
     × onboarding.complete_task, active hr_admin, no manager, task owner manager → yes 9ms
     × onboarding.list, active hr_admin, none → yes 1ms
     × onboarding.list, active manager, none → yes 1ms
     × onboarding.view, active hr_admin, self → yes 1ms
     × onboarding.view, active hr_admin, direct report → yes 1ms
     × onboarding.view, active hr_admin, indirect report → yes 1ms
     × onboarding.view, active hr_admin, someone else → yes 2ms
     × onboarding.view, active manager, self → yes 1ms
     × onboarding.view, active manager, direct report → yes 1ms
     × onboarding.view, active employee, self → yes 0ms
     × onboarding.list_my_tasks, active hr_admin, none → yes 0ms
     × onboarding.list_my_tasks, active manager, none → yes 0ms
     × onboarding.list_my_tasks, active employee, none → yes 0ms
     × leave.list_off_week, active hr_admin, none → yes 0ms
     × leave.list_off_week, active manager, none → yes 0ms
     × leave.view_off_week, active hr_admin, self → yes 0ms
     × leave.view_off_week, active hr_admin, direct report → yes 0ms
     × leave.view_off_week, active hr_admin, indirect report → yes 0ms
     × leave.view_off_week, active hr_admin, someone else → yes 0ms
     × leave.view_off_week, active manager, direct report → yes 0ms
     × home.view_company, active hr_admin, none → yes 0ms
     × lets an HR Admin complete the manager task of a new hire with no manager 0ms
     × lets an HR Admin who is the new hire, with no manager, complete their own manager task 0ms
     × lets a Manager who is onboarding view their own checklist 1ms
     × lets an HR Admin view the checklist of an Exited person 0ms
     × lets an HR Admin see themselves 0ms
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.complete_task, active hr_admin, no manager, task owner manager → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.list, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.list, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active hr_admin, self → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active hr_admin, direct report → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active hr_admin, indirect report → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active hr_admin, someone else → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active manager, self → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active manager, direct report → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.view, active employee, self → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.list_my_tasks, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.list_my_tasks, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > onboarding.list_my_tasks, active employee, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.list_off_week, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.list_off_week, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.view_off_week, active hr_admin, self → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.view_off_week, active hr_admin, direct report → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.view_off_week, active hr_admin, indirect report → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.view_off_week, active hr_admin, someone else → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > leave.view_off_week, active manager, direct report → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > home.view_company, active hr_admin, none → yes
AssertionError: expected false to be true // Object.is equality
 FAIL  lib/domain/permissions.test.ts > can: onboarding.complete_task, named cases (004) > lets an HR Admin complete the manager task of a new hire with no manager
AssertionError: expected false to be true // Object.is equality
 FAIL  lib/domain/permissions.test.ts > can: onboarding.complete_task, named cases (004) > lets an HR Admin who is the new hire, with no manager, complete their own manager task
AssertionError: expected false to be true // Object.is equality
 FAIL  lib/domain/permissions.test.ts > can: onboarding.view, named cases (004) > lets a Manager who is onboarding view their own checklist
AssertionError: expected false to be true // Object.is equality
 FAIL  lib/domain/permissions.test.ts > can: onboarding.view, named cases (004) > lets an HR Admin view the checklist of an Exited person
AssertionError: expected false to be true // Object.is equality
 FAIL  lib/domain/permissions.test.ts > can: leave.view_off_week, named cases (004) > lets an HR Admin see themselves
AssertionError: expected false to be true // Object.is equality
 Test Files  1 failed | 37 passed | 1 skipped (39)
      Tests  26 failed | 1690 passed | 1 skipped (1717)
```

### T004: passing

`npm test`: 38 files passed, 1 skipped; **1716 passed**, 1 skipped (run again by the builder).

### T005: scanner self-tests failing before `taskId` was added

```
 FAIL  tests/target-source.test.ts > an employee target is made only by employeeTarget() > no file under app/ or lib/ writes kind: "onboarding_task" by hand (004)
AssertionError: These files make a task target by hand: lib/domain/permissions.ts: expected [ 'lib/domain/permissions.ts' ] to deeply equal []
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches a plain parameter named taskId (004)
AssertionError: expected [] to deeply equal [ 'a(taskId)' ]
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches ({ taskId }) and ({ id: taskId }), destructured (004)
AssertionError: expected [] to deeply equal [ 'a({ taskId })' ]
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches ({ taskId: id }), destructured by the property name (004)
AssertionError: expected [] to deeply equal [ 'a({ taskId: id })' ]
      Tests  4 failed | 17 passed (21)
```

### T005: proof with the temporary `lib/data/zz-bad.ts`

It names the temporary file, and also `permissions.ts` (the question above).

```
 FAIL  tests/target-source.test.ts > an employee target is made only by employeeTarget() > no file under app/ or lib/ writes kind: "onboarding_task" by hand (004)
AssertionError: These files make a task target by hand: lib/data/zz-bad.ts, lib/domain/permissions.ts: expected [ 'lib/data/zz-bad.ts', …(1) ] to deeply equal []
      Tests  1 failed | 20 passed (21)
ls: cannot access 'lib/data/zz-bad.ts': No such file or directory
```

### T005: failing before T006

`npm test` stopped at `tsc` because the five functions did not exist. `npx vitest run`: 32 failed,
1720 passed, 1 skipped. 31 are the new guard tests for the missing functions; 1 is the
`permissions.ts` check. The earlier guard tests still ran and passed.

```
lib/auth/guard.test.ts(6,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'filterCompletable'.
lib/auth/guard.test.ts(8,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'filterNewHires'.
lib/auth/guard.test.ts(9,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'filterOffWeek'.
lib/auth/guard.test.ts(13,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'grantedTaskId'.
lib/auth/guard.test.ts(15,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'onboardingTaskTarget'.
lib/auth/guard.test.ts(1203,22): error TS7006: Parameter 'row' implicitly has an 'any' type.
     × calls redirect('/sign-in') when there is no user, and looks nothing up 14ms
     × returns null for a word, with no lookup 1ms
     × returns null for an empty string, with no lookup 1ms
     × returns null for a UUID with an extra character, with no lookup 1ms
     × returns null for a UUID with no dashes, with no lookup 1ms
     × returns null for text that tries to change the query, with no lookup 2ms
     × returns null for a UUID with no task behind it (or a template row) 1ms
     × returns the task target with the task, its owner, the new hire and their manager 0ms
     × returns managerId null for a new hire with no manager 0ms
     × gives the ids as stored, not as typed, for a known id typed in upper case (B1) 0ms
       × returns the task id from a grant for the right action on a task 0ms
       × throws for a grant of another action 0ms
       × throws for a grant whose target kind is employee (Sara, leave.view of herself) 1ms
       × throws for a grant whose target kind is leave_request (Priya, leave.approve of Sara's request) 0ms
       × throws for a grant whose target kind is none (Sara, onboarding.list_my_tasks) 1ms
       × throws for a grant forged with a type cast, with a task target 0ms
       × throws for a copy of a real grant, with a task target 0ms
     × as Priya (HR Admin), keeps every row 1ms
     × as Arjun (Manager), keeps his direct reports and his own row, and drops the rest 0ms
     × as Sara (Employee), keeps only her own row 0ms
     × keeps the order of the rows, and the rows themselves 0ms
     × gives an empty list for an empty list 0ms
     × as Kabir (the new hire), keeps his two new hire tasks and drops his other six 0ms
     × as Arjun (Kabir's manager), keeps Kabir's two manager tasks only 0ms
     × as Priya (HR Admin), keeps every hr and it task and the manager tasks of a new hire with no manager, and no new hire task of anyone else 0ms
     × as an Exited HR Admin, keeps nothing 0ms
     × as an Exited Manager, keeps nothing 0ms
     × as an Exited Employee (the new hire), keeps nothing 0ms
     × as Arjun (Manager), keeps his direct reports, and drops his own row and a report's report 0ms
     × as Priya (HR Admin), keeps everyone, herself included 0ms
     × as Sara (Employee), keeps nothing, not even her own row 0ms
     × no file under app/ or lib/ writes kind: "onboarding_task" by hand (004) 11ms
 FAIL  tests/target-source.test.ts > an employee target is made only by employeeTarget() > no file under app/ or lib/ writes kind: "onboarding_task" by hand (004)
AssertionError: These files make a task target by hand: lib/domain/permissions.ts: expected [ 'lib/domain/permissions.ts' ] to deeply equal []
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > calls redirect('/sign-in') when there is no user, and looks nothing up
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns null for a word, with no lookup
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns null for an empty string, with no lookup
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns null for a UUID with an extra character, with no lookup
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns null for a UUID with no dashes, with no lookup
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns null for text that tries to change the query, with no lookup
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns null for a UUID with no task behind it (or a template row)
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns the task target with the task, its owner, the new hire and their manager
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > returns managerId null for a new hire with no manager
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > onboardingTaskTarget > gives the ids as stored, not as typed, for a known id typed in upper case (B1)
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > returns the task id from a grant for the right action on a task
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > throws for a grant of another action
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > throws for a grant whose target kind is employee (Sara, leave.view of herself)
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > throws for a grant whose target kind is leave_request (Priya, leave.approve of Sara's request)
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > throws for a grant whose target kind is none (Sara, onboarding.list_my_tasks)
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > throws for a grant forged with a type cast, with a task target
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > a grant for one task > grantedTaskId > throws for a copy of a real grant, with a task target
TypeError: onboardingTaskTarget is not a function
 FAIL  lib/auth/guard.test.ts > filterNewHires > as Priya (HR Admin), keeps every row
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterNewHires > as Arjun (Manager), keeps his direct reports and his own row, and drops the rest
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterNewHires > as Sara (Employee), keeps only her own row
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterNewHires > keeps the order of the rows, and the rows themselves
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterNewHires > gives an empty list for an empty list
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterCompletable > as Kabir (the new hire), keeps his two new hire tasks and drops his other six
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterCompletable > as Arjun (Kabir's manager), keeps Kabir's two manager tasks only
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterCompletable > as Priya (HR Admin), keeps every hr and it task and the manager tasks of a new hire with no manager, and no new hire task of anyone else
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterCompletable > as an Exited HR Admin, keeps nothing
 FAIL  lib/auth/guard.test.ts > filterCompletable > as an Exited Manager, keeps nothing
 FAIL  lib/auth/guard.test.ts > filterCompletable > as an Exited Employee (the new hire), keeps nothing
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterOffWeek > as Arjun (Manager), keeps his direct reports, and drops his own row and a report's report
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterOffWeek > as Priya (HR Admin), keeps everyone, herself included
AssertionError: expected undefined to be type of 'function'
 FAIL  lib/auth/guard.test.ts > filterOffWeek > as Sara (Employee), keeps nothing, not even her own row
AssertionError: expected undefined to be type of 'function'
 Test Files  2 failed | 36 passed | 1 skipped (39)
      Tests  32 failed | 1720 passed | 1 skipped (1753)
```

### Now, after T006 (`npm test`, run by the builder; exit 1)

```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/target-source.test.ts > an employee target is made only by employeeTarget() > no file under app/ or lib/ writes kind: "onboarding_task" by hand (004)
AssertionError: These files make a task target by hand: lib/domain/permissions.ts: expected [ 'lib/domain/permissions.ts' ] to deeply equal []

- Expected
+ Received

- []
+ [
+   "lib/domain/permissions.ts",
+ ]

 ❯ tests/target-source.test.ts:159:90
    157|   it('no file under app/ or lib/ writes kind: "onboarding_task" by han…
    158|     const offenders = files.filter((file) => HAND_MADE_TASK_TARGET.tes…
    159|     expect(offenders, `These files make a task target by hand: ${offen…
       |                                                                                          ^
    160|   });
    161| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 37 passed | 1 skipped (39)
      Tests  1 failed | 1751 passed | 1 skipped (1753)
   Start at  15:30:33
   Duration  1.45s (import 43%, tests 41%, transform 13%, worker 3%)

```

`npm run lint`: exit 0. `npm run build`: exit 0.

## 4. Deviations from the task text

- T001: `npm run db:seed` not run (parked question 1).
- T006: not "done", because `npm test` is not green (blocking question).
- The code itself: none.

## 5. Parking lot

One line added: an old test heading in `permissions.test.ts` still says "rule 4: otherwise".

## 6. What to do next

Answer the blocking question. With A or B, an Opus subagent makes the change, then `npm test`,
`npm run lint` and `npm run build` run again and T005 and T006 are ticked.

---

## E1: blocking question answered, batch 01 finished (2026-12-04)

This section replaces the "BLOCKED" result at the top.

**Result**: E1 applied (`delivery/e1-planner.md`). T005 and T006 are done and ticked. `npm test`,
`npm run lint` and `npm run build` all exit 0. Stopped after T006. Nothing committed.

| Task | State | Ran in |
|---|---|---|
| T001 | **Still not ticked.** `npm run db:seed` not run; parked question 1 is still open | builder (Sonnet) |
| T003, T004 | Done, ticked | Opus subagent 1 |
| T005 | Done, ticked | Opus subagent 2; checked again by subagent 3 |
| T006 | Done, ticked, E1 part included | Opus subagent 2; E1 by fresh Opus subagent 3 |

### Changes for E1

- `lib/types.ts`: exports `type OnboardingTaskTarget = Extract<Target, { kind: "onboarding_task" }>`.
- `lib/domain/permissions.ts`: `canCompleteTask`'s `task` parameter takes that type; the import
  line gained the name (and now spans several lines). Nothing else changed for E1. No test changed.

### Failing before the change (`npm test`)

```
 FAIL  tests/target-source.test.ts > an employee target is made only by employeeTarget() > no file under app/ or lib/ writes kind: "onboarding_task" by hand (004)
AssertionError: These files make a task target by hand: lib/domain/permissions.ts: expected [ 'lib/domain/permissions.ts' ] to deeply equal []
 Test Files  1 failed | 37 passed | 1 skipped (39)
      Tests  1 failed | 1751 passed | 1 skipped (1753)
```

### After (run again by the builder)

```
 Test Files  38 passed | 1 skipped (39)
      Tests  1752 passed | 1 skipped (1753)
```

`npm run lint`: exit 0. `npm run build`: exit 0.

### Files changed in the whole batch (`git status --short`)

```
 M lib/auth/guard.test.ts
 M lib/auth/guard.ts
 M lib/data/employees.ts
 M lib/domain/permissions.test.ts
 M lib/domain/permissions.ts
 M lib/types.ts
 M specs/003-leave/delivery/log.md
 M specs/004-onboarding/contracts/permissions.md
 M specs/004-onboarding/delivery/log.md
 M specs/004-onboarding/delivery/parking-lot.md
 M specs/004-onboarding/tasks.md
 M tests/target-source.test.ts
?? lib/data/onboarding-facts.ts
?? specs/004-onboarding/delivery/batch-01-auditor.md
?? specs/004-onboarding/delivery/batch-01-builder.md
?? specs/004-onboarding/delivery/batch-01-reviewer.md
?? specs/004-onboarding/delivery/e1-planner.md
```

The `contracts/permissions.md` change, the T005 and T006 text changes in `tasks.md`,
`e1-planner.md` and the `delivery/log.md` lines are not the builder's. The builder's changes to
`tasks.md` are the ticks for T003 to T006.

**Deviations**: only T001 (`db:seed` not run). **Questions**: none new.
**Parking lot**: one more line (the guard's return type could use the new name).
