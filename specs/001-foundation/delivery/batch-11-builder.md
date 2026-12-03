# Batch 11: builder report (T032, T038, test only)

Date: 2026-12-04. Stopped after T038. Nothing committed. T033 and T039 were not written.

Both tasks are done and ticked. **The tree is red on purpose.** Lint passes.

## 1. Tasks done

| Task | Who |
|---|---|
| T032 `[Rule]` | Opus subagent |
| T038 | builder (no `[Rule]` tag; see question 2) |

## 2. Files changed (`git status --short -uall`)

```
 M lib/domain/permissions.test.ts            T032
 M specs/001-foundation/tasks.md             ticks for T032 and T038
?? lib/seed/validate.test.ts                 T038
?? specs/001-foundation/delivery/batch-11-builder.md   (this report)
```

Also modified, not mine: `specs/001-foundation/delivery/log.md`.
`git diff lib/domain/permissions.ts` is empty. `lib/seed/validate.ts` does not exist.

## 3. Failing output

### 3a. `npm test` with both test files (the state now): stops at the type check, exit 2

```
> tsc --noEmit && vitest run
lib/seed/validate.test.ts(3,33): error TS2307: Cannot find module '@/lib/seed/validate' or its corresponding type declarations.
```

The only type error is the missing module that T039 will create. Because `tsc` stops first, T032's
failures show under `npm test` only without the T038 file (3b), or with `npx vitest run` (3c).

### 3b. T032: `npm test` before the T038 file was added (rerun by me), exit 1

`tsc` was clean. Representative failure and summary:

```
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > activity_log.view, active hr_admin, none → yes
AssertionError: expected false to be true // Object.is equality
- Expected
+ Received
- true
+ false
...

 Test Files  1 failed | 9 passed (10)
      Tests  58 failed | 334 passed (392)
   Start at  01:12:34
   Duration  259ms (tests 48%, import 32%, transform 12%, worker 8%)

```

All 58 failures have the same first line, `AssertionError: expected false to be true` (counted from
the JSON report). **Why:** each expects "yes", and `can()` still returns `false` for every action
except `section.view`. None fails on an import, a type or a typo. All 58 are in
`lib/domain/permissions.test.ts`.

Of 267 new tests, 58 fail and 209 pass. The 209 expect "no", or are the completeness checks. The
125 tests that existed before still pass.

| Group | Fail | Pass |
|---|---|---|
| Actions table (141 rows) | 45 | 96 |
| Completeness (12 actions x 3 roles) | 0 | 36 |
| Manager and a non-report; manager and an indirect report | 0 | 6 |
| Employee and someone else's balances | 1 | 1 |
| Self-approval, every role | 0 | 18 |
| Exited user, every role and action | 0 | 36 |
| Manager with no manager | 2 | 2 |
| `onboarding.complete_task` rules 1 / 2 / 3 / 4 | 6 / 2 / 2 / 0 | 0 / 4 / 2 / 8 |

Failing test names:

```
can: the Actions table employee.create, active hr_admin, none → yes
can: the Actions table employee.edit, active hr_admin, self → yes
can: the Actions table employee.edit, active hr_admin, direct report → yes
can: the Actions table employee.edit, active hr_admin, indirect report → yes
can: the Actions table employee.edit, active hr_admin, someone else → yes
can: the Actions table employee.exit, active hr_admin, self → yes
can: the Actions table employee.exit, active hr_admin, direct report → yes
can: the Actions table employee.exit, active hr_admin, indirect report → yes
can: the Actions table employee.exit, active hr_admin, someone else → yes
can: the Actions table leave.apply, active hr_admin, self → yes
can: the Actions table leave.apply, active manager, self → yes
can: the Actions table leave.apply, active employee, self → yes
can: the Actions table leave.cancel, active hr_admin, self → yes
can: the Actions table leave.cancel, active manager, self → yes
can: the Actions table leave.cancel, active employee, self → yes
can: the Actions table leave.approve, active hr_admin, direct report → yes
can: the Actions table leave.approve, active hr_admin, indirect report → yes
can: the Actions table leave.approve, active hr_admin, someone else → yes
can: the Actions table leave.approve, active manager, direct report → yes
can: the Actions table leave.reject, active hr_admin, direct report → yes
can: the Actions table leave.reject, active hr_admin, indirect report → yes
can: the Actions table leave.reject, active hr_admin, someone else → yes
can: the Actions table leave.reject, active manager, direct report → yes
can: the Actions table leave.view, active hr_admin, self → yes
can: the Actions table leave.view, active hr_admin, direct report → yes
can: the Actions table leave.view, active hr_admin, indirect report → yes
can: the Actions table leave.view, active hr_admin, someone else → yes
can: the Actions table leave.view, active manager, self → yes
can: the Actions table leave.view, active manager, direct report → yes
can: the Actions table leave.view, active employee, self → yes
can: the Actions table leave.configure, active hr_admin, none → yes
can: the Actions table onboarding.complete_task, active hr_admin, self, task owner new_hire → yes
can: the Actions table onboarding.complete_task, active manager, self, task owner new_hire → yes
can: the Actions table onboarding.complete_task, active employee, self, task owner new_hire → yes
can: the Actions table onboarding.complete_task, active hr_admin, self, task owner hr → yes
can: the Actions table onboarding.complete_task, active hr_admin, direct report, task owner hr → yes
can: the Actions table onboarding.complete_task, active hr_admin, indirect report, task owner hr → yes
can: the Actions table onboarding.complete_task, active hr_admin, someone else, task owner hr → yes
can: the Actions table onboarding.complete_task, active hr_admin, self, task owner it → yes
can: the Actions table onboarding.complete_task, active hr_admin, direct report, task owner it → yes
can: the Actions table onboarding.complete_task, active hr_admin, indirect report, task owner it → yes
can: the Actions table onboarding.complete_task, active hr_admin, someone else, task owner it → yes
can: the Actions table onboarding.complete_task, active hr_admin, direct report, task owner manager → yes
can: the Actions table onboarding.complete_task, active manager, direct report, task owner manager → yes
can: the Actions table activity_log.view, active hr_admin, none → yes
can: an employee and someone else's balances may view their own
can: a manager with no manager (LV-5) may approve a direct report's leave
can: a manager with no manager (LV-5) an HR Admin may approve their request
can: onboarding.complete_task, first match wins rule 1: a new_hire task and the new hire is the user → yes, for any role lets role hr_admin, while onboarding, complete their own task
can: onboarding.complete_task, first match wins rule 1: a new_hire task and the new hire is the user → yes, for any role lets role manager, while onboarding, complete their own task
can: onboarding.complete_task, first match wins rule 1: a new_hire task and the new hire is the user → yes, for any role lets role employee, while onboarding, complete their own task
can: onboarding.complete_task, first match wins rule 1: a new_hire task and the new hire is the user → yes, for any role lets role hr_admin, while active, complete their own task
can: onboarding.complete_task, first match wins rule 1: a new_hire task and the new hire is the user → yes, for any role lets role manager, while active, complete their own task
can: onboarding.complete_task, first match wins rule 1: a new_hire task and the new hire is the user → yes, for any role lets role employee, while active, complete their own task
can: onboarding.complete_task, first match wins rule 2: an hr or it task and the user is an HR Admin → yes lets an HR Admin complete task owner hr for anyone
can: onboarding.complete_task, first match wins rule 2: an hr or it task and the user is an HR Admin → yes lets an HR Admin complete task owner it for anyone
can: onboarding.complete_task, first match wins rule 3: a manager task, a direct report, a Manager or HR Admin → yes lets role manager complete the manager task of their direct report
can: onboarding.complete_task, first match wins rule 3: a manager task, a direct report, a Manager or HR Admin → yes lets role hr_admin complete the manager task of their direct report
```

