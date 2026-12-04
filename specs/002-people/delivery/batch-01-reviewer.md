VERDICT: PASS

TEST-FIRST: FAILS FOR THE RIGHT REASON (T003→T004, T005→T006, T066→T067; I re-ran all three myself, see section 3)

# Batch 01: reviewer report (002-people)

Tasks: T001, T002, T003, T004, T005, T006, T066, T067. Reviewer: Opus 5.5.

**Where this report is.** The brief asked for `specs/001-foundation/delivery/batch-01-reviewer.md`.
But the same brief says 002 reports go under `specs/002-people/delivery/`, and tells me not to
open `specs/001-foundation/delivery/`. The builder report it named under 001 was in fact at
`specs/002-people/delivery/batch-01-builder.md`. My role file only lets me write
`specs/<feature>/delivery/batch-NN-reviewer*.md`, and writing to the 001 path could overwrite 001's
own batch-01 review. So this report is at `specs/002-people/delivery/batch-01-reviewer.md`.

## 1. What I checked

- Uncommitted changes only: `git status --short` and `git diff`. I read every new file in full
  (`components/people/text.ts`, `components/people/text.test.ts`, `tests/target-source.test.ts`).
  Not opened: `.delivery/`, `specs/001-foundation/delivery/` and `.env*.local`.
- Compared against: tasks.md (T001–T006, T066, T067), `contracts/permissions.md`,
  `contracts/routes.md`, `contracts/changes.md` §3 and §5, data-model.md (message keys),
  research.md §2, the constitution (II, III, IV, VIII) and AGENTS.md.
- `npm test` (this runs `tsc --noEmit` and then vitest): **18 files, 639 passed, 2 skipped, exit 0.**
  The 2 skipped tests are the id-parameter checks for `lib/data/people.ts` and
  `lib/data/people-changes.ts`. Those files don't exist yet. This is expected.
- `npm run lint`: **clean, exit 0.**
- I did not run `npm run build`, `db:check` or `db:seed`. The builder reports all three passed in
  T001. This batch changes no migration and writes nothing to the database.
- [Rule] tasks on Opus: the builder report (section 1) says T003/T004, T005/T006 and T066/T067 each
  ran in a fresh Opus subagent, one pair at a time, and that the builder (Sonnet) did only T001 and
  T002, which are not [Rule] tasks. I can't check which model ran beyond that report. This meets
  AGENTS.md "Models".

## 2. Per task

| Task | Result | Notes |
|---|---|---|
| T001 | OK | Every check passed. 001's T008 is not ticked. It's an owner task, and the builder recorded it as a deviation without touching 001's files. That is for the coordinator or owner to settle. It isn't a defect in this batch. |
| T002 | OK | I checked every string against `contracts/routes.md` and found no differences: labels, the six screens, the four notices, all 23 messages, singular and plural forms, and both names in `manager_loop`. `formatDate` uses the exact `Intl.DateTimeFormat` options the task gives and parses the date as UTC. The file has no `"use client"` and imports only a type from `lib/types`. The test covers the three cases the task names. The 23 keys match data-model.md's 20 field keys plus `exited_read_only`, `not_found` and `no_access` from routes.md. |
| T003 | OK | `ACTIONS` gains the five names in the given order, after `employee.exit`, and nothing else changed. The table has every role against every relation (self, direct, indirect, someone else, or none for `list`), and the values match the contract's "New actions" table. Every named case under "Required tests" is present: Employee or Manager asking for another person's phone; HR anyone's phone; anyone their own; Manager's own team, a direct report's team, their manager's team, an unrelated team; Employee any team, self included; HR any team; `edit_own_contact` self and others for all three roles, plus a Manager's direct report; `employee.view` of an Exited target; and an Exited user for all five actions. |
| T004 | OK | The order of checks is kept (Exited, then unknown action, then the rule). "Self" and "direct report" use the existing `isSelf`/`isDirectReport` and look nothing up. `employee.view_team_today` gives HR yes, a Manager yes only for self, and an Employee no. `employee.edit_own_contact` shares the self-only body with `leave.apply`. `leave.apply`'s behaviour is unchanged and its 001 rows still pass. |
| T005 | OK | All five required cases are present. The non-UUID case is split into five inputs, including a quote-injection string. The mock is added to the hoisted `mocks` and to the `vi.mock` factory, as the task says. `beforeEach` calls `vi.resetAllMocks()`, so the "not called" checks are not affected by earlier tests. |
| T006 | OK | `getEmployeeFacts` makes one primary-key query with a parameter and returns `{ id, managerId }` or null, with no grant. The comment names four no-grant functions, which matches research.md §2 lines 53–57. `employeeTarget` calls `requireUser()` first, then `UUID_PATTERN` from `@/lib/domain/sign-in` (no new pattern), then the lookup, and never calls `can()`. `authorize`, `requireUser`, `getCurrentUser`, `assertGrant`, `issuedGrants` and `Grant` were left alone in this step. |
| T066 | OK | Every "Grants carry their target → Required tests" case is present: the target equals what was passed (none, section and employee); the grant and its target are frozen (three writes throw `TypeError` and the values stay the same); a change to the caller's object doesn't reach the grant; and `grantedEmployeeId` gives the right id, refuses another action, refuses `none`/`section` (and `leave_request`), refuses a forged grant and refuses a copied grant. The test also covers Sara's grant on herself. `expectNoId` first checks that the function exists, so a missing function can't pass as a refusal. The type-test has `target` in `Pick`, in `forged`, and a `@ts-expect-error` for assigning it. The coverage test skips exactly the two named files and test files. |
| T067 | OK | `Grant` gains `readonly target: Target`. The frozen copy is made inside the same `Object.freeze` call, and `issuedGrants.add` is kept. `grantedEmployeeId` calls `assertGrant` first and then requires kind `employee`. `authorize()`'s arguments and result shape don't change. Every 001 guard test is unchanged: the only lines removed from `guard.test.ts` are the two import lines, which now import more names. |

