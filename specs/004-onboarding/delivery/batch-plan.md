# Batch plan: 004-onboarding

**Who**: planner (Fable) | **When**: 2026-12-04 | **Proposal for the coordinator. Not committed.**

45 tasks. 17 are `[Rule]` (Opus, test-first, small batches). 28 are not (Sonnet, up to about 12 a
batch). This follows the process decision in the 002 log (2026-12-04 11:2x), as 003's plan did.

**Before batch 01**: `feature/003-leave` is merged into this branch with its tasks T001 to T062
ticked, and `CLAUDE.md` points at `specs/004-onboarding/plan.md`. T001 checks the first and stops
if it is not so.

## Rules for every batch

- `[Rule]` batches hold whole test-first pairs: the test task, its failing output in the report,
  then the code task. Never split a pair across batches.
- Every batch ends with `npm test`, `npm run lint` and `npm run build`. Reviewer and auditor
  check every batch.
- **One browser walkthrough for the phase**, in batch 08. The story browser tasks (T013, T019,
  T028, T036) are ticked there, not after each story. After batches 04 and 05 the coordinator
  does a short screen check (open each new page once as Kabir, Arjun and Priya).
- **Questions**: a builder parks a question that does not block in the batch report and goes on.
  Only a question that blocks goes to the planner at once. The planner answers the parked ones
  once, after batch 05, before the polish batch.
- One database, and it serves the live site. No batch changes its shape: this phase has no
  migration and adds no database function. The screen checks and the walkthrough change its
  data; each ends with `npm run db:seed` (stop it after 3 minutes).
- Inside `saveChange`, one `tx` query at a time. A grant in a test comes from `authorize()`.

## Batches

| Batch | Tasks | Count | Kind | Notes |
|---|---|---|---|---|
| 01 | T001, T003, T004, T005, T006 | 5 | `[Rule]` (T001 is a check) | Setup check, the changed rule and the six actions, then the guard: `onboardingTaskTarget`, `grantedTaskId`, the three filters. T005 and T006 change phase 1 to 3 files: `lib/types.ts`, `lib/auth/guard.ts`, `tests/target-source.test.ts`, and one comment in `lib/data/employees.ts` |
| 02 | T007, T008, T014, T015, T020, T021, T029, T030 | 8 | `[Rule]` | The pure rules: four pairs in three chains that can run side by side (onboarding: T007, T008, then T014, T015; home: T020, T021; log: T029, T030). T029 comes after T015, because its coverage test reads the new log action. Nothing on screen yet |
| 03 | T016, T017 | 2 | `[Rule]` | The one-transaction save: mark a task done, make the person Active, one log row. Kept small on purpose. Watch for cast grants and un-awaited `tx` queries. T017 also adds two file names to the target-source test |
| 04 | T002, T009, T010, T011, T012, T018 | 6 | screens | US1 and US2: Onboarding, a checklist, the profile link, "Mark as done". T002 first (it needs T008's key type). Tab titles and the three `error.tsx` files come with the pages. Coordinator screen check after |
| 05 | T022, T023, T024, T025, T026, T027, T031, T032, T033, T034, T035 | 11 | screens | US3 Home and US4 Activity log. Two chains that can run side by side: Home (T022, T023; then T024, T025, T026; then T027) and the log (T031; T032; T033, T034; then T035). The Home parts go in `app/(app)/_home/`. Coordinator screen check after; then the planner's one round of answers |
| 06 | T037, T038, T039 | 3 | polish | The measure address (times reported, judged on live), plain-language pass, UI and dataviz review. Can run side by side |
| 07 | T040, T041, T042 | 3 | `[Rule]` | Permission review, code review and simplify, Principles IV and V. On Opus or Fable. T040 also adds the last two file names to the target-source test |
| 08 | (E2) T042a first; then T043 with T013, T019, T028, T036 | 6 | `[Rule]`, then walkthrough | (E2) T042a on Opus, test-first, reviewed before the walkthrough: an Exited new hire's task target has no manager. Then the four commands, then quickstart sections 3 and 4 once, as Kabir, Sara, Arjun, Priya and Meera. Fixes found here go back through reviewer and auditor; a fix to `[Rule]` code is test-first on Opus |
| release | T044, T045 | 2 | coordinator | `release/0.4.0` → `main` → live checks, speed at size 500 on the live URL (SC-012), `v0.4.0` → `develop` |

(E2) T042a adds one `[Rule]` task, in batch 08: 46 tasks, 18 of them `[Rule]`. Before E2:
8 batches and the release: 17 `[Rule]` tasks in 4 batches (2 to 8 each; batch 01 also holds the
check T001), and 25 other tasks in 4 batches (3 to 11 each) plus the 2 release tasks.

## Why this order

- **All rule work lands before any screen.** Batches 01 to 03 are the whole of the permission,
  rule and write work. The two screen batches then only call tested functions.
- **Batch 03 is kept apart** from 02. It holds the one transaction of this phase, the part most
  likely to need a second look.
- **Batch 04 comes before Home** because Home's "Onboarding in progress" reuses T009's read and
  T010's table, and because OB-1 to OB-3 are then on screen after about half the tasks.
- **The log sits with Home in batch 05** to keep the batch count down. They share no file. If
  the coordinator wants it smaller, cut after T027 (05a: the six Home tasks; 05b: the five log
  tasks).
- **The reviews (07) come before the walkthrough (08)**, so the one walkthrough runs on the code
  that ships.

## Risks to watch

| Risk | Where | What to do |
|---|---|---|
| A cast grant in a test (the old task text said to cast) | 03 | T016 now says real grants; the reviewer checks the test file |
| Two `tx` queries started together | 03 | T016 tests it; the reviewer reads `completeTask`; T042 checks again |
| A Home part put under `components/` | 05 | `npm test` fails at once (`tests/no-public-env.test.ts`); the tasks name `app/(app)/_home/` |
| A file listed in the target-source test before it exists | 01, 03, 07 | T005 lists none; T017 and T040 add them |
| A 003 text typed a second time | 04, 05 | "Rules for every task" names what to import; T038 reads for it |
| `npm run db:seed` stops with exit code 2 | 01 | 003's migration file is not on the branch: merge 003 first |
| No browser check until late | 04, 05 | Coordinator screen checks after 04 and 05 |
| "Off this week" looks broken because it is empty | 05, 08 | The sample data has no leave in this week; the quickstart makes one request |
