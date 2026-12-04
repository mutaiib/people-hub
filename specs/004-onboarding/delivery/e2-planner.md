# Amendment E2 (planner): Exited new hire's task target; "Approve" error on Home

Docs only. No code changed. Nothing committed.

## Rulings

Coordinator, `delivery/log.md`, last line (batch 06 and 07 questions):

- **Q2**: `onboardingTaskTarget` follows `leaveRequestTarget()` as built in 003 (C3). An Exited
  new hire has no manager in the target.
- **Q3**: the contract follows the code. An unexpected error from "Approve" on Home shows inside
  that Home part.

## What changed

| File | Change |
|---|---|
| `contracts/permissions.md`, "Exited people" | The bullet that said the manager is kept is replaced. `getOnboardingTaskFacts` also returns `hireStatus`. `onboardingTaskTarget()` returns `managerId: null` when it is `exited`. The target keeps its five fields. `can()` does not change. A former Manager is refused the page and the action (`no_access`, no name shown), like anyone without the right. |
| `contracts/permissions.md`, `onboardingTaskTarget` steps 3 and 4 | The facts gain `hireStatus`. Step 4 says when `managerId` is null. |
| `contracts/permissions.md`, "Required tests" | New block `describe("onboardingTaskTarget (Exited people)")` with six named tests (below). |
| `contracts/routes.md`, "Actions" | "Something unexpected" is now two lines. "Mark as done": the page's error screen, as before. "Approve" on Home: inside "Waiting for your approval", "Something went wrong" and "Try again"; the other parts stay. Not the phase 1 screen. |
| `contracts/routes.md`, "Actions" and "Error screens" | One note each: the former Manager's post gets `no_access`; the part's boundary also catches the "Approve" error. |
| `contracts/changes.md`, `research.md` 2, `plan.md` | The facts shape and the three lines that repeated the old claim about `leaveRequestTarget()`. |
| `tasks.md` | New task **T042a** `[Rule]`. T043 needs it. Updated: the Polish order, the `[Rule]` list, the test-first note, FR-030 and FR-032 coverage, the note on changed earlier code. T006 (ticked) gets a pointer to T042a; its text is otherwise as built. |
| `delivery/batch-plan.md` | Batch 08 starts with T042a. 46 tasks, 18 `[Rule]`. |

## The new guard tests (`lib/auth/guard.test.ts`)

1. "returns managerId null for a task of an Exited new hire who still has a manager"
2. "returns the manager's id for a task of a new hire who is %s, as before" (`onboarding`, `active`)
3. "refuses Arjun onboarding.complete_task of his Exited former report's task"
4. "allows Arjun the same task while the new hire is Onboarding, so the status decided it"
5. "allows Priya onboarding.complete_task of the Exited new hire's %s task (the rule refuses it
   later, not the guard)" (`hr`, `it`, `manager`)
6. "refuses Priya the Exited new hire's new_hire task, as before"

Tests 1 and 3, and the `manager` case of 5, must fail before the code. The rest pass already.

## For the builder (batch 08, before T043)

- T042a is `[Rule]`: Opus subagent, test first, failing output in the report.
- The code is small: one more column in `lib/data/onboarding-facts.ts`, one line in
  `onboardingTaskTarget`, three comments. Nothing else changes.
- The number is T042a, not T040a: it runs after T042 and before T043, and ids follow run order
  (as 003's T061a did).
- It is one task with its test inside, as 003's T061a was.

## One effect to know about

An HR Admin now passes the guard for an Exited new hire's `manager` task, even when that hire
had another manager. The target has no manager, and the rule "HR may mark the Manager task of a
new hire with no manager" then says yes. The rule still refuses it (`hire_exited`), nothing is
saved, and an HR Admin may open that checklist anyway. Test 5 pins it. 003 has the same shape.

## `/speckit-analyze` (scope: E2)

No CRITICAL, HIGH or MEDIUM finding. 46 tasks, 18 `[Rule]`. T042a is tagged `[Rule]`, names its
files and its "done". FR-030 and FR-032 name it. No old wording is left in `spec.md`, `plan.md`,
`research.md`, `quickstart.md` or the contracts.

| ID | Severity | Where | Finding | Advice |
|---|---|---|---|---|
| I1 | LOW | `tasks.md` header, T042a | The header says every `[Rule]` code task has its own test task before it. T042a holds both | Accepted: noted under "Test-first pairs", same as 003's T061a |
| I2 | LOW | spec FR-031, permissions "Exited people" | The effect above: "no manager" now also means "Exited" for the guard | Accepted: the rule refuses; pinned by test 5 |
| I3 | LOW | `quickstart.md`, "Arjun again" | No browser box for the former Manager's action | None needed: the page is refused, so there is no button. The proof is the test |
| I4 | LOW | `delivery/batch-plan.md` line 5 | Still says 45 tasks and 17 `[Rule]`; the E2 note below the table gives the new counts | Leave |

## Not done

- No line added to `delivery/log.md`. The coordinator keeps the log.
- Q4 (T039 browser proofs and T042's SC-006 count run in T043) is not written into `tasks.md`.
  It was not part of this amendment.
- The optional commit hooks of analyze were not run.