## 3. Test-first, re-run by me

The builder's evidence is in their report, section 3. I re-ran it myself. I built a scratch copy
from `git archive HEAD`, added the batch's test files, put back the HEAD version of the code under
test, ran it, then deleted the copy. I made no change to the working tree.

- **T003 (can() as at HEAD):** `48 failed | 399 passed`, every failure being
  `AssertionError: expected false to be true`. My count of the contract's "yes" rows and named
  "yes" cases is 29 + 19 = 48. That matches. Right reason: there's no rule yet, so the default "no"
  answers. The new "no" rows and all of 001's rows pass.
- **T005 + T066 (guard.ts as at HEAD, new `employees.ts` and `permissions.ts`):** `tsc` fails only on
  `employeeTarget`/`grantedEmployeeId` not being exported and on `target` missing from `Grant`.
  Vitest shows `23 failed | 23 passed`. The 23 failures are the 9 `employeeTarget` tests
  (`TypeError: employeeTarget is not a function`) and the 14 grant-target tests (`expected undefined
  to deeply equal …`, `expected undefined to be type of 'function'`, or `employeeTarget is not a
  function` in the setup helper). The 23 that pass are 001's guard tests. Right reason: the code
  under test is missing. None of the failures comes from a typo, a bad import path, a broken mock
  or a type error inside the tests.
- **Coverage test:** I added a hand-made `lib/data/zz-bad.ts` and a `lib/data/people.ts` with
  `getProfile(grant, employeeId)`. Both checks failed and named the file and the function. Neither
  file exists in the repo.

## 4. Findings

No blocker or major findings.

1. **minor, T066**, `tests/target-source.test.ts:116` (`it.skipIf(!existsSync(...))`). Contract
   `changes.md` §5: "It also reads `lib/data/people.ts` and `lib/data/people-changes.ts` and fails
   if any exported function has a parameter named `employeeId` or `managerId`." Skipping while the
   files don't exist is right for now. But if T022 or T033 gives either file a different name, the
   check stays skipped for good, and the test still shows green apart from the skip. Fix (for the
   planner to place, not in this batch): once T022 and T033 are done, the check should fail if the
   file is missing. That could be a line in T022/T033, or a T060 review point. Builder's question 2
   (destructured `{ employeeId }`) is in the same area. The contract text ("has no employee id
   parameter") arguably covers it. The planner should rule on both together.

## 5. Notes for the coordinator (not findings)

- **Question 1 (B1).** `employeeTarget` returns the id as typed (`lib/auth/guard.ts:70`), as the
  contract said when the batch began. The working tree now has the planner's uncommitted B1
  amendment to `contracts/changes.md` §5 (return `facts.id`, plus an upper-case test). That
  amendment isn't part of this batch, and I didn't review it as such. As decided, batch 02 should
  apply it test-first. It's a [Rule] change in `guard.ts`, so it runs on Opus.
- **Builder questions 3 and 4** need planner answers before T019 and before T039/T043/T046/T050:
  - Q3: whether T019 also switches `text.ts` to import `MessageKey`. Otherwise the 23-key union is
    defined in two places and could drift.
  - Q4: what `names.first` holds for `already_exited` (the first name) and `exited_read_only` (the
    full name). `text.ts` documents this at lines 196–202, but the contract only fixes it for
    `manager_loop` and the two "has reports" messages.
- **Builder deviations 2, 3 and 5** (a few extra guard and permission tests, and a slightly wider
  coverage matcher) stay within the functions these tasks build, and each closes a real gap. I
  accept them. Deviation 4 (two comments) is fine.
- `specs/001-foundation/delivery/log.md` is modified. The builder says these are the coordinator's
  lines. I didn't open it, as instructed.
