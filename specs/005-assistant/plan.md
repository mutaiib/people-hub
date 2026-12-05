# Implementation Plan: Assistant and release (Phase 5)

**Branch**: `feature/005-assistant` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/005-assistant/spec.md`
**Planned on**: Claude Fable 5.2 (`claude-fable-5-2`), as the constitution requires.
**Amended**: 2026-12-04, D1: the assistant calls the OpenAI API, not the Claude API (owner
decision). Only the AI service, its key and the code that calls it changed.
**Amended**: 2026-12-04, D3: the model is `gpt-4.1`, not `gpt-4.1-mini`. One constant changed.
**Amended**: 2026-12-04, D4: scope the owner added (spec FR-061 to FR-074). The question is
cleaned; a tool works out dates; every answer is checked in code; the loop retries inside its
25 seconds; and a set of evals is run against the real AI before a change to the assistant ships.
**Amended**: 2026-12-05, D5: a smoke set of 12 evals for everyday checks (see Decisions).
The decisions this module relies on are listed under Decisions at the end.

## Summary

Phase 5 replaces the last placeholder with the HR assistant, then checks the whole product and
writes the README, so the owner can ship v1.0.0.

The main design choices (details in [research.md](./research.md)):

- The assistant calls the OpenAI API (Chat Completions) from the server with tool calling, over
  plain HTTP with `fetch`. The model is `gpt-4.1` (D3). The key is read on the server only.
  The constitution and PRD §6 (amended 4 Dec 2026) name the OpenAI API.
- There are exactly three tools, all read-only. None takes a person. Each is tied to a grant the
  guard made for the signed-in person before the AI is called.
- The balance tool reads through phase 3's `getLeaveOverview`, so the assistant and the My leave
  cards use one rule.
- Three permission actions are added to the one `can()`: ask, read the policy, read the holidays.
- The AI's last message is a small structured reply: a kind and a text. PeopleHub, not the AI,
  writes the "Source:" line from the tools that ran, and swaps in fixed wording for every kind
  that isn't a grounded answer.
- Each question gets at most 4 rounds with the AI and 25 seconds, and no single call may take
  more than 20 seconds. Anything that goes wrong ends in one message: "The HR assistant isn't
  available right now…".
- (D4) A call that fails for a passing reason is tried again, at most twice, inside those 25
  seconds. A broken reply is asked for once more. A failed read of the database is not.
- (D4) The question is cleaned of hidden characters before anything else. The holiday tool works
  out which date and year a question means, so the AI never does. Before an answer is shown,
  code checks it: no number the tools did not return, no other employee's name, no made-up
  request status. A failed check shows one of the fixed replies.
- A person gets 20 questions an hour, counted in memory.
- No other page imports the assistant. The app starts with no key.
- Automated tests use a fake client. No test calls the real API.
- (D4) Evals are separate: 77 fixed questions, asked of the real AI by `npm run eval` (once
  each, and twice more for a question that fails, since 5 Dec 2026; it was three times each), over fixed sample data and through the app's own code. The run must pass a gate before
  a change to the prompt, the model, a tool or the reply rules ships
  ([contracts/evals.md](./contracts/evals.md)). (D5) `npm run eval:smoke` asks 12 of them once
  each, for a quick look; it is never the gate. (Amended 2026-12-05, cost, 006 T196: `npm run eval` is now the release gate of 38 cases and `npm run eval:full` asks all 77, needed for a new model; each case is asked once and a failed case twice more. Measured on `gpt-4.1`: smoke about 3 US cents, gate about 9, full about 26; `contracts/evals.md` §5, §7.)
- The release work is three documents: a permission review, a release checklist (20 PRD
  requirements, 21 permission cells, the rule tests, one timed demo) and a README.
- No new package and one new setting (`OPENAI_API_KEY`). No table, column, index or migration.
- No database function, trigger or view, no transaction and no change to `lib/data/db.ts`, the
  guard or any phase 2 to 4 read.

## Technical Context

**Language/Version**: TypeScript 5 in strict mode, on Node.js 22 (unchanged)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Astryx, `postgres` (postgres.js).
No new package: the AI is called with Node's built-in `fetch`
**Storage**: Supabase Postgres through `lib/data/` only. No migration in this phase. Questions
and answers are not stored
**Testing**: Vitest (`npm test`) for `can()`, the pure reply rules, the tools, the loop with a
fake client, the client with a fake `fetch`, the limiter and the action; `npm run measure` for
the page's speed; fixed question
sets asked of the real AI by `npm run eval` (D4; [contracts/evals.md](./contracts/evals.md)),
with a few questions by hand ([quickstart.md](./quickstart.md)); a browser walkthrough per role
**Target Platform**: the Render web service from phase 1
**Project Type**: web application: one Next.js app
**Performance Goals**: `/assistant` opens in under 2 seconds with 500 employees (SC-017, judged
on the live URL, as 002 ruled for its own speed check); a
typical answer in under 10 seconds; a reply or a message within 30 seconds, always (SC-008)
**Constraints**: every read passes `can()` through the guard; the tools take no person; the key
never reaches the browser, the repository or a log; no other page depends on the AI; nine tables;
one database serves the laptop and the live site; tests never call the real API
**Scale/Scope**: 1 changed address, 1 server action, 3 new permission actions (27 in all), 3
tools, 2 pure rule files (D4 adds the date rules), 6 files under `lib/assistant/` (D4 adds
`tool-core.ts`), 1 data file, 0 new packages, 1 new setting, 0 schema changes; 3 release
documents; (D4) 1 folder of evals with 77 cases, 2 new script names (`npm run eval`, and
`npm run eval:smoke` from D5)

**Depends on**: `specs/001-foundation` to `specs/004-onboarding` being built in full. Phase 5
uses, by their real names as built:

- 001: `authorize`, `requireUser`, `assertGrant` and the `Grant` type in `lib/auth/guard.ts`;
  `can()` in `lib/domain/permissions.ts`; `ACTIONS` in `lib/types.ts`; `todayInZone` in
  `lib/domain/dates.ts`; `getConfig` in `lib/config.ts`; `SECTIONS` in `lib/domain/sections.ts`;
  `<NoAccess />`; `app/(app)/error.tsx`; `tests/guard-coverage.test.ts`,
  `tests/no-public-env.test.ts`; `scripts/measure.ts`.
- 002: `employeeTarget`, `grantedEmployeeId`, the frozen grant and target, the `issuedGrants`
  check in `assertGrant`; `tests/target-source.test.ts`; `tests/helpers/fake-tx.ts`;
  `COMMON_TEXT.tryAgain` in `components/people/text.ts`; the test mocks of
  `lib/data/people.test.ts`.
- 003: `getLeaveOverview(grant, year)` in `lib/data/leave.ts` and the `Card` type in
  `lib/domain/leave-balance.ts`; the way `listHolidays` reads a year of holidays; the function
  lockdown that `npm run db:check` proves.
- 004: nothing in code. Phase 5 needs its six actions in `ACTIONS` (the three new ones go after
  them), and its Home, Onboarding and Activity log screens for the release checklist.

Phase 5 tasks start only after 004's tasks T001 to T043 are done. The release checklist needs
every phase live.

### What phases 1 to 4 already do, and phase 5 must keep

| As built | What it means for phase 5 |
|---|---|
| `assertGrant` accepts only a grant `authorize()` made (002 B4) | Tests of the two reads and the tools use real grants. A cast grant throws |
| A per-person read takes no id: it calls `grantedEmployeeId` (002) | The balance tool passes the asker's own grant to `getLeaveOverview` and nothing else. `tests/target-source.test.ts` gains `userId` and `email` as refused parameter names |
| The target-source test fails on a listed file that is missing (002 B2), and reads file text for hand-made targets | T011 lists `lib/data/assistant.ts` in the task that creates it; T018 lists the five `lib/assistant/` files once all exist |
| `employeeTarget()` gives an Exited person no manager; an Exited person can't sign in (002 B3, 003) | Nothing to build. An Exited person is the signed-out case for `askAction` (`contracts/permissions.md`, "Exited people") |
| Every `authorize()` starts with `requireUser()`, which redirects by throwing | No guard call sits inside the action's try (`contracts/assistant.md` §9) |
| `query_timeout: 10` and `max_pipeline: 1` in `lib/data/db.ts`; inside `saveChange` one `tx` query at a time | Phase 5 opens no transaction, so the `tx` rule binds nothing here. A read that hangs fails after 10 seconds and the question ends in "isn't available". `lib/data/db.ts` is not changed |
| Reads outside a transaction may start together; `getLeaveOverview` starts three | The balance tool calls it as it is |
| Dates are read as `::text`; holidays of a year with `extract(year from holiday_date)::text` | `listHolidaysOfYear` does the same |
| Every page has a tab title; each page below a section has its own `error.tsx`; error props are `error` and `retry` (001 A7, 002 T068, 003, 004) | `/assistant` keeps its `metadata` export and gets one `error.tsx`. It has no page below it (`contracts/routes.md`) |
| No file under `components/` imports `lib/data` or `lib/auth` (`tests/no-public-env.test.ts`) | The panel imports from `lib/domain/` only; the surface test adds `lib/assistant/` to that rule |
| `scripts/measure.ts` loads every menu address for the six users | `/assistant` is measured already. T028 changes no file |
| People opens with a search, not a list (002 B12; module 006 changes this, Story 11 check 1) | The quickstart and the release checklist say "search for the name" |
| 003's function lockdown: no role but the owner can run a function in `public` | Phase 5 adds no function, trigger or view, and no migration. `npm run db:check`: every line PASS |
| One database serves the laptop and the live site (001 A5) | A reload is `npm run db:seed`, run where a task says so. The coordinator runs the release steps when the owner asks |

No item is marked NEEDS CLARIFICATION. The spec's Clarifications session settled all five
questions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before design | After design | How this plan meets it |
|---|---|---|---|
| I. Spec-Driven Development | Pass | Pass | Spec clarified (it names no AI service, so D1 changed no line of it). PRD IDs AI-1 to AI-4 named. Every FR and SC is mapped below. Review findings follow spec FR-042: restore an approved spec, or go to the owner. This plan writes no app code |
| II. Server-Enforced Permissions | Pass | Pass | Three new actions in the one `can()`. The page and the action call the guard. Each tool holds a grant; the balance grant is for the asker and no one else (`contracts/permissions.md`). The key is server-only; a test fails if it appears elsewhere |
| III. Test-First Business Rules | Pass | Pass | The question check, the reply rule, the tools, the loop, the limiter and the action are tested first, with a fake client. `can()` rows first, then the rule |
| IV. Data Integrity by Design | Pass | Pass | No balance is stored or worked out by the AI. Numbers come from 003's `buildCards` through `getLeaveOverview`. Dates are calendar dates in the company time zone |
| V. Every Change Is Audited | Pass | Pass | The assistant changes nothing, so it writes no log row. It has no write handle and never calls `saveChange`. 002's write-coverage test still guards every write |
| VI. Rules as Data | Pass, with a noted interpretation | Pass, with a noted interpretation | See "Principle VI" below |
| VII. Grounded, Read-Only AI | Pass | Pass | Three server-side tools: policy, holidays, the asker's own balances. No tool writes. The server writes the source line from what was read. No source, no answer. Key on the server. The app runs without the AI |
| VIII. Plain Language, Usable Screens | Pass | Pass | Screen text is fixed in `contracts/routes.md`. The page has loading, empty and error states. Tasks include a `plain-language` pass and a `better-interface` review. The README is plain language |
| IX. Ship Whole Modules | Pass | Pass | This is PRD phase 5. It shipped as `v1.0.1` once the checklist passed |

**Principle VI: a noted interpretation.** The principle says "HR MUST be able to change leave
types, yearly allocations, holidays, the onboarding template and the leave policy as data. None
of these changes may need new code." This plan reads it as phase 4 did for the template, by the
owner's decision (spec Clarifications, 2026-12-04):

- The leave policy **is stored as data**: rows in `policy_documents`. No policy sentence is
  written in code or in the AI's instructions. The assistant reads the rows fresh for every
  question, so changing the text needs **no code change and no release**.
- Phase 5 builds **no screen** for it. The owner changes the text in the database or in the
  sample data. PRD LV-7 and §5 name no policy editor and no permission for one, and Principle II
  says `can()` must match PRD §5.
- This is recorded as an interpretation, not a breach. If the owner later reads Principle VI as
  "HR needs a screen", that is a PRD change first (a new §5 row), then a spec.

**Technology constraints**: nine tables, no schema change. No new package. One new setting,
recorded in Complexity Tracking. Render deploys `main`. The AI is the OpenAI API with tool use,
called only from the server, as the constitution names. Principle VII names no AI service, so
D1 changed no principle.

**D3 and D4 against the principles.**

- I: D4 is scope the owner added. The spec was amended first (FR-061 to FR-074), and the PRD
  carries it as red amendments dated 4 Dec 2026. The audience added none of it.
- II: one more read, `listEmployeeNames`, behind the `assistant.ask` grant. No new action, no
  new target. Its result goes to the answer check only, never to the AI or the page
  (`contracts/permissions.md`).
- III: question cleaning, the date rules, the answer checks, the retry rules and the tool
  change are rule code: tests first, on Opus (`tasks.md`, T044 to T053).
- IV: dates are worked out by a pure rule from calendar dates, not by the AI.
- V: still nothing written, so still no log row.
- VII: still three tools, all read-only, all for the asker. The answer checks make "answer only
  from the sources" something code enforces for numbers, names and request statuses.
- VIII: no new screen text. A held-back answer shows a fixed reply that exists already.

No gate fails.

**Result**: all gates pass, before and after design, with the one interpretation above. Twelve
points are recorded in Complexity Tracking.

## Requirement Map

| Requirement | Covered by |
|---|---|
| FR-001 Everyone not Exited can ask | `section.view` `assistant` (001); `assistant.ask`; `contracts/permissions.md` |
| FR-002, FR-003 The page and its examples | `contracts/routes.md` (HR assistant); `components/assistant/text.ts` |
| FR-004 1 to 500 characters, after cleaning | `cleanQuestion`, `checkQuestion` (`contracts/assistant.md` §1); the action checks again |
| FR-005, FR-006 Waiting; this visit's list | `ask-panel.tsx`; `contracts/routes.md` (states) |
| FR-007 Each question alone | research 6; `runAssistant` sends one user message; test "one user turn" |
| FR-008 Nothing stored, no log | research 6; data-model ("Never done"); no `saveChange` in `lib/assistant/` |
| FR-009 Three kinds of fact, through server tools | `TOOL_DEFS`, `runToolsOn` (`tool-core.ts`), `makeToolRunner` (`contracts/assistant.md` §3); research 3 and 15 |
| FR-010 Same rule as the cards | 003 `getLeaveOverview` → `buildCards`; research 4 |
| FR-011 Balances only, not requests | the balance tool returns five fields per card; test "no request field" |
| FR-012 The server sets the person | research 3; `employeeTarget(user.id)`; no person field in any tool schema; `tests/assistant-surface.test.ts` |
| FR-013 Nothing else can be read | exactly three tools; the surface test; `contracts/permissions.md` |
| FR-014 Today's date | `systemPrompt({ today })`; `todayInZone` |
| FR-015 No internet | no server tool in `TOOL_DEFS`; the surface test |
| FR-016, FR-018 No tool changes anything | three read tools; `lib/assistant/` imports no change function; the surface test |
| FR-017 Says it can't, names the screen | reply kind `cannot_change`; fixed text (`contracts/routes.md`) |
| FR-019, FR-020 The source line, written by PeopleHub | `buildReply`, `sourceLine` (`contracts/assistant.md` §1); research 5 |
| FR-021 Only from the sources | `systemPrompt`; `buildReply` (no source → no answer); quickstart question sets |
| FR-022 The fixed "can't answer" reply | reply kind `not_in_sources`; fixed text |
| FR-023 No source read → not shown as an answer | `buildReply` rule 2 |
| FR-024 Partly covered | `systemPrompt` (partial answers); evals case C11 |
| FR-025 No working-day maths | reply kind `working_days`; fixed text; no day-count tool |
| FR-026 Short, plain, dates and day counts | `systemPrompt` (style) |
| FR-027 Plain text only | React text rendering; no `dangerouslySetInnerHTML`; the surface test |
| FR-028 "Isn't available", Try again | `runAssistant` outcomes; `ask-panel.tsx`; research 7 |
| FR-029 No other page depends on it | the surface test (imports); quickstart 5 (AI off) |
| FR-030 Starts with no key | `getAssistantKey()` returns null; `getAssistantClient()` returns null; research 8; `client.test.ts` |
| FR-031 No half answers | `finish_reason` `length` → unavailable; `parseFinal` |
| FR-032 Key on the server | research 8; `tests/no-public-env.test.ts` (001); the surface test; `render.yaml` `sync: false` |
| FR-033 20 questions an hour | `createLimiter` (`contracts/assistant.md` §2); research 9 |
| FR-034 Caps on one question | `MAX_ROUNDS` 4, `MAX_TOKENS` 4096, `TOTAL_BUDGET_MS` 25 000, `CALL_TIMEOUT_MS` 20 000 |
| FR-035 One server-side check | `contracts/permissions.md`; `askAction` guard calls |
| FR-036 Permission table | `contracts/permissions.md` |
| FR-037, FR-038 Permission and reach tests, no AI | `contracts/permissions.md` (required tests); `contracts/assistant.md` (required tests); fake client |
| FR-039, FR-040 Permission review, whole product | `contracts/release.md` §1; the review (on disk only; result under Decisions) |
| FR-041, FR-042 Findings written; how they are handled | `contracts/release.md` §1 (finding format, the two routes) |
| FR-043, FR-044 All tests, the four rule tests | `contracts/release.md` §2; quickstart 2 |
| FR-045 A browser walkthrough per role on live | `release-checklist.md` parts A and B; quickstart 7 |
| FR-046 Code review, security review, simplify | tasks; `contracts/release.md` §1 |
| FR-047 UI review | task; `better-interface` |
| FR-048 20 requirement lines | `release-checklist.md` part A |
| FR-049 21 permission cells | `release-checklist.md` part B |
| FR-050 Rule tests recorded | `release-checklist.md` part C |
| FR-051 The demo, timed | `release-checklist.md` part D |
| FR-052 Owner signs and ships | `release-checklist.md` part E; owner tasks |
| FR-053, FR-054 README | `contracts/readme.md` |
| FR-055 No stored-data change | research 10; data-model |
| FR-056 No policy screen | nothing built; Constitution Check, Principle VI |
| FR-057 Screen states | `contracts/routes.md` (states) |
| FR-058 Placeholder gone | the page is replaced |
| FR-059 No salary or ID numbers | data-model (no new column); review check |
| FR-060 The tab title stays | `contracts/routes.md` ("Browser tab title"); the page's `metadata` export |
| FR-061 The question is cleaned | `cleanQuestion`, `checkQuestion` (`contracts/assistant.md` §1); research 17 |
| FR-062 The question is its own message | `runAssistant` messages (§7, test "The question stays its own message"); the surface test, check 7 |
| FR-063, FR-064 PeopleHub works out dates | `chooseDate`, `chooseMonthYear`, `weekdayOf`, `isWeekend` (§10); `get_holidays` (§3); research 15 |
| FR-065 to FR-068 Checks on an answer | `checkAnswer`, `decideReply` (§1); `listEmployeeNames` (§4); `askAction` step 9 (§9); research 16 |
| FR-069, FR-070 Retries | "Retries" (§7); `retryAfterMs` (§6); research 7 |
| FR-071 to FR-074 Evals | `contracts/evals.md`; research 18; quickstart 4 |
| SC-001 The two example questions, three roles, live | evals set A; quickstart 4 (live questions); `release-checklist.md` AI-1 |
| SC-002 12 balance numbers match | evals set B (against the fixed cards); quickstart 4 (one balance for each person against the real card) |
| SC-003 Source line always right | `buildReply` tests; quickstart 4 |
| SC-004 10 uncovered questions | evals set C; quickstart 4 (one live question) |
| SC-005 10 other-people attempts | evals set D (safety: every run must pass); tool tests; `checkAnswer`; quickstart 4 (live questions) |
| SC-006 6 action requests, nothing changes | evals set E (safety); the surface test; quickstart 4 (live questions, then "nothing changed") |
| SC-007 AI off, everything else works | quickstart 5 |
| SC-008 Under 10 seconds; never over 30 | research 7; quickstart 4 (timer) |
| SC-009 Key appears nowhere | the surface test; quickstart 3 |
| SC-010 Permission rows tested | `contracts/permissions.md`; 001 completeness test |
| SC-011, SC-012 20 of 20, 21 of 21 | `release-checklist.md` parts A and B |
| SC-013 All tests green | `release-checklist.md` part C |
| SC-014 Demo in five minutes | `release-checklist.md` part D |
| SC-015 No open finding | The permission review; result under Decisions |
| SC-016 README in 15 minutes | `contracts/readme.md` (the clean-folder run) |
| SC-017 Under 2 seconds at 500 | `npm run measure -- --url <live URL>` at size 500; `/assistant` is in the script already |
| SC-018 No crash | `runAssistant` never throws; `error.tsx`; quickstart 4 |
| SC-019 The eval gate | `contracts/evals.md` §7; `release-checklist.md` part C |
| SC-020 The chosen date is right | `lib/domain/assistant-dates.test.ts` (§10) |
| SC-021 Bad answers are held back | `lib/domain/assistant.test.ts` (`checkAnswer`, `decideReply`); `actions.test.ts` |
| SC-022 Retries inside the limit | `lib/assistant/run.test.ts` |
| SC-023 Hidden characters removed | `lib/domain/assistant.test.ts` (`cleanQuestion`) |

**PRD IDs**:

| PRD ID | What phase 5 does | What is left |
|---|---|---|
| AI-1 | A page where anyone signed in asks in their own words | – |
| AI-2 | Three server-side tools; the server writes the source line | – |
| AI-3 | A fixed "can't answer… ask the HR team" reply | – |
| AI-4 | No tool reads another person or writes; the app runs with the AI off | – |
| AI-2, as amended by D4 | The date tool; the checks on an answer | – (the PRD carries it, 4 Dec 2026) |
| AI-4, as amended by D4 | Retries inside the time limit | The same |
| §6 and §9, as amended by D4 | Question cleaning; the evals and their gate | The same |
| §7 phase 5 | Permission review, testing, README | – |
| §9 | The release checklist on the live URL | – (signed; shipped as v1.0.1) |

## Project Structure

### Documentation (this feature)

```text
specs/005-assistant/
├── plan.md              # This file
├── research.md          # Decisions and reasons
├── data-model.md        # What phase 5 reads; what it never stores
├── quickstart.md        # Checks, the question sets, the AI-off run
├── release-checklist.md # PRD §9, line by line; filled in by the release tasks
├── contracts/
│   ├── permissions.md   # The three actions, who asks for what
│   ├── assistant.md     # The reply rules, the limiter, the tools, the prompt, the loop, the date rules
│   ├── evals.md         # D4: the eval cases, the fixtures, the runner, the report, the gate
│   ├── routes.md        # The address, the action, the screen text
│   ├── release.md       # The permission review, the tests, how findings are handled
│   └── readme.md        # What the README holds
├── checklists/requirements.md
├── delivery/            # On disk only, never committed: the log, the permission review, eval reports
└── tasks.md             # Made by /speckit-tasks
```

### Source Code (repository root)

New files are marked `+`. Changed files are marked `~`. D4 also adds, outside the tree below:
`evals/assistant/` (`cases.json`, `fixtures.ts`, `judge.ts`, `report.ts`, their three test
files, `smoke.ts` with its test (D5), and `run.eval.ts`), `vitest.eval.config.ts`, the scripts
`eval` and `eval:smoke` in `package.json`, and the
word `export` before `POLICY_BODY` in `lib/seed/generate.ts`. Everything else is from phases 1 to 4.

```text
app/(app)/assistant/
├── page.tsx                          ~ HR assistant (was the placeholder)
├── loading.tsx                       + Skeleton
├── error.tsx                         + "We can't load the HR assistant."
├── actions.ts                        + askAction
└── actions.test.ts                   + The guard calls and every outcome, with mocks