The subagent also reports (not rerun by me): all 318 tests in the file pass against a throwaway
`can()` in its scratchpad, so every row can be met at once; and removing one table row makes the
completeness test fail.

### 3c. T038: `npx vitest run lib/seed/validate.test.ts`, exit 1

```
⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  lib/seed/validate.test.ts [ lib/seed/validate.test.ts ]
Error: Cannot find package '@/lib/seed/validate' imported from /home/joj/work/apply/fde/people-hub/lib/seed/validate.test.ts
 ❯ lib/seed/validate.test.ts:3:1
      1| import { describe, expect, it } from "vitest";
      2| import { generateCompany, type Company, type EmployeeRow } from "@/lib…
      3| import { validateCompany } from "@/lib/seed/validate";
       | ^
      4|
      5| // validateCompany returns a list of problems, empty when all is well …
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
 Test Files  1 failed (1)
      Tests  no tests
   Start at  01:12:46
   Duration  104ms (worker 96%, environment 4%)
```

**Why:** `lib/seed/validate` does not exist yet. No test in the file runs.

Whole suite, `npx vitest run`:

```
 Test Files  2 failed | 9 passed (11)
      Tests  58 failed | 334 passed (392)
```

**Do the breaks really run?** I ran a scratchpad copy of the T038 file against a stub
`validateCompany` that returns `[]`: 12 of 12 failed, on `expected 0 to be greater than 0`
(the nine shown in the trimmed output; none a `TypeError`). So each test's setup works on the
generated company. The stub never entered the repo.

## 4. What T038 tests

12 tests: duplicate email in another letter case; reporting loop; Sara removed from the sign-in
list; `demo_login_order` on an Exited person; Meera with 11 reports; two overlapping requests for
one person; a request decided by the person who asked; approved days with an allowance of 0; and a
field named `salary`, `aadhaar_number`, `pan_number` or `passport_number`.

Each test first checks that the unbroken company has no problems, then breaks it and expects at
least one. It does not check the wording or shape of a problem, which no document fixes. A break
can trip more than one rule (an Exited person with a sign-in order also makes seven sign-in users).

## 5. Questions

1. **Which field names are banned (for the planner, before T039)?** FR-020 and `data-model.md` say
   no salary and no government ID numbers but name no fields. I chose `salary`, `aadhaar_number`,
   `pan_number` and `passport_number`. T039 must refuse at least these, or the tests need changing.
2. **Should T038 and T039 be `[Rule]`?** `validateCompany` checks loops, overlaps and allowances.
   I read `AGENTS.md`'s list as the domain rules module, not the seed's self-check, and wrote T038
   on Sonnet. Please confirm.
3. **For the planner to confirm (T032):** following the contract's plain "Yes", the tests allow an
   HR Admin to edit or exit their own record, and to complete an `hr` or `it` task where they are
   the new hire.

## 6. Deviations from the task text

- T032: small changes to existing test code with the same behaviour (the `section.view` table moved
  to file level, `user()` takes an optional `managerId`, the user id became a constant).
- T032: a few extra contract-derived cases: self-approval where the request names the user as
  manager; no other manager may approve the no-manager request; extra rule 4 refusals.
- T038: the "unbroken company has no problems" check inside each test overlaps the size 150 test
  that T039 adds.
- Otherwise none.

## 7. Parking-lot ideas

None added.
