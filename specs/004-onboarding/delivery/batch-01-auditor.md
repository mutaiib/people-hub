VERDICT: IN SCOPE

# Audit: 004-onboarding batch 01, finished state (T001 not ticked; T003-T006 with E1)

2026-12-04. Branch `feature/004-onboarding`, HEAD `933a9f5`, uncommitted changes only. This replaces
my earlier verdict on the partial state. `.delivery/` and `.env*.local` were not opened. In the
delivery folders I read only the batch 01 builder report (not `e1-planner.md` or the reviewer file).

**One point needs a ruling before commit: the Exited rule is not "as 003 built it" (finding 1).**

## What I ran

- `npm test` (database variables unset): 1752 passed, 1 skipped. `npm run lint`: clean.
- Before E1's code landed I had run the same tests and seen the one expected failure (the
  task-target check on `lib/domain/permissions.ts`: 1 failed, 1751 passed).
- Not run: `build`, `db:check`, `db:seed`.

## Scope and process

- Code: `lib/types.ts`, `lib/domain/permissions.ts`, `lib/auth/guard.ts`, the new
  `lib/data/onboarding-facts.ts`, a comment in `lib/data/employees.ts`, and three test files. No
  page, action, migration, script or package change. Nothing after T006.
- Spec changes: E1 in `contracts/permissions.md` and in the T005 and T006 text. The builder says
  these are the planner's. Ticks: T003 to T006. T001 stays open.
- Test-first on Opus: the reported failing runs add up (26 failed of 1717; 32 of 1753; E1 1 of
  1753) and fit today's totals. I saw only the E1 one myself. Opus use rests on the report.

## Checks

| Check | Result |
|---|---|
| E1 | `OnboardingTaskTarget` is exported from `lib/types.ts`; `canCompleteTask`'s parameter takes it. Same type as before, so no behaviour change. No file is skipped by the check and no test changed for E1 |
| `can()`: case 4 and the six new actions | Match `contracts/permissions.md`. Cases 1 to 3 and the order of checks unchanged. 24 actions |
| Earlier tests | No expected answer changed. Only a `taskId` and a "no manager" relation added to old helpers |
| `onboardingTaskTarget` | `requireUser`, then the UUID test, then one read; ids as stored; never calls `can()` |
| `grantedTaskId` | Calls `assertGrant` first, checks the kind, returns the id from the frozen grant target |
| The three filters | Build the target in the guard, call `can()` with the right action, keep order |
| Real grants | All from `authorize()`. The one cast is the forged-grant test. Forged and copied grants are refused |
| Required guard tests | All listed cases are present, including the upper-case id and the Exited `employeeTarget` case |
| `getOnboardingTaskFacts` | One query, template rows excluded, imported only by the guard |
| Guard functions that must not change | Unchanged: the diff only adds |
| `target-source` | New check and three `taskId` self-tests; `PER_PERSON_FILES` unchanged, as T005 says |

## Finding 1: the Exited rule is based on how 003 no longer works (needs a ruling)

- T006, `contracts/permissions.md` ("Exited people", line 95) and `research.md` (line 57) say
  `onboardingTaskTarget` keeps the manager of an Exited new hire, "as `leaveRequestTarget()` does".
- That is not true now. 003 amendment C3 (T061a, on this branch) makes `leaveRequestTarget` return
  `managerId: null` for an Exited requester. The 004 sync (`a32954f`) was committed before that
  code was merged here, and E1 does not touch the point.
- The builder followed the task text, so the code matches the 004 docs. The new comment in
  `onboardingTaskTarget` (`lib/auth/guard.ts`) states something false.
- Effect: a former Manager who knows the id of a `manager` task of an Exited new hire passes the
  guard on "Mark as done" and would get "<first name> has left the company…", not "You don't have
  access to this". The rule still refuses, so nothing is saved (that rule and action are not built
  yet). `onboarding.view` already refuses the same person, and C3 closed this kind of gap for
  leave.
- To follow 003: change the docs first (contract, research, a task), then `[Rule]` code and a test
  on Opus: the facts read the status, the target gets `managerId: null`, no new field. An HR Admin
  would then pass by case 4 and still be refused by the rule. To keep today's design: record why,
  and correct the sentence in the docs and the comment.

## For the coordinator (none changes the verdict)

1. **T001 stays open**: `db:seed` was not run because the database also serves the live site.
   Decide who runs it and when. `build` and the `db:check` lines rest on the report.
2. E1's contract line says any other file that needs the type imports it by name.
   `onboardingTaskTarget` in `lib/auth/guard.ts` still writes the `Extract<…>` out. The T006 text
   asked only for the `permissions.ts` change, and the builder parked it. Same type either way.
3. Small: the comment in `lib/data/leave-facts.ts` still says "the other four are listed" in
   `employees.ts`; that list now names six.
4. `specs/003-leave/delivery/log.md` is also uncommitted. The builder says it was there before
   this batch; keep it out of the batch commit unless meant.
