# Sync check: 005-assistant against 001 to 003 as built, and 004 as planned

**Who**: planner (Fable) | **When**: 2026-12-04 | **Branch**: `feature/005-assistant` at f88c990
**Asked by**: coordinator. **Not committed.** Docs only: no app code, test, script or config was
touched. The optional git-commit hooks of `/speckit-analyze` were ignored. I ran no test, build,
seed or database command, and I opened no `.env` file (I checked only whether one exists).

## 1. Result

- Twelve files changed under `specs/005-assistant/`: `plan.md`, `research.md`, `data-model.md`,
  `quickstart.md`, `tasks.md`, `release-checklist.md` (one note), all five contracts
  (`assistant.md`, `permissions.md`, `routes.md`, `release.md`, `readme.md`), and one new line in
  `spec.md` (FR-060).
- Three new files: `delivery/batch-plan.md`, `delivery/parking-lot.md` (four lines) and this one.
- Still 43 tasks, same numbers, same `[Rule]` tags (17). No task added. T028 no longer changes a
  file. T018 now also needs T010. Text added to a task is marked "(sync)".
- D1 (OpenAI, Chat Completions, `fetch`, `gpt-4.1-mini`, no package) is kept as decided. No tool,
  limit, prompt word, fixed reply or screen text changed.
- `/speckit-analyze` after the edits: 0 critical, 0 high, 2 medium, 7 low (section 6).
- **Five points need the coordinator's eye** (section 4): the action's try block, the spec line
  FR-060, the speed check on the live URL, who reloads the live data, and the three things to
  do before batch 01.
- **Five things would have failed in the build** without this check:
  1. cast grants in the tests of the two reads and the tools (refused since 002 B4);
  2. the target-source test told to read files "when they exist" (it fails on a listed file
     that is missing, since 002 B2);
  3. T028 adding `/assistant` to `scripts/measure.ts`, which loads it already;
  4. T012 and T014 waiting for T001 to "report" a card shape and a date form that are known;
  5. a redirect from the guard swallowed by the action's try and shown as "isn't available".

## 2. What I compared

005's documents against the code in two folders.

- **This folder** (`develop` with phases 1 to 3): `lib/auth/guard.ts`, `lib/types.ts`,
  `lib/domain/permissions.ts`, `lib/config.ts`, `lib/data/db.ts`, `employees.ts`,
  `leave-facts.ts`, `leave.ts`, `lib/domain/leave-balance.ts`, `sections.ts`,
  `lib/seed/generate.ts` and `holidays.ts`, `tests/helpers/fake-tx.ts`, the four coverage tests,
  `lib/data/people.test.ts` and `leave-changes.test.ts` (how grants are made), `eslint.config.mjs`,
  `vitest.config.mts`, `package.json`, `scripts/measure.ts`, `scripts/db-check.ts`, the function
  lockdown migration, `render.yaml`, `.env.example`, the assistant placeholder page, the My leave
  page, action, `error.tsx` and `loading.tsx`, `app/(app)/error.tsx`, `components/people/text.ts`;
  and the logs, parking lots and sync checks of 001 to 003.
- **`../people-hub`, read-only** (phase 4 on `feature/004-onboarding` at bcc1702, batch 01 built,
  batch 02 in progress): `lib/types.ts`, `lib/auth/guard.ts`, `lib/data/employees.ts`,
  `tests/target-source.test.ts`; and 004's `tasks.md`, `contracts/permissions.md`,
  `contracts/routes.md`, quickstart, batch plan, log, parking lot and sync check.

## 3. What changed, and why

### (a) Grants: real grants in tests (B4), ids from the grant and as stored (B1)

| As built | What disagreed in 005 | Fix |
|---|---|---|
| `assertGrant` accepts only a grant in the `issuedGrants` `WeakSet`; `grantedEmployeeId` calls it first (B4) | `contracts/assistant.md` §3 and §4, T011 and T013 told tests to use **cast** grants "as 003's change-function tests make them". Every tool test and read test would have thrown | New part "Grants in these tests" in `contracts/assistant.md` §3: real grants from `authorize()` and `employeeTarget()`, with the mocks of `lib/data/people.test.ts`, and how to make each one (the HR Admin's grant for another employee, a Manager's, two users). §4, T011, T013, "Rules for every task" follow it |
| `can()` refuses `leave.view` on the target `none` | A required test used "a balances grant whose target is `{ kind: 'none' }`". No real grant like that can be made | Replaced by three cases: an `assistant.read_policy` grant in the balances place, a forged grant, and a copy |
| Forged and copied grants are tested for every `granted…Id` function | The two new reads had no such test | Two cases added to §4: a forged grant and a copy throw before any query |
| The id in a target is the id as stored | Not said for the comparison in `makeToolRunner` | One sentence in §3: both sides are stored ids, so letter case can't matter |
| `tests/helpers/fake-tx.ts` is the one fake database client | §4 and T011 asked for a hand-made spy | `createFakeSql()`; "write no second fake" in the rules |
| With the whole guard mocked, an action test has no real grant | Not said | T019 and §9: stand-in grants are allowed in that one file, because everything that checks a grant is mocked too |

