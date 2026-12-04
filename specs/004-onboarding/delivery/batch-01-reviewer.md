VERDICT: PASS

# Batch 01 review: 004-onboarding T001 (not ticked), T003 to T006 with E1

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/004-onboarding`. This replaces my earlier review,
which was made on the blocked state (FAIL: `npm test` red, E1 not applied). I reviewed the
finished, uncommitted code:
- `lib/types.ts`, `lib/domain/permissions.ts` and its test;
- `lib/auth/guard.ts` and its test;
- the new `lib/data/onboarding-facts.ts`;
- the comment in `lib/data/employees.ts`;
- `tests/target-source.test.ts`.

I read them against `contracts/permissions.md` (with the E1 bullet), the task texts, `spec.md`,
003's built guard (amendment C3) and the builder report, including its E1 section. I did not read
the rest of `specs/004-onboarding/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| T003 red: HEAD plus the new `lib/types.ts` and `permissions.test.ts`, in a separate worktree (removed) | 26 failed, 570 passed. Only the new "yes" rows and named cases failed. Every 001 to 003 row passed |
| T004 green: the same, plus `permissions.ts` | 596 passed |
| T005 red: the same, plus the new `guard.test.ts` and `target-source.test.ts` | 32 failed, 109 passed: 31 new guard tests and the text check, as the report says |
| E1 red, then green | Before E1 the text check failed on `lib/domain/permissions.ts`. I saw it in my first review, and the builder's E1 section shows it. Now it passes |
| `npm test` now | 38 files pass, 1 skipped. 1752 tests pass |
| `npm run lint` | exit 0 |
| `npm run build` | Not run by me. The builder reports exit 0 |
| `kind: "onboarding_task"` outside `guard.ts` and `types.ts` | Only in test files, which the check skips by design |

## E1: `OnboardingTaskTarget`

- `lib/types.ts` exports `type OnboardingTaskTarget = Extract<Target, { kind: "onboarding_task" }>`,
  as the contract's E1 bullet says.
- `canCompleteTask`'s `task` parameter now uses it. The only other change in `permissions.ts` for
  E1 is the import line.
- The text check stays strict: it skips no other file, and no test changed.
- It is a type-only change, so `can()` behaves the same. The 596 permission tests confirm it.
- The report says a fresh Opus subagent did it.

## T003 and T004 (`can()`)

These are unchanged since my first review, where they passed:
- The six actions are in the contract's order, which makes 24.
- `taskId` is on the task target.
- Each new rule checks its target kind first, and the answers match the "New actions" table.
- The order of checks is kept (Exited, then unknown action, then the rule), so an Exited user gets
  no for all six.
- `canCompleteTask` case 4 is HR Admin, owner `manager`, `managerId === null`, with no "never
  self". It comes after cases 1 to 3, which are unchanged.
- Every named case in "Required tests" is there.

## T005 and T006 (the guard)

- **`onboardingTaskTarget`** runs in this order:
  1. `requireUser()`;
  2. `UUID_PATTERN`, before any lookup;
  3. `getOnboardingTaskFacts`;
  4. the target, built only from the facts.

  So the ids are as stored (the upper-case test pins it). A template row gives null. It never
  calls `can()`.
- **Ids from the grant.** `grantedTaskId` calls `assertGrant` first, refuses any target that is
  not a task, and returns `grant.target.taskId`. That id came from the facts, never from typed
  text.
- **Real grants.** Every grant in the new tests comes from `authorize()`: the right action,
  another action, and `employee`, `leave_request` and `none` targets. The one cast object is the
  forged-grant test, which proves it is refused. A `{ ...grant }` copy is refused too.
- **The three filters** are pure, keep the order, build their targets inside `guard.ts`, and ask
  `can()` with the action the contract names. The tests cover:
  - Kabir: his own `new_hire` tasks;
  - Arjun: Kabir's `manager` tasks;
  - Priya: `hr` and `it` tasks, and the manager tasks of a new hire with no manager;
  - an Exited user: nothing;
  - the role rows of `filterNewHires` and `filterOffWeek`.