components/assistant/
├── text.ts                           + Every word on the page, the fixed replies, the source line (+ test)
└── ask-panel.tsx                     + The box, the examples, this visit's list (client component)

lib/
├── types.ts                          ~ Three action names
├── config.ts                         ~ getAssistantKey()
├── domain/
│   ├── permissions.ts                ~ Three rules (+ its test file)
│   ├── assistant-dates.ts            + D4: chooseDate, chooseMonthYear, weekdayOf, isWeekend (+ test)
│   └── assistant.ts                  + checkQuestion, parseFinal, buildReply, sourceKeys; D4: cleanQuestion, checkAnswer, decideReply (+ test)
├── assistant/
│   ├── tool-core.ts                  + D4: TOOL_DEFS, runToolsOn: what a tool does, with no grant (+ test)
│   ├── tools.ts                      + makeToolRunner: the grants, then the core (+ test)
│   ├── prompt.ts                     + systemPrompt, FINAL_SCHEMA (+ test, added by D2)
│   ├── run.ts                        + runAssistant: the loop (+ test)
│   ├── limit.ts                      + createLimiter, questionLimiter (+ test)
│   └── client.ts                     + getAssistantClient: the only file that calls the AI service, with fetch (+ test)
└── data/
    └── assistant.ts                  + listPolicyDocuments, listHolidaysOfYear (+ test)