### (b) The target-source test

| As built | What disagreed | Fix |
|---|---|---|
| It fails when a listed file is missing (B2). One set, `ID_PARAMETERS`, holds the refused names (`taskId` after 004) | `contracts/permissions.md` and T011: read the new files "when they exist" | Four steps written into `contracts/permissions.md`: T011 adds `userId` and `email` to the set (scanner self-tests first), lists `lib/data/assistant.ts` in the task that creates it, and adds a block that reads `lib/assistant/`; T018 lists the five file names once all exist. Both are `[Rule]` |
| No exported function in the per-person files has a `userId` or `email` parameter (checked in both folders) | – | So the two new names keep phases 2 to 4 green |
| It reads every file under `app/` and `lib/` for hand-made targets, in any quote style (004 had to add a named type because of it, E1) | The rule named `employee` only | "Rules for every task" names all three kinds, and says: not in a type, not in a comment |

### (c) The Exited rules (B3, B7, 003 C3, 004)

Nothing in 005 broke these. They were not written down, so a builder could not check against
them.

- New section "Exited people" in `contracts/permissions.md`: an Exited person can't ask
  (`getCurrentUser` gives null, so the guard redirects); `employeeTarget()` and
  `leaveRequestTarget()` give an Exited person no manager; the assistant only ever makes
  `employeeTarget(gate.user.id)`, so the rule never changes its target; a Manager can't reach an
  Exited former report through the assistant either.
- `contracts/assistant.md` §9 and T019: an Exited person is the signed-out case for `askAction`
  (spec US4-11). Their `can()` rows stay in T006.
- `contracts/release.md` §1, new line 21: the permission review checks the Exited rules of all
  three target makers by typed address. Note for the reviewer: `onboardingTaskTarget()` keeps
  the manager as stored and the rule refuses; the other two set it to null.
- B7 and B8 (confirm forms after a refusal): nothing to apply. Phase 5 has no form that changes
  data.

### (d) Error screens and tab titles

- **`error.tsx`**: `/assistant` has no page below it, so one file is enough. New section "Error
  screens" in `contracts/routes.md`: the props are `error` and `retry`, the shape is
  `app/(app)/my-leave/error.tsx`, and "Try again" is `COMMON_TEXT.tryAgain`. It also says a
  failed question never shows this screen, because the panel catches what the action throws.
  T005, T022, research 11, one quickstart line (proof with a temporary throw).
- **Tab titles**: the placeholder page already exports `metadata` with "HR assistant". New
  section "Browser tab title" in `contracts/routes.md`: keep it. T022, one quickstart line, spec
  FR-060 (**section 4, item 2**), plan map, coverage row.
- `contracts/release.md` §2 gained a row: the code review (T032) reads that every page of phases
  2 to 4 has its tab title and each form, confirm and `[id]` page its own `error.tsx`.

### (e) One `tx` query at a time, `query_timeout: 10`, `max_pipeline: 1`

| As built | Fix in 005 |
|---|---|
| `max_pipeline: 1` is not applied inside `sql.begin`; every change awaits its `tx` queries in turn | Phase 5 opens no transaction and never calls `saveChange`, so the rule binds nothing here. That is now said where a builder looks: "Rules for every task", `plan.md` ("What phases 1 to 4 already do"), research 10, `data-model.md`, `contracts/assistant.md` §4 (a test: `fake.transactions` is empty). The permission review checks the rule for the whole product (`contracts/release.md` §1, line 23) |
| `query_timeout: 10` and `connect_timeout: 5` bound every read | **A gap in the old text**: research 7 called 25 seconds "a real ceiling". The deadline is checked between calls to the AI, not while a tool reads, and `getLeaveOverview` runs three queries and then one more. With a very slow database a question can outlast 25 seconds on the server. The page's own 30-second timer still ends the wait, so SC-008 holds. Written into `contracts/assistant.md` §7, research 7, `plan.md` Open Points 13 and the parking lot. Not built |
| Reads outside a transaction may start together | Said, so nobody rewrites `getLeaveOverview` |
| – | "Never change `lib/data/db.ts`" in the rules; T001 checks both settings are there |

