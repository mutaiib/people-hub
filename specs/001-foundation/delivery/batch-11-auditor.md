VERDICT: IN SCOPE

# Batch 11: auditor report (T032 `[Rule]`, T038)

Date: 2026-12-04. Scope and process only, not code quality. Expected red: I did not run tests or lint.

## Out-of-scope items

None.

## Changes checked

| Change | Task |
|---|---|
| `lib/domain/permissions.test.ts` (modified) | T032 |
| `lib/seed/validate.test.ts` (new, read in full) | T038 |
| `specs/001-foundation/tasks.md`: T032 and T038 ticked, no other change | batch |

`git status` (leaving out the ignored paths) shows only these three files.

## T032 deviations: allowed

### Refactor of existing test code
- `lib/domain/permissions.test.ts:50-75`: the `section.view` table moved to file level. The 24 rows
  are the same. Needed: T032's completeness and Exited tests cover every action in `ACTIONS`,
  including `section.view`, so they must read this table.
- `lib/domain/permissions.test.ts:28-44`: the user id became `ME`, and `user()` takes an optional
  `managerId` that defaults to `null` as before. Needed: T032's relations (self, direct report,
  indirect report, someone else) need fixed ids and a user with or without a manager.
- Both are in the file T032 says to extend, serve T032, and remove no existing test. So they are not
  the "while I'm here" refactors that `_common.md` bans.

### Extra contract-derived cases
T032 asks for failing tests for the other 11 actions in `contracts/permissions.md`. Its named cases
are a minimum. Each extra traces to the contract:

| Lines | Case | Contract source |
|---|---|---|
| 456-465 | Self-approval where the request names the user as manager | Notes: self-approval is refused before the role is checked |
| 518-521 | No other manager may approve the no-manager request | Notes: only an HR Admin can decide it |
| 577-593 | Extra rule 4 refusals | `onboarding.complete_task` rule 4 |
| 548-557, 568-574 | Refusals beside rules 2 and 3 (not listed by the builder) | rules 2 to 4; Notes: role decides, not the tree |
| 418-425 | Employee may view their own balances (not listed by the builder) | `leave.view`: Employee, Self |

The reject and view variants in the non-report and indirect-report groups fall under the same rule.

## T038
- The nine breaks in the task text each have a test. "A field named like salary or a government ID"
  is four rows (`salary`, `aadhaar_number`, `pan_number`, `passport_number`).
- The "valid company has no problems" check in each test (line 14) follows from "returns a list of
  problems (empty when all is well). Start from a valid generated company".
- The helpers are local to the file. Nothing is exported.

## Process
- Ticks match the batch.
- No spec, plan or contract edits.
- No new commit: HEAD is still `bc62033`.
- No change to `package.json`, so no new dependency. No new route, table, column or screen text.
- No `NEXT_PUBLIC_*` in the changes.
- Nothing from a later task: `lib/domain/permissions.ts` is unchanged (T033) and
  `lib/seed/validate.ts` does not exist (T039).
- `tasks.md` tags only T032 as `[Rule]`, and T038 is not on its `[Rule]` list. I could not check
  from the diff which model did each task; the builder reports Opus for T032.

## Notes (not scope findings)
- Builder questions 1 to 3 (banned field names, `[Rule]` for T038 and T039, HR Admin acting on their
  own record) are still open for the coordinator to route.

## Not checked
- `.delivery/`, `.env*.local` and `specs/001-foundation/delivery/` as changes (ignored, as told).
  From that folder I read only the builder report.
- My first `git diff` also named `delivery/log.md` and was refused by the permission classifier. I
  reran it on the two in-scope files only and did not see the log's changes.