- **`getOnboardingTaskFacts`** is one query with no grant, joined to the new hire, `and
  t.employee_id is not null`. Its comment says it is the sixth grant-free read. Only `guard.ts`
  imports it, and `employees.ts` now lists six.
- **`target-source.test.ts`**:
  - It has the `onboarding_task` text check, in any quote style.
  - It adds `taskId` to `ID_PARAMETERS`.
  - It has three scanner self-tests, which failed first.
  - The four data files are rightly not added yet.
  - The `zz-bad.ts` proof was run, and the file is gone.
- **Nothing listed as "do not change" has a diff**: `authorize`, `requireUser`, `assertGrant`,
  `employeeTarget`, `grantedEmployeeId`, `leaveRequestTarget`, `grantedLeaveRequestId` and
  `filterDecidable`.

## The Exited rule, against 003 as built

- **`onboarding.view`** behaves as 003 built it. 003's `employeeTarget()` gives an Exited person
  `managerId: null`. So their former Manager is refused, and an HR Admin is allowed. A new guard
  test pins this, and shows that the status is what decides.
- **`onboardingTaskTarget()`** does not do the same. It keeps `manager_id` as stored for an
  Exited new hire, which is what 004's contract asks for. But the reason the contract, T006,
  research.md (line 57) and the new code comment give is "as 003's `leaveRequestTarget()` does".
  That is no longer true. Since 003 amendment C3 (T061a), `leaveRequestTarget()` nulls the
  manager for an Exited requester. That code sits about ten lines above the new function.
- So, as built, a former Manager who posts "Mark as done" for an Exited new hire's `manager` task
  passes the guard (case 3). The rule then refuses it with `hire_exited`. Nothing is saved.
  Under 003's rule they would be stopped at the guard.

This matches the 004 contract, so it is not a builder fault, and it is not a hole: no write can
happen, and the former Manager can't open the checklist. But the two phases now treat an Exited
person differently, on a reason that is false. The spec says "An Exited person is no one's direct
report (phase 2), so their former manager can no longer open the checklist", and that sentence
leans toward 003's way. See F1.

## Findings

No HIGH findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | MEDIUM (doc and comment; planner ruling needed before T017) | `contracts/permissions.md` "Exited people" (line 95); `research.md` line 57; T006 text; the comment in `onboardingTaskTarget` (`lib/auth/guard.ts`) | All four justify keeping the manager by pointing at 003's `leaveRequestTarget()`, which since C3 does the opposite. My first review raised this, and it is still open: E1 did not touch it | The planner chooses: **(a) follow C3**. Null the manager for an Exited new hire in `onboardingTaskTarget`, `[Rule]` and test-first. Note that case 4 then lets an HR Admin pass the guard for that hire's `manager` task, still refused by `hire_exited`. Or **(b) keep it as built**, and rewrite the reason in the four places without the claim about 003. Either way the code comment changes. This must be settled before T017 builds `completeTask` and its `hire_exited` path |
| F2 | LOW (process) | T001 | Still not ticked: `npm run db:seed` has not run on the shared database. Every other check passed | The coordinator says when and who, then ticks T001 |
| F3 | NIT | `onboardingTaskTarget` return type | It still writes `Extract<Target, { kind: "onboarding_task" }>` instead of the new `OnboardingTaskTarget`. This is allowed in `guard.ts`. The builder parked it | Optional, with F1's comment change |
| F4 | NIT | `permissions.test.ts` | An old heading still says "rule 4: otherwise". Parked | Optional |

## Note for the coordinator

T003 to T006 are ready to commit. Keep `contracts/permissions.md`, `e1-planner.md` and the other
delivery files to whichever commit you planned for docs. Send F1 to the planner. Its answer
decides whether a small `[Rule]` follow-up is needed in the guard before T017.
