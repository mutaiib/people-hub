# Batch plan: 005-assistant

**Who**: planner (Fable) | **When**: 2026-12-04 | **Proposal for the coordinator. Not committed.**

43 tasks. 17 are `[Rule]` (Opus, test-first, small batches). 26 are not: 3 setup tasks, 2 small
test-first files, 5 screen and polish tasks, the README, 6 local check tasks, the coordinator's
key task and 8 release tasks. This follows the process decision in the 002 log (2026-12-04
11:2x), as the plans of 003 and 004 did.

**Before batch 01**

- `feature/004-onboarding` is merged into this branch with its tasks T001 to T043 ticked. T001
  checks it and stops if it is not so.
- `CLAUDE.md` points at `specs/005-assistant/plan.md` (today it points at 003's plan).
- The folder the build runs in has a `.env.local`. This folder has none today.
- T004 is done for the laptop (005 log, 2026-12-05 01:5x). Its Render half and the live URL in
  the log are still open; batch 06 (the README) and the release need them.

## Rules for every batch

- `[Rule]` batches hold whole test-first pairs: the test task, its failing output in the report,
  then the code task. Never split a pair across batches.
- Every batch ends with `npm test`, `npm run lint` and `npm run build`, run with
  `OPENAI_API_KEY` unset in the shell. Reviewer and auditor check every batch.
- **One browser walkthrough for the phase**, in batch 08, after the reviews. The five local
  browser tasks (T023 to T027) are ticked there, in one sitting with T036, so each of the 44
  questions is asked once, of the code that ships.
- **One coordinator screen check**, after batch 06: open `/assistant` as Sara with the key and
  ask six questions, one of each kind (A1, A2, the carry-over example, C1, D1, E1). Then once as
  Kabir with the key removed, to see the "isn't available" message. A wrong answer here goes to
  the planner before the reviews start.
- **Questions**: a builder parks a question that does not block in the batch report and goes on.
  Only a question that blocks goes to the planner at once. The planner answers the parked ones
  once, after the screen check, before batch 07. A wrong real answer is never fixed in code by a
  builder: the prompt and the tool descriptions are contract text.
- A grant in a test comes from `authorize()`. The one file with stand-in grants is
  `app/(app)/assistant/actions.test.ts`, where the whole guard is mocked.
- One database, and it serves the live site. No batch changes its shape: this phase has no
  migration and adds no database function. A reload is `npm run db:seed` (stop it after 3
  minutes); batches 01, 06 and 08 run one, after asking the coordinator.
- No builder or reviewer reads, prints or copies the key. Batches 01 to 05 need no key at all.

## Batches

| Batch | Tasks | Count | Kind | Notes |
|---|---|---|---|---|
| 01 | T001, T002, T003, T006, T007 | 5 | `[Rule]` (T001 and T002 are checks, T003 is one setting) | Setup checks, the key's setting, then the three permission rows and `can()`. T006 and T007 change phase 1 files: `lib/types.ts`, `lib/domain/permissions.ts` and its test. T001 runs the first seed |
| 02 | T008, T009, T011, T012, with T005 and T010 | 6 | `[Rule]` ×4, plus two small test-first files | The reply rules and the two reads: two chains that can run side by side (T008, T009; T011, T012 after batch 01's T007). T011 changes `tests/target-source.test.ts`: two new names, one file, one block. T005 (the text file, after T008) and T010 (the limiter) are not `[Rule]` and write their own tests first |
| 03 | T013, T014, T015 | 3 | `[Rule]` | The three tools and the client that calls the AI. T013 first; then T014 and T015 side by side. Real grants: watch the HR Admin case. Nothing reaches the network |
| 04 | T016, T017, T018 | 3 | `[Rule]` | The loop and the prompt, then the surface test that pins the assistant's reach. T018 also adds the five `lib/assistant/` file names to the target-source test |
| 05 | T019, T020 | 2 | `[Rule]` | The action: the four guard calls, the limiter, the outcomes. Kept small on purpose: it is where the grants for the tools are made |
| 06 | T021, T022, T028, T029, T030, T035 | 6 | screen, polish, README | The panel and the page, with `loading.tsx` and `error.tsx`; the measure check (no file changes); the wording pass; the UI review; the README. T021 and T035 can start first, side by side. T030 may ask two real questions to see an answer on screen. T035's clean-copy run reloads the sample data. Coordinator screen check after; then the planner's one round of answers |
| 07 | T031, T032, T033, then T034 | 3 (+1 owner) | `[Rule]` | Permission review of phases 1 to 5 (24 lines), code review and simplify, then the route A fixes, test-first. On Opus or Fable. T034 is the owner's decision on route B findings; the coordinator records it |
| 08 | T023, T024, T025, T026, T027, with T036 | 6 | walkthrough | The four commands and part C, then quickstart sections 3, 4 and 5 once, as Sara, Arjun, Priya and Kabir: the page, sets A to E (44 questions), holidays and policy, and the AI switched off. The coordinator changes the key line in `.env.local` for section 5. Ends with a reload. A fix found here goes back through reviewer and auditor; a fix to `[Rule]` code is test-first on Opus |
| release | T037, T038, T039, T040, T041, T042, T043 | 7 | coordinator, then live checks | `release/1.0.0` → `main` → the key in Render → parts B and A on the live URL → the question sets and the speed check at size 500 (SC-017) → reload → the timed demo → the owner signs → `v1.0.0` → `develop` |

8 batches and the release. T004 (the coordinator's key task) sits outside them. The 17 `[Rule]`
tasks are in 6 batches of 2, 4, 3, 3, 2 and 3. The other tasks are in batches of 3 to 6, plus
the 7 release tasks. The largest batch is 6 tasks.

## Amendment D2 (2026-12-04)

The screen check after batch 06 found five wrong replies of eight (`d2-evidence.md`). One batch
is added between 06 and 07:

| Batch | Tasks | Count | Kind | Notes |
|---|---|---|---|---|
| 06a | T017a | 1 | `[Rule]` | The prompt of `contracts/assistant.md` §5 and its new test file, test-first, on Opus. Changes `lib/assistant/prompt.ts` only. Then the coordinator's quick check: the eight questions of quickstart.md section 4. Batch 07 starts when all eight pass |

44 tasks now, 18 of them `[Rule]`.

## Amendments D3 and D4 (2026-12-04)

After T017a the browser check was still five right of eight on the smaller model. D3 changes the
model. D4 is scope the owner added: checks in code, retries, question cleaning and evals
(`d4-brief.md`). The by-hand quick check of 06a is replaced by the evals. Six steps are added
between 06a and 07:

| Batch | Tasks | Count | Kind | Notes |
|---|---|---|---|---|
| 06b | T044, T045, T046 | 3 | `[Rule]` | The model constant; cleaning the question; the pure date rules. Three files that don't touch each other. Test-first, on Opus |
| 06c | T047, T048 | 2 | `[Rule]` | The tool core and the date tool, with the surface test's new checks; then the prompt that tells the AI to use it. A reviewer reads "what a tool can reach" again here |
| 06d | T049, T050 | 2 | `[Rule]` | The wait the service asks for; retries in the loop, and what the tools returned |
| 06e | T051, T052, T053 | 3 | `[Rule]` | The names read; the checks on an answer; the action that runs them. The one place where another person's name is read: the reviewer checks it goes to the check and nowhere else |
| 06f | T054, T055, T056, T057 | 4 | eval files | The judge and the report (pure, with tests); the fixed data; the 77 cases; the runner and two README lines. T054 and T055 side by side. On Sonnet |
| gate | T058 | 1 | coordinator | `npm run eval`, in full. Batch 07 starts on `PASS`. `FAIL` comes back to the planner |

Then, as before, with these changes:

- **07** (T031 to T033): the permission review has 25 lines, not 24. If a route A fix touches a
  file that `contracts/evals.md` §7 lists, the coordinator runs the evals again before batch 08.
- **08** (T023 to T027, with T036): the walkthrough is the page, fifteen live questions and the
  AI switched off. The 44 questions by hand are gone: they are eval cases.
- **release**: T059, the eval gate on the release code, comes first, before T037. T040 asks the
  fifteen live questions on the live URL, not four sets.

60 tasks now, 28 of them `[Rule]`. The ten new `[Rule]` tasks are in four batches of 3, 2, 2 and
3. If the coordinator wants one review cycle fewer, 06c and 06d can run as one batch of four:
they share only `run.ts`'s import line.

**New risks to watch**

| Risk | Where | What to do |
|---|---|---|
| The strict tool schema is refused by OpenAI (three fields that may be null) | gate, first run | A 400 on every case shows at once as `INCOMPLETE` with `api_400`. The builder changes nothing; the planner changes `contracts/assistant.md` §3 |
| The number check holds back good answers | gate | The report counts answers held back, by rule. Send it to the planner; no builder loosens the check |
| A builder runs the full evals | 06f | T057 allows one partial run of one case. Only the coordinator runs T058 |
| An eval report with real data | 06f, gate | The evals read fixtures only; the surface test fails if a file under `evals/` imports `lib/data` |
| `tools.ts` split breaks the grant checks | 06c | T047 keeps the grant checks and their tests unchanged; the reviewer diffs `makeToolRunner` |
| A name from the names read in a log or a request | 06e | T053's tests; review line 25 |

## Why this order

- **All rule work lands before the screen.** Batches 01 to 05 are the whole of the permission,
  reply-rule, tool, loop and action work. The screen batch then only calls one tested action.
- **Tools before the loop, the loop before the action.** Each batch can be tested with the one
  before it mocked or faked, and a reviewer reads one idea at a time: what a tool can reach
  (03), what the loop sends and accepts (04), who the grants are made for (05).
- **Batch 05 is kept apart** from 04. It is two tasks, but it is the one place where a person's
  identity meets the tools. If the coordinator wants one review cycle fewer, 04 and 05 can run
  as one batch of five `[Rule]` tasks, as 004's batches 02 and 03 did.
- **The README sits with the screen batch**, so the review batch stays pure `[Rule]` work and the
  README's "what the assistant can't do" section is read by the permission review after it.
- **The reviews (07) come before the walkthrough (08)**, so the 44 questions are asked of the
  code that ships and are not asked twice. The six-question screen check after batch 06 is the
  early warning.
- **Part B of the checklist runs before part A** on the live URL, because part B changes
  nothing (`contracts/release.md` §3).

## Risks to watch

| Risk | Where | What to do |
|---|---|---|
| A cast grant in a test (the old task text said to cast) | 02, 03 | T011 and T013 now say real grants; the reviewer reads the two test files |
| A file listed in the target-source test before it exists | 02, 04 | T011 lists only the file it creates; T018 lists the five others |
| A comment that trips the surface test (`saveChange`, `authorize(`, the key's name) | 03, 04 | "Rules for every task" says which words to avoid; the test names the file |
| A guard call put inside the action's try | 05 | T019 has a test for a redirect from a later guard call; the reviewer reads `askAction` |
| OpenAI refuses the request body with a 400 on the first real question | 06 (screen check) | The builder changes nothing. Report the status; the planner changes `contracts/assistant.md` §7 first |
| A wrong real answer found late | 06, 08 | The six-question screen check after 06. In 08, stop at the first wrong number and report |
| The key printed by accident | 06, 08, release | Only the coordinator opens `.env.local`. A report never holds terminal output from `npm run dev` |
| A seed run while the live checklist is being filled in | release | Only T037 and T041 reload, and the coordinator runs both |
| The dev terminal shows the questions | 06, 08 | Known and dev-only (002 parking lot). It is in the README's known limits |
| `npm run db:seed` stops with exit code 2 | 01 | 003's migration file is not on the branch: check the merge |
| Phase 4 not merged, or merged without its six actions | 01 | T001 checks for 24 actions and stops |