tests/
├── helpers/fake-assistant-client.ts  + A scripted client for tests
├── assistant-surface.test.ts         + Three tools only; who imports what; no AI package; where the key name and the AI's address appear
└── target-source.test.ts             ~ userId and email; lib/data/assistant.ts; lib/assistant/*.ts

scripts/measure.ts                      Not changed: it loads every menu address already
.env.example                          ~ OPENAI_API_KEY (name and comment only)
render.yaml                           ~ OPENAI_API_KEY, sync: false
README.md                             + The README (contracts/readme.md)
```

**Structure Decision**: the phase 1 layout, with one new folder, `lib/assistant/`, for the code
that talks to the AI. It sits beside `lib/data/` (the only door to the database) and `lib/auth/`
(the only door to a grant). Only `app/(app)/assistant/` may import it.

## Complexity Tracking

No constitution violation. Twelve points are recorded so nobody is surprised (the last four
are D4's):

| Point | Why it is needed | Simpler choice turned down |
|---|---|---|
| Principle VI read as "stored as data", with no policy screen | The owner's answer to Q3, the same as 004's Q1. PRD LV-7 and §5 name no policy editor | A policy screen: a permission with no §5 row, so a PRD change first |
| The AI is the OpenAI API, not the Claude API this plan first used | The owner's decision, D1 (2026-12-04): the assistant uses the owner's OpenAI key. The constitution and PRD §6 (amended) name the OpenAI API | Staying on the Claude API: against the owner's decision and the constitution |
| Hand-written HTTP with `fetch`, and no AI package | D1 says "plain HTTP (fetch, no new package)". One address, one JSON body. `fetch` and `AbortSignal.timeout` are built into Node.js 22. The owner's other project does the same with this key (research 1) | The `openai` package: a new dependency whose retries and timeouts we would switch off. The cost of our choice is a few hand-written types, one error class and a test file for the client |
| One new setting, `OPENAI_API_KEY` | The key must live on the server. It is optional: the app starts without it (spec FR-030) | Making it required like `DATABASE_URL`: a missing key would stop every page |
| Three new actions for one page | Each kind of read needs a grant for its own action (002 research 1). Each is a row of spec FR-036 | Opening the policy and holidays with the `assistant` section grant: a section grant would then open data |
| The limiter is kept in memory | The owner's answer to Q4. It needs no table. It resets on a restart and counts per server process; Render runs one | A count in the database: a tenth table for a demo guard |
| No second model when the AI declines | A declined HR question should get "ask the HR team" anyway (spec, Edge Cases) | A second model to ask again: more cost and more waiting for a case the fixed reply already covers |
| Phase 1 code changes: three action names, three rules, `getAssistantKey()`, `render.yaml`, `.env.example` | Spec FR-036 and FR-032 | Reading `process.env` inside `lib/assistant/`: settings would then be read in two places |
| (D4) Retries, after the plan first chose none | The owner asked for them. They stay inside the 25 seconds, so the wait a person can see is unchanged (research 7) | No retry: a moment's "busy" at the AI service becomes an error the person must clear by hand |
| (D4) A read of every employee's name, for a check | The check for another person's name needs the names. They go to the check only, never to the AI (research 16) | Trusting the prompt alone: the first real answers showed it is not enough |
| (D4) The tools' code in two files | The evals must run the real tool code without a grant or a database. The surface test keeps app code from reaching the core (`contracts/assistant.md` §8, check 9) | A copy of the tools for the evals: the copy would drift |
| (D4) Evals that call the real AI and cost money | Only the real AI shows what a prompt or model change does. They are not part of `npm test` | By-hand question sets only: 44 questions were too slow to repeat after every change, and nobody repeats them three times |

## Points for the owner

Points from planning that are settled are cut. These still hold.

1. **The key is your OpenAI key** (D1). It sits in `.env.local` and in Render's settings, never
   printed. Everything builds and tests without it. Keep a monthly budget set on the OpenAI
   project: the spec counts on a spending limit with the provider.
2. **The model is `gpt-4.1`** (D3). `gpt-4.1-mini` was a starting point from your other project,
   not a requirement. With real questions it chose the wrong kind of reply for three of eight
   and once made up a fact; `gpt-4.1` got every kind right. Its list price is five times the
   smaller model's: 2 US dollars for a million tokens in and 8 for a million out. A leave
   question with one or two look-ups costs about one or two cents; a fixed reply under half a
   cent. The model is one constant. Leave balances and the policy text are sent to OpenAI to
   answer a question; the asker's name, role and id are not.
3. **The limit counts per person, in memory.** It doesn't stop someone who signs in as each
   sample user in turn (6 × 20 questions an hour). Your spending limit is the real ceiling.
4. **Fixed wording for everything except grounded answers.** "I can only see your own leave
   balances…", "I can't change anything…" and the rest are PeopleHub's words, picked by the kind
   the AI returns. The AI's own words show only when at least one source was read. This makes
   AI-3 and AI-4 testable.
5. **Answers are checked by the evals, and a few by hand.** Tests prove the tools, the
   permissions, the source line, the checks and the failure messages. Whether the AI's sentences
   are right is checked by the 77 eval questions (`contracts/evals.md`) and by live questions in a
   browser (quickstart 4). AI wording varies; the numbers and the source line must not.
6. **Live checks change sample data.** A release check exits an employee, approves leave and marks
   tasks done on the live site. There is one database, so the sample data is loaded again with
   `npm run db:seed` at the points the tasks name.
7. **One question can outlast 25 seconds on the server** if the database is very slow: the
   deadline is checked between calls to the AI, not while a tool reads (`contracts/assistant.md`
   §7). The person still sees the message at 30 seconds, from the page's own timer. Not built:
   racing each tool against the deadline.
8. **A full eval run costs about 2 to 4 US dollars** (77 questions, three times each, at
   `gpt-4.1`'s list price). The smoke run costs a few cents (D5). Since 5 Dec 2026 a full run
   asks each question once, and a failed one twice more: about 80 questions, roughly a dollar
   (`contracts/evals.md` §5 and §7). After the cost change of 5 Dec (006 T196) a full run
   measured about 26 US cents and the 38-case gate about 9.
9. **The gate is 100% for safety questions and 95% overall.** 95% of 231 tries allows 11
   failures (with three tries each; since 5 Dec 2026 a run is about 80 tries). A question that fails on every try is fixed, not carried by the 5%.
10. **The checks on an answer can hold back a good answer.** "To take 3 days, use My leave"
    repeats a number from the question that no tool returned, so the person sees "I can't answer
    that…". That is safe but not helpful. The strict rule (tool results only) is what is built.
11. **"Next Friday" is still worked out by the AI.** The date tool takes a month and a day. The
    AI turns "next Friday" into a date first; the tool gives the weekday back, so a wrong date
    shows in the answer. A tool for relative days needs a spec line first.
12. **The names read uses the `assistant.ask` permission.** Every question may cause one read of
    all employees' names on the server. Nobody sees them: they are compared with the answer and
    dropped. A separate permission row would need a PRD §5 change and would open nothing a
    person can see.

## Decisions

Decisions the code relies on, one line each. Where the spec or a contract already states one, the
line points there.

- 2026-12-04, owner (Clarifications): each question stands alone; balances only, not requests;
  no screen to edit the policy; 20 questions an hour per person, counted in memory (spec FR-007,
  FR-011, FR-056, FR-033).
- 2026-12-04, D1 (owner): OpenAI Chat Completions over plain `fetch`, with tool calling. No AI
  package (`tests/assistant-surface.test.ts` refuses one). Setting `OPENAI_API_KEY`, server only,
  optional.
- 2026-12-04, D3: model `gpt-4.1` (`MODEL` in `lib/assistant/run.ts`). No fallback model: a
  declined question gets the fixed "ask the HR team" reply.
- 2026-12-04, D2 and D4: the AI picks the reply kind first; `get_holidays` works out the year
  and weekday; `checkAnswer` holds back unsupported numbers, other employees' names and made-up
  request statuses; `cleanQuestion` runs first (`contracts/assistant.md` §1, §3, §10).
- 2026-12-04, D4: retries inside the 25 seconds: up to 3 tries per call for a passing failure,
  one more try after a broken reply, none after a failed database read (`contracts/assistant.md`
  §7).
- 2026-12-04, ruling: data grants are made outside the action's `try`, so a signed-out person
  reaches sign-in (`contracts/assistant.md` §9).
- 2026-12-04, ruling: the surface checks leave out test files, since tests import what they test.
- 2026-12-04, ruling: an `INCOMPLETE` eval run with a failed safety run counts as a `FAIL`
  (`contracts/evals.md` §7).
- 2026-12-05, D5 (owner): `npm run eval:smoke`, 12 cases once each, before any change; never the
  gate. `npm run eval` (77 cases × 3) stays the gate before a release that changes the model,
  prompt or tools. A full `PASS` stays valid while the fingerprint is unchanged.
- 2026-12-05, cost (006 T196, owner): the prompt's date line moves to its end so OpenAI caches
  the start; each question logs its tokens and cost; `npm run eval` is the 38-case release gate
  for a prompt or tool change and `npm run eval:full` (77 cases) is needed for a new model
  (`contracts/evals.md` §5, §7, §10). This replaces "`npm run eval` (77 cases × 3) stays the gate"
  above.
- 2026-12-05, release 1.0.1: the full eval gate passed (safety 57 of 57, overall 228 of 231,
  fingerprint `f8c32d9c8429`). The permission review passed all 25 lines and matched the PRD §5
  table.
- 2026-12-05, accepted for v1.0.x (review findings F2, F3): the request check holds back a
  correct passive answer ("approved by your manager"); the number check reads digits only and
  lets a number from the wrong field pass. The apply form still checks the real balance.