### (f) The search-first directory (B12)

| As built | What disagreed | Fix |
|---|---|---|
| `/people` with no search lists no people | The release checklist and the quickstart say "open a profile" in many lines | One note at the top of `release-checklist.md` (no line changed), `contracts/release.md` §3, quickstart section 1 (line 8) and section 5, "Rules for every task", `contracts/readme.md` section 4 |
| `scripts/measure.ts` builds its list from `SECTIONS` | T028 said to add `/assistant` for the six users | T028 changes no file: it confirms and reports. `plan.md` file tree, research 14, quickstart 6, the notes in `tasks.md` |

Search by work email works as built (`ilike` on name and email), so checklist line ER-2 stands.

### (g) 003's function lockdown

005 adds no migration and no database function, so 003's `contracts/database.md` needs no new
line. Written down so it stays so: "Rules for every task" (no function, trigger or view; stop
and report), `plan.md` (Summary and "already do"), research 10, `data-model.md`, quickstart 2 and
`contracts/release.md` §2 (`db:check`: every line PASS, the function lines included), T001, T036,
and line 24 of the permission review. T001 also checks the migration file is on the branch.

### (h) Every 002, 003 and 004 read the assistant reuses

| Name | As built | Fix in 005 |
|---|---|---|
| `getLeaveOverview(grant, year)` | `year` is a number. Returns `{ cards, requests }`. Reads the person with `grantedEmployeeId(grant, 'leave.view')` | None to the call. T001 no longer has to "report the shape" |
| `Card` | `{ leaveTypeId, name, allocated, used, pending, available }` | Written into `contracts/assistant.md` §3, `data-model.md`, research 4, T014: `leave_type` is `name`; `leaveTypeId` is dropped |
| Leave type names in the sample data | "Annual", "Sick", "Casual", "Unpaid" | The contract's example said "Annual leave". Fixed; quickstart names the four cards |
| `listHolidays(grant, year)` | Needs `leave.configure`; returns ids; reads `holiday_date::text`; filters with `extract(year from holiday_date)::text = ${String(year)}` | `listHolidaysOfYear` can't call it, and now uses the same two forms: `contracts/assistant.md` §4, T012, `data-model.md`. The test expects `"2027"` in the values |
| `employeeTarget(id)` | Starts with `requireUser()`; null for a bad id | `contracts/assistant.md` §9, step 5, lists the four calls |
| `todayInZone`, `getConfig().COMPANY_TIME_ZONE` | As expected | None |
| `COMMON_TEXT.tryAgain` | In `components/people/text.ts` | T005 re-exports it instead of typing "Try again" again |
| Sample data loaded in December 2026 | 26 January → 2027; March 2027 has Id-ul-Fitr (10), Holi (23), Good Friday (26); 2030 has none; Sara has one Pending Annual request | Quickstart lines A2 and "holidays in March" now say what to expect; `data-model.md` |
| 004's six actions | In `ACTIONS` right before `activity_log.view`, ending with `home.view_company`; 24 in all | 005's three go in the same place, so after them: T006, `contracts/permissions.md`, research 2. T001 checks for 24 |
| 004's Home and Onboarding reads | The assistant uses none of them. The release checklist walks their screens | Checked the checklist's words against 004's contracts: "Off this week", "Mark as done", HR marking Manager tasks of a new hire with no manager, Sara having no Onboarding. All match. No line changed |
| 004's grant-free reads | Six, and the list "stays at six" | 005 adds none: `contracts/permissions.md`, research 2. `contracts/release.md` line 3 already named all six |

### (i) Other differences found

