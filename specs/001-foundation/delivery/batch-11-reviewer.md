VERDICT: PASS
TEST-FIRST: FAILS FOR THE RIGHT REASON

# Batch 11 review: T032 ([Rule], test), T038 (test)

Scope: uncommitted changes only. These are `lib/domain/permissions.test.ts` (modified), `lib/seed/validate.test.ts` (new) and two ticks in `specs/001-foundation/tasks.md`. I read both test files in full. `lib/domain/permissions.ts` is unchanged, and `lib/seed/validate.ts` does not exist. I did not open `.delivery/`, `.env*.local` or the other files in `delivery/`, only the builder report I was pointed to.

## What I ran

- `npm test`: exit 1. tsc stops on exactly one error: `lib/seed/validate.test.ts(3,33): TS2307 Cannot find module '@/lib/seed/validate'`. There is no other type error, so the T032 file type-checks.
- `npx vitest run`: 2 files fail, 9 pass. 58 tests fail and 334 pass, out of 392. `validate.test.ts` fails on `Cannot find package '@/lib/seed/validate'`.
- `permissions.test.ts` with the JSON reporter: 318 tests, 58 fail. All 58 have the same first line, `AssertionError: expected false to be true`. None fails on an import, a type, a mock or a typo.
- `npx eslint`: clean.

## Test-first gate

- **T032: the right reason.** Each of the 58 failures expects "yes" where `can()` still returns `false` for every action except `section.view` (`permissions.ts`, `default: return false`, "arrive with T033"). The 125 tests from before still pass.
- **T038: the right reason.** The only failure is the missing module that T039 creates. The builder ran each test against a stub `validateCompany` that returns `[]`, and all 12 failed on their assertion with no TypeError. So each break runs on a real generated company.
- **Can T032 be met at all, and does it catch mistakes?** I wrote my own `can()` in a scratchpad copy of bc62033, using only contracts/permissions.md. The repo was not touched: `git diff lib/domain/permissions.ts` is empty. Against it, **all 318 tests pass**, so no two rows disagree and every row matches the contract. Four wrong versions of it are each caught:

  | Wrong version | Tests that fail |
  |---|---|
  | Self-approval check removed | 10 |
  | A manager may approve anyone | 9 |
  | `onboarding.complete_task` rule 3 drops the role check | 2 |
  | `leave.view` lets any role see their direct reports | 1 |

## T032 against the task text (tasks.md:125) and the contract

- The Actions table is one `it.each` data table. It has a row for each action, role and relation (self, direct report, indirect report, someone else, none) with the expected answer. `onboarding.complete_task` also takes the task owner. Every answer matches contracts/permissions.md. I checked each block, and the reference `can()` above confirms it.
- All the named cases from "Required tests" are there:
  - a manager and a non-report;
  - a manager and an indirect report;
  - an employee and someone else's balances;
  - self-approval as HR Admin, Manager and Employee;
  - an Exited user of each role, for every action in `ACTIONS` and every target the tables use;
  - the manager with no manager: may approve a direct report, may not approve their own request, an HR Admin may;
  - the 4 `onboarding.complete_task` rules.

  "Unknown action" and "onboarding Employee sees onboarding" were already there and still pass.
- The completeness test covers every action in `ACTIONS` × every role, including `section.view` through `SECTION_VIEW_TABLE`. The builder says that removing a row makes it fail. Its design makes this plain to see.

### The deviations are allowed

- **The refactor of existing test code** has the same behaviour, and the completeness and Exited tests need it:
  - The section table moved from inside the `describe` to file level as `SECTION_VIEW_TABLE`, because the completeness test must read it for `section.view` ("for every action in `ACTIONS`").
  - `user()` gained `managerId`, defaulting to `null`, which was the old hard-coded value.
  - The id became the constant `ME`.

  The diff shows the 24 section rows unchanged, and the old tests pass. This is not a "while I'm here" change (`_common.md`). It is the smallest change that lets the task's own completeness test exist.
- **The extra cases** all come from the contract, stay inside the task's own file, and test nothing the contract does not say:
  - self-approval where the request names the user as manager: contract Notes, "refused before the role is checked", repeated in T033;
  - no other manager may approve a request with no manager: Notes, "No manager matches it";
  - extra rule 4 refusals: "Otherwise → no".

  The task says "add every named case". It does not cap the count.

## T038 against the task text (tasks.md:142)

- All 9 breaks are there. The banned-field test runs once for each of 4 names, so there are 12 tests. Each starts from `generateCompany({ size: 150 })` and asserts the starting company is clean (`toEqual([])`), so a problem afterwards comes from the break.
- I generated the same company in a throwaway script to check each break does what it claims:
  - Meera has 12 reports, and the test moves one to Vikram, which leaves her 11.
  - The 2 pending requests used belong to Sara and Isha.
  - The approved paid request is Arjun's, decided by Vikram.
  - The 3 Exited people have no sign-in order.
  - Vikram is the only person with no manager.
- One thing for later, not a finding: each test only asserts `problems.length > 0`, which is what the task asks ("Each must produce a problem"). A break that trips two rules, such as an Exited person with a sign-in order also making seven sign-in users, could pass even if one rule were missing. The builder points this out (report §4).

## Builder questions (none blocks this batch)

1. **Banned field names** (`salary`, `aadhaar_number`, `pan_number`, `passport_number`): no document names fields. spec.md FR-020, data-model.md:54 and contracts/seed.md:34,51 say only "salary or government ID numbers". The choice is reasonable. The planner should confirm it before T039, because T039 must refuse at least these 4.
2. **Should T038 and T039 be `[Rule]`?** As written, no. tasks.md:214 lists the `[Rule]` tasks, and T038 and T039 are not on it. AGENTS.md ties `[Rule]` to "the domain rules module", and `validateCompany` lives in `lib/seed/`. The planner may still want T039 to reuse the domain module's overlap and loop functions instead of writing them again. That is a T039 design point.
3. **An HR Admin editing or exiting their own record, or completing their own `hr` or `it` task**: the tests follow the contract's plain "Yes" for HR Admin and rule 2, which has no "never self". That is correct for the contract as written. Whether the PRD wants an exception is a planner or owner question, not a test defect.

## [Rule] check

The builder report (§1) says T032 was done by an Opus subagent. T038 has no `[Rule]` tag (tasks.md:142, :214), so Sonnet was allowed.
