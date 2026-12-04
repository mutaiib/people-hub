# Batch plan: 003-leave

**Who**: planner (Fable) | **When**: 2026-12-04 | **Proposal for the coordinator. Not committed.**

67 tasks (66, and T061a added by amendment C3). 35 are `[Rule]` (Opus, test-first, small batches). 32 are not (Sonnet, up to about 12 a
batch). This follows the process decision in the 002 log (2026-12-04 11:2x).

## Rules for every batch

- `[Rule]` batches hold whole test-first pairs: the test task, its failing output in the report,
  then the code task. Never split a pair across batches.
- Every batch ends with `npm test`, `npm run lint` and `npm run build`. Reviewer and auditor
  check every batch.
- **One browser walkthrough for the phase**, in batch 10. The story browser tasks (T018, T025,
  T034, T038, T041, T049, T055) are ticked there, not after each story. After batches 03 and 07
  the coordinator does a short screen check (open each new page once as Sara, Arjun and Priya).
- **Questions**: a builder parks a question that does not block in the batch report and goes on.
  Only a question that blocks goes to the planner at once. The planner answers the parked ones
  once, after batch 07, before the polish batches.
- One database, and it serves the live site. Batches 01, 05 and 10 change it; each ends with
  `npm run db:seed` (stop it after 3 minutes).

## Batches

| Batch | Tasks | Count | Kind | Notes |
|---|---|---|---|---|
| 01 | T001, T002a, T002b, T003, T004, T005, T006 | 7 | `[Rule]` (T001 is a check) | Setup, the function lockdown, the new permission and the guard. **Before T002b is applied, the builder tells the coordinator**: it changes the shared database, and `db:seed` stops on branches without the file. T005 and T006 carry the Exited change to `employeeTarget` (phase 2 code) |
| 02 | T007 to T014 | 8 | `[Rule]` | The pure rules: four pairs, in three chains that can run side by side (days then balance; overlap; input). Nothing on screen yet |
| 03 | T002, T015, T016, T017, T039, T040 | 6 | screens | US1 My leave and US5 a person's leave (US5 needs only US1). T002 first: it needs T014's key type. Coordinator screen check after |
| 04 | T019, T020, T021, T022 | 4 | `[Rule]` | US2 apply: the rule, then the change function. T022 also adds the two leave files to the target-source test |
| 05 | T026, T027, T028, T029, T030 | 5 | `[Rule]` | US3 approve and reject, and the race test. This is the one-transaction approval: watch for un-awaited `tx` queries. `npm run test:race` takes 10 to 15 minutes from the laptop and reloads the sample data |
| 06 | T035, T036, T042, T043, T044, T045, T050, T051 | 8 | `[Rule]` | US4 cancel, US6 leave types and days, US7 holidays: four pairs. If the coordinator wants it smaller, cut after T036 (06a: T035, T036; 06b: the six settings tasks) |
| 07 | T023, T024, T031, T032, T033, T037, T046, T047, T048, T052, T053, T054 | 12 | screens | Every remaining read, component, page and action for US2, US3, US4, US6 and US7, with their tab titles and nine `error.tsx` files. Order inside: T023, T024; T031 to T033; T037; T046 to T048; T052 to T054. Coordinator screen check after; then the planner's one round of answers |
| 08 | T056, T057, T058 | 3 | polish | Measure addresses (times reported, judged on live), plain-language pass, UI review. Can run side by side |
| 09 | T059, T060, T061 | 3 | `[Rule]` | Permission review, code review and simplify, Principles IV and V. On Opus or Fable |
| 10 | T061a, then T062 with T018, T025, T034, T038, T041, T049, T055 | 9 | `[Rule]` catch-up, then walkthrough | (C3) First T061a on Opus, test-first: the guard tests, their failing output, then the facts column and the one guard line (`delivery/c3-planner.md`). Then the four commands, `npm run test:race`, then quickstart section 4 once, as Sara, Arjun and Priya. Fixes found here go back through reviewer and auditor; a fix to `[Rule]` code is test-first on Opus |
| release | T063, T064 | 2 | coordinator | `release/0.3.0` → `main` → live checks, speed at size 500 on the live URL (SC-011), `v0.3.0` → `develop` |

10 batches and the release: 34 `[Rule]` tasks in 6 batches (3 to 8 each; batch 01 also holds the
check T001), and 29 other tasks in 4 batches (3 to 12 each) plus the 2 release tasks. Amendment
C3 adds one more `[Rule]` task, T061a, at the start of batch 10.

## Why this order

- **All of a story's rule work lands before its screens.** Screens then only call tested
  functions, so the big screen batch (07) has no rule decisions in it.
- **Batch 03 comes early** so real pages exist after about a third of the work. It needs only the
  foundational rules.
- **Batch 05 is kept apart** from 04 and 06. It holds the approval transaction and the race
  test, the part of this phase most likely to need a second look.
- **The reviews (09) come before the walkthrough (10)**, so the one walkthrough runs on the code
  that ships.

## Risks to watch

| Risk | Where | What to do |
|---|---|---|
| A cast grant in a test (the old task text said to cast) | 04, 05, 06 | The tasks now say real grants; the reviewer checks the test files |
| Two `tx` queries started together | 04, 05, 06 | Reviewer reads each change function; T061 checks again |
| The lockdown migration stops seeds on other worktrees | 01 | Coordinator gets the file onto `develop` soon after (plan, Open Points 9) |
| No browser check until late | 03, 07 | Coordinator screen checks after 03 and 07 |