| As built | What disagreed | Fix |
|---|---|---|
| Every `authorize()` and `employeeTarget()` starts with `requireUser()`, which redirects by throwing. Nothing promises a server action shares `getCurrentUser` between calls | `contracts/assistant.md` §9 put the three data grants inside the try ("steps 5 to 9") | The try now holds steps 6 to 9. One new required test. T019, T020 (**section 4, item 1**) |
| `tests/no-public-env.test.ts`: no file under `components/` imports `lib/data` or `lib/auth`, not even a type | 005 said "client component" only | "Rules for every task", `contracts/assistant.md` §8 |
| The surface test, like the target-source test, reads whole files | A comment such as "never calls saveChange" under `lib/assistant/` would fail check 4 | Said in §8 and the rules, with words to use instead |
| One database serves the laptop and the live site (001 A5). `.env.live.local` no longer exists | "Never touch the live database or `.env.live.local`"; "agents never touch the live database"; the reload was "an owner step" | The seed rules of 003 and 004 (under 2 minutes, stop after 3, ask first), and who reloads: `tasks.md`, quickstart 1 and 7, `contracts/release.md` §3, `data-model.md`, `plan.md` Open Points 8 (**section 4, item 4**) |
| The owner handed the release flow to the coordinator (001 log, 04:18) | T037, T041, T043 "(owner)" | One sentence each, as 003's T063 and 004's T044 have. The signature in part E stays the owner's |
| The laptop is 240 to 400 ms from the database; 002, 003 and 004 judge speed on the live URL | Quickstart 6 and T028 judged SC-017 on the laptop | Quickstart 6 and 7, T028, T040, `contracts/release.md` §2, research 14 (**section 4, item 3**) |
| The dev server prints a server action's arguments (002 parking lot, "note in README, 005") | The question is such an argument. 005 said "never log a question" and nothing about this | `contracts/assistant.md` §9, quickstart 1, the notes in `tasks.md`, `contracts/readme.md` (Known limits) |
| `npm run test:race` exists, needs the database and ends with a seed | Not mentioned | `contracts/release.md` §2: not run again unless a fix touches the leave changes; one README line |
| Review tasks of earlier phases | T032 named "002 T060 and T061" and "004 T040 and T041" | 002 T060 to T062; 003 T059 to T061a; 004 T040 to T042 |
| Earlier task lists | T001 asked for ticks that will never come (001's owner step T008; 002's stopped T072) | T001 names the exceptions, as 004's T001 does |
| `plan.md` "Depends on" and Open Points 1 and 9 | Said this worktree has no code, and that `CLAUDE.md` points at 001 | Real names for everything phase 5 uses; the branch holds phases 1 to 3; `CLAUDE.md` points at 003's plan |
| Process decision (002 log, 11:2x) | Five local browser tasks, one per story, plus a re-run in T036 | "Browser checks" in `tasks.md`; one walkthrough in batch 08 |
| The coverage table | T002 and T012 were in no row | Added to FR-015 and FR-012 |

Checked and found right, so not changed: 27 actions after T006; the three new rules fit `can()`'s
order of checks; the page keeps its `section.view` line, which the guard-coverage test looks
for; `"use server"` only in `actions.ts`; `lib/config.ts` imports `server-only` and Vitest stubs
it; lint lets `lib/data/assistant.ts` import `./db`; `.env.example` and `render.yaml` are read by
the no-public-env test and hold no such name; the four rule test files PRD §9 names exist under
those names; the policy text in the seed says what `data-model.md` says; 3 February 2027 is a
Wednesday; the six sign-in users; `--size` exists on the seed; `contracts/release.md` line 6
(27 actions) and line 3 (six grant-free reads).

## 4. For the coordinator's eye

1. **The action's try block moved.** `contracts/assistant.md` §9: the three data grants are now
   outside the try, with the first guard call. It is a change to a `[Rule]` contract, made
   because of how the guard is built. To undo: put "Steps 5 to 9" back in step 10 and strike the
   new required test and the sentences in T019 and T020. The cost of undoing: a person signed
   out between two guard calls sees "isn't available" instead of the sign-in page.
2. **FR-060 (the tab title) is one new spec line.** I applied your ruling for 002, 003 and 004
   instead of asking again. It asks for nothing new. To undo: strike FR-060, its two table rows
   and the quickstart line.
3. **SC-017 is judged on the live URL** (T040, at size 500), as for the three phases before.
   That means a size-500 seed of the one database during the release, between the question sets
   and the timed demo, and a normal seed after it.
4. **Who reloads the live data.** The docs said "an owner step, because agents never touch the
   live database". There is one database, and every `npm run db:seed` reloads it. The docs now
   say the coordinator runs the two release reloads (T037, T041), under the owner's hand-over of
   the release flow, and builders seed only where a task says so and after asking. Spec FR-052
   still says "the owner ships… agents don't merge, tag or deploy"; I left the spec alone
   (parking lot).
5. **Before batch 01**: merge `feature/004-onboarding` here with T001 to T043 ticked; point
   `CLAUDE.md` at `specs/005-assistant/plan.md`; and build in a folder that has a `.env.local`.
   This folder has none (the main folder and the release folder do). The 005 log says T004 was
   done for the laptop; its Render half and the live URL are still to be written in the log,
   and T035 (the README) needs the URL.
6. **The batch plan** is in `delivery/batch-plan.md`: 8 batches and the release; the 17 `[Rule]`
   tasks in 6 batches of 2, 4, 3, 3, 2 and 3; one screen batch of 6; one walkthrough after the
   reviews; one six-question screen check by you after the screen batch; one planner round
   after that check. Batches 04 and 05 can be merged if you want one review cycle fewer.

## 5. Not changed, on purpose

- D1 and everything it decided. `delivery/d1-planner.md`, `prd-change.md`, `planning-report.md`,
  `clarify-questions.md`, `log.md` and `checklists/` (history, or the coordinator's).
- The documents of 001 to 004 and all code.
- `can()` rules, the three tools and their inputs, the prompt, the seven reply kinds, the limits
  (4 calls, 25 and 20 seconds, 20 questions an hour), the screen text and the 44 questions.
- The lines of the release checklist. It gained one note at the top.
- The text of the five local browser tasks (T023 to T027). The "Browser checks" note binds.
- The 25-second budget. The gap in (e) is written down, not closed.

## 6. `/speckit-analyze` after the edits

78 requirements (FR-001 to FR-060, SC-001 to SC-018). 43 tasks, 17 `[Rule]`. Coverage 100%:
every FR and SC has a row in the plan's requirement map and in the coverage table of `tasks.md`
(checked by script, ranges expanded). Every task is named in a coverage row or in the notes as a
coordinator or owner step; T002 and T012 were in none and were added. Constitution: no conflict;
Principle VI keeps its noted interpretation; II, III and VII are better served. `[Rule]` check:
every sync change to a tool test, a read test, the target-source test, the surface test or the
action sits in a `[Rule]` task (T011 to T013, T018 to T020); the tab title and `error.tsx` sit
in the page task, untagged, as 002 to 004 decided for theirs. No unresolved placeholder, no
duplication. **0 critical, 0 high, 2 medium, 7 low.**

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| M1 | Coverage | MEDIUM | `spec.md` FR-060 | A requirement added by the planner on a ruling made for 002 to 004 | Coordinator confirms or strikes (section 4, item 2) |
| M2 | Constitution | MEDIUM (carried) | `plan.md`, "Principle VI" | No policy screen; "as data" read as "stored as data". Decided under delegation and flagged for the owner at planning | Nothing new. Stays flagged for the phase summary |
| L1 | Underspecification | LOW | `contracts/assistant.md` §7; research 7 | The 25-second budget does not bound a tool's reads. SC-008 rests on the page's 30-second timer in that case | Parking lot line. A contract change and a `[Rule]` test if the walkthrough ever shows it |
| L2 | Inconsistency | LOW | `spec.md` FR-052, US6-10; T037, T041, T043 | The spec says the owner ships and no agent merges or tags; the tasks say the coordinator runs the steps | The hand-over in the 001 log binds. A spec wording fix at the phase end |
| L3 | Inconsistency | LOW | T023 to T027, T036 | Their text reads as one check per story and a re-run; "Browser checks" says one sitting | Left as is, so line references stay. The note binds |
| L4 | Duplication | LOW | T005 `noAccessText` | A fourth copy of "You don't have access to this" in the code base | Parking lot line; touches 002 and 003 files |
| L5 | Process | LOW | T035 | The README is written before the reviews and needs the live URL, which is not in the log yet | Coordinator writes the URL in the log before batch 06. A review finding about the README is a route A fix |
| L6 | Ambiguity | LOW | quickstart 4, dated lines | "2027" and the three March holidays hold only while the sample data is loaded in December 2026 | Quickstart section 1, line 9 says so |
| L7 | Process | LOW | T040 | A size-500 seed of the one database sits between two parts of the live checklist | The order is fixed in T040 and T041; only the coordinator seeds then |

**Next step**: nothing blocks `/speckit-implement` once phase 4 is merged. Batch 01 can start
after the coordinator has read section 4, items 1, 2 and 5.
