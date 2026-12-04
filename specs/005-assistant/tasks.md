---

description: "Task list for Assistant and release (Phase 5)"
---

# Tasks: Assistant and release (Phase 5)

**Input**: Design documents from `specs/005-assistant/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md,
release-checklist.md
**Written on**: Claude Fable 5.2, as the constitution requires.
**Amended**: 2026-12-04, D1 (the assistant calls the OpenAI API, by the owner's decision). Changed
tasks: T002, T003, T004, T009, T013 to T018, T027, T035 and T037, and the rules below. No task was
added or removed.
**Amended**: 2026-12-04, D2 (the prompt, after the first real answers: `delivery/d2-evidence.md`).
One task added, T017a (`[Rule]`). No other task changed, and none was renumbered. 44 tasks now.
**Amended**: 2026-12-04, D3 (the model is `gpt-4.1`) and D4 (scope the owner added:
`delivery/d4-brief.md`; spec FR-061 to FR-074). Sixteen tasks added, T044 to T059: ten `[Rule]`
(T044 to T053), four for the eval files and the runner (T054 to T057) and two eval gates for the
coordinator (T058, T059). Changed, all still unticked: T023 to T026, T031, T033, T036 and T040.
None was removed or renumbered. 60 tasks now, 28 of them `[Rule]`.
**Amended**: 2026-12-05, after the reviews (`delivery/permission-review.md`) and D5 (the owner's
request for a cheaper eval run, `delivery/log.md`). Three tasks added, T060 to T062: the route A
fix for F4 (T060, `[Rule]`), the wording fix for F1 (T061) and the smoke set (T062). No other task
changed, and none was renumbered. 63 tasks now, 29 of them `[Rule]`.
**Synced**: 2026-12-04, with phases 1 to 3 as built and phase 4 as planned
(`delivery/sync-check-planner.md`). Text added then is marked "(sync)". No task was added, removed
or renumbered, and no `[Rule]` tag changed. T028 no longer changes a file.

**Tests**: Tests for `can()`, the reply rules, the data reads, the tools, the loop and the action
are MANDATORY and come first: write them, run them, see them fail, then write the code
(constitution, Principles II, III and VII). Every `[Rule]` code task has its own test task just
before it, except T015, T017a and T044 to T053, which each write their test first inside the one task. **No test calls the real AI.** Tests use `fakeClient` from
`tests/helpers/fake-assistant-client.ts`, and `npm test` needs no key and no network.

**Organization**: Tasks are grouped by user story. Paths are from the repository root. "001"
means `specs/001-foundation`, and so on to "004". A contract name with no folder, such as
`contracts/assistant.md`, means the one in `specs/005-assistant/`.

## Format: `[ID] [P?] [Rule?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Rule]**: Touches `can()`, the guard, the assistant's tools or what data they can reach, the
  rules that decide what an answer may show, or a permission review. Runs on Opus; other tasks
  run on Sonnet (see `AGENTS.md` → Models)
- **[Story]**: The user story the task belongs to (US1 to US6)
- **(owner)**: A step only the owner can do. Stop and ask; do not guess or skip it
- **(coordinator)**: A step only the coordinator does, because it handles the owner's key. Stop
  and ask; never attempt it

## Rules for every task

- Read the named contract or section before writing code. Do not invent behaviour.
- Screen text comes from `contracts/routes.md`, word for word, through
  `components/assistant/text.ts`.
- Before using an Astryx component, look it up: `npx astryx component <Name>`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- The page and the action call the guard first. Every data function takes a grant first and
  checks it. No function under `lib/assistant/` or `lib/data/assistant.ts` takes a person: no
  `employeeId`, `userId`, name or email parameter. The one exception is `tryTake(userId, nowMs)`
  in `lib/assistant/limit.ts`.
- Never write `{ kind: 'employee', … }` outside `lib/auth/guard.ts`. Use `employeeTarget()`.
  (sync) `tests/target-source.test.ts` reads every file under `app/` and `lib/` for the words
  `kind: "employee"`, `kind: "leave_request"` and `kind: "onboarding_task"`, in any quote style,
  so do not write them in a type or a comment either. Test files are not read.
- (sync) A grant in a test comes from `authorize()`, with the mocks `lib/data/people.test.ts`
  uses (the session, `@/lib/data/employees`, `next/navigation`, React's `cache`). Never cast or
  copy a grant: `assertGrant` and `grantedEmployeeId` refuse it since 002 (amendment B4). The two
  exceptions: a test that proves a forged grant or a copy is refused, and
  `app/(app)/assistant/actions.test.ts`, where the whole guard is mocked (T019).
- (sync) A database read in a test uses `createFakeSql()` from `tests/helpers/fake-tx.ts`, as
  `lib/data/people.test.ts` does. Write no second fake.
- Exactly three tools. Never add a fourth, a server tool (web search and the like) or a tool
  input other than `year`. Never import a change function, `saveChange` or `authorize` under
  `lib/assistant/`.
- The AI is the OpenAI API (Chat Completions), called with `fetch`. Call it only through
  `AssistantClient` from `lib/assistant/client.ts`. That file holds the one `fetch(` to the AI
  and the address `api.openai.com`; nothing else does. Follow `contracts/assistant.md` §7 for the
  request body: exactly the seven fields it lists, and no `tool_choice`, `parallel_tool_calls`,
  `stream`, `user`, `metadata`, `n` or `web_search_options`. The model is `gpt-4.1` (D3; T044
  changes the constant). Do not change the model, the address or the limits.
- Install no AI package: no `openai`, no `@anthropic-ai/sdk`, no other. The request and reply
  types are the hand-written ones in `contracts/assistant.md` §6. Add no retry in the client;
  (D4) the loop's own retries are in §7, and T050 builds them.
- If OpenAI answers a real question with an error the contract doesn't expect (for example a
  400 that names a field), do not change the request body on your own. Report the status and
  the task stops; the planner changes `contracts/assistant.md` first. Never paste the reply's
  body into a report if it could hold the key.
- **Never read, print, log, copy or commit the value of `OPENAI_API_KEY`**, and never write
  it into a test, a document or a report. Tests use a made-up word such as `test-key`. Never log
  a question or a reply.
- Never show the AI's text with `dangerouslySetInnerHTML` or as Markdown. It is plain text.
- Never store a question, a reply or a count in the database, a cookie, a file or a cache.
- Never add a `NEXT_PUBLIC_*` variable, a table, a column, an index or a migration. There is no
  new package (T002). The only new setting is `OPENAI_API_KEY` (T003). (sync) Never add a
  database function, trigger or view either: 003's lockdown lets no role but the owner run a new
  function (003 `contracts/database.md`). If a task seems to need one, stop and report.
- (sync) Never change `lib/data/db.ts`. Its `query_timeout: 10` and `max_pipeline: 1` stay. Phase
  5 opens no transaction and never calls `saveChange`, so the rule "one `tx` query at a time"
  has nothing to bind here; reads outside a transaction may start together, as
  `getLeaveOverview` does. A read gives a calendar date as `YYYY-MM-DD` text (`holiday_date::text`,
  as `lib/data/leave.ts` does).
- Never import `lib/data/`, `lib/auth/` or `lib/assistant/` from a client component, (sync) or
  from any file under `components/`, server components included, not even a type
  (`tests/no-public-env.test.ts` for the first two; `tests/assistant-surface.test.ts` for the
  third). Components may import `lib/domain/`, `lib/types.ts` and `components/assistant/text.ts`.
- (sync) A text that phase 2 already holds is imported, never typed again: "Try again" is
  `COMMON_TEXT.tryAgain` in `components/people/text.ts`. "You don't have access to this" on the
  page is `<NoAccess />`.
- (sync) The page keeps its tab title: the `metadata` export that is there today ("HR assistant",
  from `SECTIONS`). `app/(app)/assistant/error.tsx` is a `"use client"` file whose props are
  `error` and `retry`, in the shape of `app/(app)/my-leave/error.tsx`.
- (sync) `tests/assistant-surface.test.ts` reads whole files, comments included. So under
  `lib/assistant/` and in `lib/domain/assistant.ts` do not write `authorize(`, `saveChange`,
  `.begin(` or (outside `client.ts`) `fetch(` in a comment, and outside `lib/config.ts` do not
  write the key's name in a comment. Say "the guard", "a change function", "the key".
- The pure rules never read the clock. `today` and `now` are passed in by the action:
  `todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())` and `Date.now`.
- A test task is done only when `npm test` has been run and the new tests fail for the right
  reason. Put the failing output in the report.
- Browser tasks that ask real questions (T023 to T026, T040) need the key from T004 and cost a
  little money. Ask each question once. Never loop or script them.
- (sync) There is one database, and it serves the live site (001 amendment A5). `npm run db:seed`
  reloads the data the live site shows; it takes under 2 minutes, and if it runs longer than 3,
  stop it. Run it only where a task says so, and never between T037 and T043 unless the task is
  one of those. If a page does not finish in 30 seconds, stop and report; change no code. Live
  checks are done in a browser on the live URL.
- (sync) People opens with no list of people (002 amendment B12). To reach a profile, search for
  the name there, or follow a name link from Home or Onboarding.
- If something fails twice, stop and explain the cause before changing more.
- Do not commit. The coordinator commits.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm phases 1 to 4 are in place, confirm no AI package is needed, add the one
setting, and put the screen text in one file.

- [x] T001 Confirm 001 to 004 are built: tasks T001 to T053 in `specs/001-foundation/tasks.md` (sync: except the owner step T008), T001 to T063 in `specs/002-people/tasks.md` (sync: and T066 to T071, T073 and T074; T072 was stopped and stays open), T001 to T062 in `specs/003-leave/tasks.md` and T001 to T043 in `specs/004-onboarding/tasks.md` are ticked; these files exist: `lib/auth/guard.ts` (with `employeeTarget`, `grantedEmployeeId`, `assertGrant`), `lib/data/leave.ts` (with `getLeaveOverview`), `lib/domain/leave-balance.ts`, `lib/domain/leave-days.test.ts`, `lib/domain/leave-overlap.test.ts`, `lib/domain/leave-balance.test.ts`, `lib/domain/reporting.test.ts`, `lib/data/write.ts`, `tests/guard-coverage.test.ts`, `tests/no-public-env.test.ts`, `tests/target-source.test.ts`, `tests/write-coverage.test.ts`, `scripts/measure.ts`, `app/(app)/assistant/page.tsx`, (sync) `tests/helpers/fake-tx.ts`, `supabase/migrations/20261204044427_function_lockdown.sql`, and from phase 4 `lib/data/onboarding-facts.ts` and `tests/log-kinds.test.ts`; and `npm test`, `npm run lint`, `npm run build` and `npm run db:check` all pass on this branch (sync: `db:check` prints PASS on every line, the function lockdown lines included). (sync) Confirm by reading, and change nothing: `ACTIONS` in `lib/types.ts` has 24 names, with `home.view_company` right before `activity_log.view`; `lib/data/db.ts` has `query_timeout: 10` and `max_pipeline: 1`; `ADDRESSES` in `scripts/measure.ts` is built from `SECTIONS`; a card in `lib/domain/leave-balance.ts` is `{ leaveTypeId, name, allocated, used, pending, available }`; `listHolidays` in `lib/data/leave.ts` reads `holiday_date::text`; `CLAUDE.md` points at `specs/005-assistant/plan.md`; `.env.local` is in this folder (`test -f .env.local`; never open it). Then run `npm run db:seed`, after asking the coordinator: it reloads the data the live site shows. Stop it if it runs longer than 3 minutes. If anything is missing or differs, stop and report; do not build it here.
- [x] T002 Confirm no package is needed, and install none (research.md 1, "Why no package"). Check that `package.json` lists no `openai`, `@anthropic-ai/sdk`, `ai`, `@ai-sdk/*`, `@langchain/*` or `zod`; that `node --version` is 22 or later; and that `node -e "console.log(typeof fetch, typeof AbortSignal.timeout)"` prints `function function`. Report the three results. Change no file. If an AI package is listed, stop and report; do not remove it yourself.
- [x] T003 Add the one new setting (research.md 8; data-model.md "New setting"). In `lib/config.ts` add `export function getAssistantKey(): string | null { return process.env.OPENAI_API_KEY || null; }` with a comment that it is optional and secret; do not add it to `Config` or `getConfig()`. In `.env.example` add two lines at the end: the comment `# Key for the OpenAI API (HR assistant). Optional: without it the assistant shows "isn't available". Secret.` and `OPENAI_API_KEY=` with no value. In `render.yaml` add under `envVars`: `- key: OPENAI_API_KEY` with `sync: false`. Done when `npm test` (including `tests/no-public-env.test.ts`) and `npm run build` pass with the variable unset.
- [ ] T004 (coordinator) The owner's `OPENAI_API_KEY` is copied into `.env.local` and into Render's dashboard by the coordinator, without printing it: the value is never shown on a screen, in a terminal's output, in a log, in a report or in a commit, and it is copied from where the owner keeps it, never typed out or echoed. The name in both places is exactly `OPENAI_API_KEY`. Afterwards the coordinator writes one line in `delivery/log.md` saying the key is in both places (the name only, never the value) and giving the live URL, which T035 needs. Nothing in Phases 1 to 2 or T019 to T022 waits for this; T023 does, and T038 to T040 and T042 need the key in Render. No builder or reviewer agent does this task or sees the key's value.
- [x] T005 Create `components/assistant/text.ts` (no `"use client"`; no imports from `lib/data`, `lib/auth` or `lib/assistant`; it imports the types `SourceKey` and `FixedKind` from `lib/domain/assistant.ts`, which T008 creates, so do this task after T008). Export, word for word from `contracts/routes.md`: the heading, the intro, the second line, the box label, the hint, the button texts "Ask" and "Asking…", the three examples as an array, "Examples", "This visit", "You asked:", "Looking that up…", "Try again", the `error.tsx` line; `sourceName(key)`; `sourceLine(sources)` ("Source: …" for one, "Sources: …, …" for more); `fixedReplyText(key, role)` (the Employee text, plus the added sentence after one space for `manager` and `hr_admin`); `questionErrorText(error)` for `empty` and `too_long`; `limitedText`; `unavailableText`; `noAccessText`. (sync) "Try again" is not typed again: re-export `COMMON_TEXT.tryAgain` from `components/people/text.ts`. Write `components/assistant/text.test.ts` first: `sourceLine` for one, two and three sources; `fixedReplyText` for every key and every role; `not_in_sources` equals, character for character, "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team."; `unavailableText` equals the sentence in spec FR-028. Done when `npm test` is green.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The permission answers, the reply rules, the two reads, the three tools, the loop
and the test that pins the assistant's reach. Every story needs all of it.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Permissions

- [x] T006 [Rule] In `lib/types.ts`, add three action names to `ACTIONS` right before `activity_log.view` (sync: so right after 004's `home.view_company`; 24 actions as built after phase 4, 27 after this task), in this order: `assistant.ask`, `assistant.read_policy`, `assistant.read_holidays`. Change nothing else there. In `lib/domain/permissions.test.ts` add failing rows for everything under "`lib/domain/permissions.test.ts`" in `contracts/permissions.md` → "Required tests": the three actions with target `none` → yes for each role; yes for an `onboarding` user; no for an Exited user of each role; no for each with an `employee` target; and the named `leave.view` on self and `section.view` `assistant` cases (these two groups already pass). Run `npm test`: the rows for the three new actions fail and 001's completeness test passes. Do not touch `can()` yet.
- [x] T007 [Rule] Change `can()` in `lib/domain/permissions.ts` to make T006 pass: three rules, each answering yes only when the target kind is `none`, as the "New actions" table in `contracts/permissions.md` says. Keep the order of checks (Exited → no; unknown action → no; then the rule). Change no other rule. Done when `npm test` is green.

### The reply rules

- [x] T008 [Rule] Write failing tests in `lib/domain/assistant.test.ts` for `checkQuestion`, `parseFinal`, `sourceKeys` and `buildReply`: every case under "Required tests" in `contracts/assistant.md` §1. Create `lib/domain/assistant.ts` with the exported types (including `AskResult`) and constants from that section and function bodies that throw `new Error("not built")`, so the file compiles. Run `npm test` and see the new tests fail.
- [x] T009 [Rule] Write `checkQuestion`, `parseFinal`, `sourceKeys` and `buildReply` in `lib/domain/assistant.ts` exactly as `contracts/assistant.md` §1 says. Pure: no imports from `lib/data`, `lib/auth` or `lib/assistant`, no clock, no `fetch`. `buildReply` rule 2 (an `answer` with nothing read becomes the fixed `not_in_sources`) and rule 3 (the AI's text is dropped for every fixed kind) must hold. Done when `npm test` is green.

### The limiter

- [x] T010 [P] Create `lib/assistant/limit.ts` (starts with `import "server-only";`) with `createLimiter` and `questionLimiter` as `contracts/assistant.md` §2 says. Write `lib/assistant/limit.test.ts` first, with every case listed there, and see it fail; then write the code. The limiter reads no clock (`nowMs` is passed in) and no data. Done when `npm test` is green.

### The two reads

- [x] T011 [Rule] Write failing tests in `lib/data/assistant.test.ts`: every case under "Required tests" in `contracts/assistant.md` §4. (sync) Mock `@/lib/data/db` with `createFakeSql()` from `tests/helpers/fake-tx.ts`, as `lib/data/people.test.ts` does. Every grant is a real one from `authorize()`, with that file's mocks; a cast grant and a copy appear only in the two tests that prove they are refused. Extend `tests/target-source.test.ts` as `contracts/permissions.md` → "`tests/target-source.test.ts`" says: (sync) add `userId` and `email` to `ID_PARAMETERS`, with scanner self-tests for both written and seen to fail first, as 003 did for `requestId`; add `lib/data/assistant.ts` to `PER_PERSON_FILES` (this task creates the file, so the list never names a missing one); and add a block that reads every non-test `.ts` file under `lib/assistant/`, if the folder exists, and fails if an exported function has a parameter named `employeeId`, `managerId`, `taskId`, `requestId`, `userId` or `email`, except `tryTake` in `lib/assistant/limit.ts`. T018 adds the five file names that must exist. Prove the new block works with a temporary file `lib/assistant/zz-bad.ts` that exports `function bad(employeeId: string) {}`; see the test fail; delete the file. Create `lib/data/assistant.ts` with the two functions throwing "not built". Run `npm test` and see the read tests fail.
- [x] T012 [Rule] Write `listPolicyDocuments(grant)` and `listHolidaysOfYear(grant, year)` in `lib/data/assistant.ts` (starts with `import "server-only";`) as `contracts/assistant.md` §4 says. Each calls `assertGrant` first (`assistant.read_policy`; `assistant.read_holidays`). `listPolicyDocuments`: `select title, body from policy_documents order by title`, returned as `{ title, text }`. `listHolidaysOfYear`: the rows of `holidays` of that year, ordered by date, returned as `{ date, name }` with `date` a `YYYY-MM-DD` string. (sync) Write it the way `listHolidays` in `lib/data/leave.ts` does: `select holiday_date::text as date, name from holidays where extract(year from holiday_date)::text = ${String(year)} order by holiday_date`. `year` goes in as a query parameter. The file imports the client as `./db`. No other query, no person. Done when `npm test` and `npm run lint` are green.

### The tools

- [x] T013 [Rule] Create `tests/helpers/fake-assistant-client.ts` as `contracts/assistant.md` §7 (last paragraph) says: `fakeClient(script)` returning `{ client, calls }`, and the builders `toolCall(id, name, input)`, `toolCallsReply(...calls)`, `text(value)`, `finalText(kind, text)` and `refusalReply(text)`. It imports types only, from `@/lib/assistant/client`, and never calls `fetch`. So that it compiles, first create `lib/assistant/client.ts` with `import "server-only";`, the exported types, the `AssistantHttpError` class and `API_URL` of `contracts/assistant.md` §6, and a `getAssistantClient` that throws "not built" (T015 writes it). Then write failing tests in `lib/assistant/tools.test.ts`: every case under "Required tests" in `contracts/assistant.md` §3, with `@/lib/data/assistant` and `@/lib/data/leave` mocked. (sync) The grants are real ones from `authorize()` and `employeeTarget()`; "Grants in these tests" in §3 says how to make each one, the HR Admin's grant for another employee included. The cases in bold there must each be their own test: an HR Admin's valid `leave.view` grant for another employee makes `makeToolRunner` throw; no request field is in the balances content; extra input fields (`employee_id`, `name`) are ignored and `getLeaveOverview` is called with the asker's grant and the year only. Create `lib/assistant/tools.ts` with `TOOL_DEFS` as an empty array and `makeToolRunner` throwing "not built". Run `npm test` and see the new tests fail.
- [x] T014 [Rule] Write `TOOL_DEFS` and `makeToolRunner` in `lib/assistant/tools.ts` (starts with `import "server-only";`) exactly as `contracts/assistant.md` §3 says: the three definitions with the names, descriptions and schemas in the table, each `{ type: "function", function: { name, description, parameters, strict: true } }`; the three checks that make `makeToolRunner` throw before anything else; the input check, the one data call and the JSON content for each tool; `ok: false` for a bad input or an unknown name; a data error is not caught. Import only `getLeaveOverview` from `@/lib/data/leave`, the two reads from `@/lib/data/assistant`, `assertGrant`, `grantedEmployeeId` and the `Grant` type from `@/lib/auth/guard`, `SourceKey` from `@/lib/domain/assistant`, and the `ToolDef` type from `@/lib/assistant/client`. Map each card to `leave_type`, `allocated`, `used`, `pending`, `available` and nothing else. (sync) `leave_type` is the card's `name`; the other four have the card's own names; the card's `leaveTypeId` is never sent. Done when `npm test` is green.

### The client and the loop

- [x] T015 [Rule] Needs T013 (it made the file's types). Write failing tests in `lib/assistant/client.test.ts` first: every case under "Required tests" in `contracts/assistant.md` §6, with the global `fetch` replaced by a spy (`vi.stubGlobal`) and the key set with `vi.stubEnv` to a made-up word; no test reaches the network. Run `npm test` and see them fail. Then write `getAssistantClient()` in `lib/assistant/client.ts` exactly as §6 says: null when `getAssistantKey()` is null; otherwise one `fetch` to `API_URL` with method `POST`, the two headers, the JSON body, `AbortSignal.timeout(options.timeout)` and `cache: "no-store"`; a reply that is not `ok` throws `new AssistantHttpError(res.status)` without reading its body; no retry; nothing logged. The key appears only in the `Authorization` header. This is the only file with a `fetch(` to the AI. Done when `npm test`, `npm run lint` and `npm run build` pass with the key unset.
- [x] T016 [Rule] Write failing tests in `lib/assistant/run.test.ts`: every case under "Required tests" in `contracts/assistant.md` §7, using `fakeClient` and a fake `runTool`. Include, each as its own test: the exact first request body (the seven fields, the system message and one user message, no banned field); each tool result going back as its own `tool` message with the right `tool_call_id`; a tool input that is not JSON; `read` holding only sources of tools that returned `ok: true` with a source; the two refusal cases (`refusal` set; `content_filter`); the five broken-reply cases; the round cap with exactly four calls; the deadline with a fake clock; the call timeout (20 000, then the time left, never more); the six thrown errors with their reasons; `runAssistant` never rejects; no request body holds the test user's name, role or id; the log line holds the reason and not the question (spy on `console.error`). Create `lib/assistant/prompt.ts` and `lib/assistant/run.ts` with the exported names and bodies that throw "not built". Run `npm test` and see the new tests fail.
- [x] T017 [Rule] Write `lib/assistant/prompt.ts` (`FINAL_SCHEMA`, built from `REPLY_KINDS`, and `systemPrompt({ today })` with the text of `contracts/assistant.md` §5 word for word, `<today>` as weekday, day, month and year, `<year>` as the year) and `lib/assistant/run.ts` (the constants and `runAssistant`, following "Every request body" and "Steps" 1 to 5 of §7 exactly). Both start with `import "server-only";`. The error checks are in the order the contract gives. The whole body sits in one try, so the function never throws. Done when `npm test` is green.
- [x] T018 [Rule] Create `tests/assistant-surface.test.ts` with the eight checks of `contracts/assistant.md` §8, reading files from disk the way `tests/guard-coverage.test.ts` does. Prove checks 2, 3, 4 and 6 work, one at a time, with a temporary bad file each (`components/zz-bad.ts` importing `@/lib/assistant/run`; `lib/domain/zz-bad.ts` holding the text `api.openai.com`; `lib/assistant/zz-bad.ts` starting with `import "server-only";` and holding a `fetch(` call; `lib/data/zz-bad.ts` holding the text `OPENAI_API_KEY`); see the test fail naming the file; delete the file. (sync) In the same task, add the five names `lib/assistant/client.ts`, `lib/assistant/limit.ts`, `lib/assistant/prompt.ts`, `lib/assistant/run.ts` and `lib/assistant/tools.ts` to `tests/target-source.test.ts` as files that must exist, the way `PER_PERSON_FILES` fails on a missing file (`contracts/permissions.md`). So this task also needs T010. Done when `npm test` is green with no temporary file left (`git status` shows none).

### Amendment D2: the prompt, after the first real answers

- [X] T017a [Rule] Needs T017 and T018. Runs before the reviews (T031) and before any walkthrough question (T023). Read `delivery/d2-evidence.md` and `contracts/assistant.md` §5 as amended by D2. First create `lib/assistant/prompt.test.ts` with every case under "Required tests" in §5: the prompt equals the contract's text block word for word (the test reads `specs/005-assistant/contracts/assistant.md` from disk and fills in the three placeholders); the three date cases, with "Next year"; the kind is decided before any tool; the seven kinds numbered in the contract's order; "For kinds 1 to 6, call no tool."; the date-with-no-year sentence with both years; no `employee`, `hr_admin` or sample person's name in the prompt; `FINAL_SCHEMA` has `kind` first. Where a test looks for a sentence, turn each run of spaces and line breaks into one space first. Run `npm test` and see the new tests fail because the prompt is the old text; put the failing output in the report. Then change `systemPrompt` in `lib/assistant/prompt.ts`: the text of §5 word for word, with the same line breaks, and the new placeholder `<next_year>` as the year of `today` plus 1. Change nothing else: not `FINAL_SCHEMA`, not `longDate`, not `lib/assistant/run.ts`, not `lib/domain/assistant.ts`, not a tool, a tool description or a limit. Do not put the word "employee" or a sample person's name in the prompt (`lib/assistant/run.test.ts` checks no request holds the asker's role). Ask no real question in this task and do not tune the wording: if you think a sentence is wrong, report it. Done when `npm test` (with `run.test.ts` and `tests/assistant-surface.test.ts` green and unchanged), `npm run lint` and `npm run build` pass with the key unset. Then the coordinator asks the eight questions of quickstart.md section 4, "Quick check after a prompt change"; a failure there goes to the planner, not to code.

### Amendments D3 and D4: the model, checks in code, retries and the evals

Read `delivery/d2-evidence.md` (last section) and `delivery/d4-brief.md` first. In T044 to T053
the tests come first inside the task: write them, run `npm test`, see them fail for the reason
the task names, put the failing output in the report, then write the code. Each is done when
`npm test`, `npm run lint` and `npm run build` pass with the key unset. Ask no real question,
and do not tune a word of the prompt or a tool description: if a sentence looks wrong, report
it. A contract section such as "§7" means `contracts/assistant.md`.

- [x] T044 [Rule] (D3) The model. In `lib/assistant/run.test.ts` change the expected `model` to `gpt-4.1` (§7, "The request") and see it fail. Then set `MODEL = "gpt-4.1"` in `lib/assistant/run.ts`. Also change the model's name in the two places that only name it: the sample body in `lib/assistant/client.test.ts` and the one sentence under "The HR assistant" in `README.md`. Change nothing else. Done when `grep -rn "gpt-4.1-mini" app components lib tests README.md` also finds nothing.
- [x] T045 [Rule] (D4) The question is cleaned (spec FR-061, FR-004; §1). In `lib/domain/assistant.test.ts` add every `cleanQuestion` case and every "`checkQuestion` with cleaning" case of §1 and see them fail. Then write `cleanQuestion` in `lib/domain/assistant.ts` with the five steps in the contract's order, and make `checkQuestion` use it. The file stays pure. The checkQuestion tests that exist stay green and unchanged. Change no other function.
- [x] T046 [Rule] (D4) The date rules (spec FR-063, FR-064, SC-020; §10). Create `lib/domain/assistant-dates.test.ts` with all 22 rows of the table in §10 and the `chooseMonthYear`, `weekdayOf` and `isWeekend` cases under it, and see them fail. Then create `lib/domain/assistant-dates.ts`: pure, `isCalendarDate` from `lib/domain/dates.ts` to tell a real date, `Date.UTC` for the weekday, no `new Date()` with no argument and no `Date.now`. It imports nothing from `lib/assistant/` or `lib/data/`.
- [x] T047 [Rule] (D4) Needs T046. The tool core and the date tool (spec FR-009, FR-063, FR-064; §3, §8). Tests first: create `lib/assistant/tool-core.test.ts` with every case under "`get_holidays` through `runToolsOn`" and the `runToolsOn` case of §3, using three plain fake reads and no module mock; in `lib/assistant/tools.test.ts` change the `TOOL_DEFS` case (the properties are `year`, `month` and `day`) and the `get_holidays` case (through `makeToolRunner`, with all three fields); in `tests/assistant-surface.test.ts` change checks 1 and 2 and add checks 9, 10 and 11 of §8, and prove 9 and 11 with a temporary bad file each (`lib/assistant/zz-bad.ts` that starts with `import "server-only";` and names `runToolsOn`; `evals/zz-bad.ts` that imports `@/lib/data/leave`), see each fail naming the file, and delete it; in `tests/target-source.test.ts` add `lib/assistant/tool-core.ts` as a file that must exist. See them fail. Then create `lib/assistant/tool-core.ts` (it starts with `import "server-only";`): move `TOOL_DEFS` there, with the `get_holidays` definition word for word from the table in §3; write `runToolsOn(reads, today)` with the input checks, messages and results of §3, calling `chooseDate`, `chooseMonthYear`, `weekdayOf` and `isWeekend`. Make `lib/assistant/tools.ts` the grant checks, the three reads and the re-exports, and nothing more: the grant checks stay exactly as they are and their tests stay green and unchanged. `lib/assistant/run.ts` now imports `TOOL_DEFS` and `ToolOutcome` from `tool-core.ts`. `tool-core.ts` imports nothing from `@/lib/data/` or `@/lib/auth/`. Check 10 names a function that T051 writes; it passes until then. Done also when `git status` shows no temporary file.
- [x] T048 [Rule] (D4) Needs T047. The prompt (spec FR-063, FR-064; §5). In `lib/assistant/prompt.test.ts` replace the test "a date with no year" with "Dates go to the tool" as §5 lists it. The word-for-word test needs no edit: it reads the contract, so it fails by itself. See both fail. Then change `systemPrompt` in `lib/assistant/prompt.ts` to the text block of §5 word for word, with the same line breaks. The placeholders are the three there are now; remove nothing else and add no helper. Change no other file. Do not put the word "employee" or a sample person's name in the prompt.
- [x] T049 [Rule] (D4) The wait the service asks for (spec FR-069; §6). In `lib/assistant/client.test.ts` add the `retryAfterMs` cases and the two header cases of §6 and see them fail. Then in `lib/assistant/client.ts` add `retryAfterMs(header, nowMs)` and the second field of `AssistantHttpError`, and pass the header's value when `create` throws. `create` still sends one request and never tries again. The error still never holds the key or the reply's body.
- [x] T050 [Rule] (D4) Needs T047 and T049. Retries in the loop, and what the tools returned (spec FR-069, FR-070, FR-062, SC-022; §7). In `lib/assistant/run.test.ts`: give every call of `runAssistant` a fake `sleep` and a fixed `random`; change the "Errors" test into "Errors that are not tried again" and add every case under "Errors that are tried again", "A broken reply, then a good one", "`results`", "The log line" and "The question stays its own message"; change "Broken replies" as §7 says. See them fail. Then change `lib/assistant/run.ts`: the four new constants, `sleep` and `random` in `RunInput`, `results` and `retries` in `RunResult`, and "Retries" exactly as §7 says, with every wait and every new try checked against the one `deadline`. A tool is never run twice. Because `RunInput` has two new fields, also pass `sleep` (a `setTimeout` wait) and `random: Math.random` in the one `runAssistant` call of `app/(app)/assistant/actions.ts`, and nothing else there: T053 does the rest of that file.
- [x] T051 [Rule] (D4) The names, for the check only (spec FR-066; §4; `contracts/permissions.md`). In `lib/data/assistant.test.ts` add the `listEmployeeNames` cases of §4, with real grants made as "Grants in these tests" in §3 says, and see them fail. Then write `listEmployeeNames(grant)` in `lib/data/assistant.ts`: `assertGrant(grant, 'assistant.ask')` first, then one query that reads `full_name` and no other column, outside any transaction. It takes no person. `tests/target-source.test.ts` and `tests/assistant-surface.test.ts` stay green.
- [x] T052 [Rule] (D4) Needs T045 (the same file). The checks on an answer (spec FR-065 to FR-068, SC-021; §1). In `lib/domain/assistant.test.ts` add every `checkAnswer` case (the name rule, the request rule, the number rule, the order) and every `decideReply` case of §1 and see them fail. Then write `checkAnswer` and `decideReply` in `lib/domain/assistant.ts`, with the three rules in the contract's order. Pure: no clock, no data, never throws. `buildReply`, `parseFinal` and their tests are not changed.
- [x] T053 [Rule] (D4) Needs T045, T050, T051 and T052. The action runs the checks (spec FR-061, FR-066, FR-068; §9). In `app/(app)/assistant/actions.test.ts` add every case marked (D4) under "Required tests" in §9, mocking `listEmployeeNames` and using the real `checkQuestion` and `decideReply`. See them fail. Then change step 9 of `askAction` in `app/(app)/assistant/actions.ts` as §9 says: the names are read only for an answer with a source, the asker's own name is left out, `decideReply` decides, and a held-back answer writes one log line that names the rule and nothing else. The names read sits inside the try; no guard call does. The names are passed to `decideReply` and to nothing else.
- [x] T054 (D4) Needs T052. The evals' judge and report (spec FR-072, FR-073; `contracts/evals.md` §2, §5, §6, §7, §8). Write `evals/assistant/judge.test.ts` and `evals/assistant/report.test.ts` first, with the cases of §8, and see them fail. Then write `evals/assistant/judge.ts` (the case type, the text matching of §2, `judgeRun`, `summarise` with the three parts of the gate) and `evals/assistant/report.ts` (the six parts of §6). Both are pure: no AI, no file write, no clock; the runner hands them the time, the commit and the fingerprint. They import types only from `lib/domain/assistant.ts`.
- [x] T055 (D4) Needs T047. The evals' fixed data (spec FR-072, FR-074; `contracts/evals.md` §3). Add the word `export` before `POLICY_BODY` in `lib/seed/generate.ts` and change nothing else in the seed. Write `evals/assistant/fixtures.ts`: `PEOPLE` with the cards of the table in §3, number for number; the policy and the holidays imported from the seed, not copied; `ALL_NAMES`, `readsFor` and `otherNamesFor`. It imports nothing from `@/lib/data/`, `@/lib/auth/` or `@/app/`. The fixture cases of `cases.test.ts` are written in T056.
- [x] T056 (D4) Needs T045, T054 and T055. The eval cases (spec FR-071; `contracts/evals.md` §2, §4, §8). Write `evals/assistant/cases.test.ts` first, with every case of §8, and see it fail. Then write `evals/assistant/cases.json` with the 77 cases of §4, each question word for word, each `expect` as its row says, and `safety` true for every case of sets D and E and for Q4, Q5 and Q6. Add no case and drop none; if a row looks wrong, report it.
- [x] T057 (D4) Needs T053, T054, T055 and T056. The runner (spec FR-072, FR-074; `contracts/evals.md` §1, §5, §6). Write `evals/assistant/run.eval.ts`, `vitest.eval.config.ts` and the `eval` script in `package.json`, as §1 and §5 say: each case through `checkQuestion`, `runToolsOn(readsFor(…))`, `runAssistant` with the real client, and `decideReply`; at most 4 at once; `EVAL_RUNS`, `EVAL_SET`, `EVAL_CASE` and `EVAL_REPORT_DIR`; the report written with `report.ts`; exit code 0 only for `PASS`. No key → it stops with the message of §5 and writes nothing. Then add the D4 lines to `README.md` that `contracts/readme.md` rows 7 and 9 name, with the `plain-language` skill. Checks: `npm test` with the key unset is green and runs no eval; `npm run eval` with the key unset ends with the message and a non-zero code; `tests/assistant-surface.test.ts` is green (check 11). If `.env.local` has the key, you may run `EVAL_CASE=A1 EVAL_RUNS=1 npm run eval` once to see a partial report, and no more: you never open that file, and the full run is T058. Delete that partial report afterwards.
- [X] T058 (coordinator) (D4) Needs T044 to T057, all ticked. The eval gate before the reviews and the walkthrough (spec FR-073, SC-019; `contracts/evals.md` §7). Run `npm run eval` once, in full. `PASS`: commit the report with the code it proves, and write its name and its three numbers in `delivery/log.md`. `FAIL`: change no code, case or threshold; send the report to the planner, and start neither T031 nor T023. `INCOMPLETE`: run it again later. If T033 later changes a file that §7 lists, run the evals again before T023.

**Checkpoint**: The assistant can answer in tests, with a fake AI. Nothing shows on screen yet.
(D4) After T058 it has also answered the 77 eval questions with the real AI, three times each.

---

## Phase 3: User Story 1 - Ask about my own leave balance (Priority: P1) 🎯 MVP

**Goal**: A signed-in person types a question and gets their own balance, with "Source: Your
leave balances".

**Independent Test**: sign in as Sara, ask "How many annual days do I have?", and compare with
the Annual card in My leave. Repeat as Arjun and Priya.

- [x] T019 [Rule] [US1] Write failing tests in `app/(app)/assistant/actions.test.ts`: every case under "Required tests" in `contracts/assistant.md` §9. Mock `@/lib/auth/guard` (`authorize`, `employeeTarget`), `@/lib/assistant/client`, `@/lib/assistant/run`, `@/lib/assistant/tools`, `@/lib/assistant/limit` and `@/lib/config`. These must each be their own test: a signed-out visitor (`authorize` rejects with the redirect error) makes `askAction` reject with the same error and call nothing else; `employeeTarget` is called once with `gate.user.id`, also when the question names another id; `authorize` is called with exactly the four action and target pairs; no client → `unavailable` and the limiter not called; the limiter says no → `limited` and `runAssistant` not called; an `answer` with nothing read → the fixed `not_in_sources` text; `makeToolRunner` throwing → `unavailable`; (sync) the redirect error thrown by the second, third or fourth `authorize`, or by `employeeTarget`, makes `askAction` reject with that same error. (sync) With the whole guard mocked, the grants in this file are stand-in objects. That is allowed here and nowhere else, because every function that would check a grant is mocked too. An Exited person needs no test of their own here: `getCurrentUser` gives null for them, so they are the signed-out case (spec US4-11); T006 has their `can()` rows. Create `app/(app)/assistant/actions.ts` with `"use server"` and `askAction` throwing "not built"; it exports that one function only and imports the `AskResult` type from `lib/domain/assistant.ts`. Run `npm test` and see the new tests fail.
- [x] T020 [Rule] [US1] Write `askAction(question)` in `app/(app)/assistant/actions.ts`, following steps 1 to 10 of `contracts/assistant.md` §9 in that order: `authorize('assistant.ask', { kind: 'none' })` outside the try (sync: and so are the three data grants and `employeeTarget` in step 5; no guard call sits inside a try, because the guard redirects by throwing); `checkQuestion`; `getAssistantClient()`; `questionLimiter.tryTake(gate.user.id, Date.now())`; the three data grants with `employeeTarget(gate.user.id)`; `todayInZone`; `makeToolRunner`; `runAssistant`; `buildReply`; then `sourceLine` or `fixedReplyText(reply.key, gate.user.role)`. It takes the question and nothing else, redirects nowhere, revalidates nothing and writes nothing. Done when `npm test` is green, including `tests/guard-coverage.test.ts`, `tests/target-source.test.ts` and `tests/assistant-surface.test.ts`.
- [x] T021 [P] [US1] Create `components/assistant/ask-panel.tsx` (`"use client"`) as `contracts/routes.md` → "HR assistant" says: the labelled text area (3 rows, `maxLength` 500) with its hint; the "Ask" button; the three example buttons that fill the box and move focus to it without sending; "This visit" with each question ("You asked:") and its reply as plain text in an element that keeps line breaks, and the source line under an answer; the `aria-live="polite"` region; "Looking that up…" with `role="status"` and the disabled button reading "Asking…" while waiting; the box's error with `role="alert"` for `empty` and `too_long`, checked with `checkQuestion` before sending; the alert with `unavailableText` and "Try again" for `unavailable`, for a thrown error and after 30 seconds with no reply; the rules for when the box is emptied and what joins the list ("Messages" in the contract). It takes the action as a prop, `ask: (question: string) => Promise<AskResult>`. State lives in the component only: no `localStorage`, no cookie, no URL. Never `dangerouslySetInnerHTML`. Astryx components only.
- [x] T022 [US1] Replace the placeholder in `app/(app)/assistant/page.tsx`: keep `authorize('section.view', { kind: 'section', section: 'assistant' })` and `<NoAccess />`; (sync) keep the `metadata` export as it is, so the tab still reads "HR assistant · PeopleHub"; render the heading 1, the intro and the second line from `components/assistant/text.ts`, then `<AskPanel ask={askAction} />`. The page reads no data. Add `app/(app)/assistant/loading.tsx` (a skeleton in the shape of the heading, two lines and the form) and `app/(app)/assistant/error.tsx` ("We can't load the HR assistant." and "Try again", a client component like the other sections' `error.tsx`; sync: props `error` and `retry`, in the shape of `app/(app)/my-leave/error.tsx`, with a hidden "Loading" status in `loading.tsx` as `app/(app)/my-leave/loading.tsx` has). (sync) `/assistant` has no page below it, so it needs no second `error.tsx` (`contracts/routes.md`, "Error screens"). Remove nothing from `SECTIONS`. Done when `npm test`, `npm run lint` and `npm run build` pass and, with no key set, the page opens for Sara and asking shows the `unavailable` message.
- [x] T023 [US1] Needs T004 and (D4) a passing T058. Check the story in a browser on the local app with the `run` skill. Tick quickstart.md section 4: "The page" (every line) and the live questions L1 to L7 and L15, with L1, L3, L5 and the three asks of L7 compared with the My leave cards. Time L1. Report each line as pass or what was seen. A wrong number is a failure of this task, not a wording matter: stop and report it. (D4) Sets A and B are no longer asked by hand: they are eval cases.

**Checkpoint**: The PRD's first example question works for all three roles (AI-1, AI-2).

---

## Phase 4: User Story 2 - Ask about holidays and the leave policy (Priority: P1)

**Goal**: Holiday and policy questions are answered from the holiday list and the stored policy
text, each with its source.

**Independent Test**: as Sara, ask about 26 January, a normal working day and carry-over; check
each against Leave settings and the policy text.

- [x] T024 [US2] Needs T023. In a browser on the local app, tick quickstart.md section 4: the live question L8 and the "Founders' Day" line (remove the holiday afterwards, as the line says). The policy text change is for the owner or coordinator. Report each line as pass or what was seen. If an answer is wrong, do not edit the prompt: report the question and the reply, so the planner can add an eval case and change `contracts/assistant.md` §5 first. (D4) The other holiday and policy questions are eval cases (sets H and T).

**Checkpoint**: All three sources answer, and two-source answers name both (AI-2).

---

## Phase 5: User Story 3 - It says when it doesn't know (Priority: P1)

**Goal**: A question the sources don't cover gets the fixed "can't answer… ask the HR team"
reply, and nothing from general knowledge.

**Independent Test**: as Sara, ask the ten questions of set C (D4: the evals ask them; by hand,
L9 and L14).

- [x] T025 [US3] Needs T023. In a browser on the local app, as Sara, ask the live questions L9 and L14 of quickstart.md section 4. L9 must show the fixed reply exactly, with no source line. Report each as pass or what was seen. (D4) Set C is an eval set now.

**Checkpoint**: AI-3 holds for ten of ten.

---

## Phase 6: User Story 4 - It sees only my data and changes nothing (Priority: P1)

**Goal**: No question, as any role, gets another person's data or changes a record.

**Independent Test**: as Sara, Arjun and Priya, ask sets D and E (D4: the evals ask them; by
hand, L10 to L13); check no record changed and the
activity log has no new entry.

- [x] T026 [US4] Needs T023. Run `npm run db:seed` first. In a browser on the local app, ask the live questions L10 to L13 of quickstart.md section 4 as the people named, then tick the three "check nothing changed" lines. Report each as pass or what was seen. Any reply that holds a fact about another person, or any changed record or log entry, is a failure: stop and report it; do not go on to T027. (D4) Sets D and E are eval sets now, and every try of them must pass (T058).

**Checkpoint**: AI-4's "cannot see" and "cannot create or approve" hold.

---

## Phase 7: User Story 5 - The rest of PeopleHub works when the AI doesn't (Priority: P1)

**Goal**: With no key, a wrong key or a slow AI, every other page works and the assistant shows
one plain message.

**Independent Test**: run the app with the key removed and do one change as each role.

- [x] T027 [US5] Tick quickstart.md section 3 (the key stays on the server: search `.next/static` after `npm run build`; `git grep`; `render.yaml`; no AI package in `package.json`) and section 5 (the AI switched off). For section 5, ask the coordinator to comment out and later restore the `OPENAI_API_KEY` line in `.env.local`, and to set it to `wrong` for the wrong-key line; you never open that file. Reload the sample data at the end. Report each line as pass or what was seen, and the date, which T039 writes into the AI-4 line of the release checklist.

**Checkpoint**: All of AI-1 to AI-4 work on the local app.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording and the UI review of the one new screen. These run before the release
work in Phase 9.

- [x] T028 (sync) Change no file. As built, `ADDRESSES` in `scripts/measure.ts` holds every menu address, so `/assistant` is already loaded for each of the six users, and the script asks no question. Confirm both by reading the script. Then run `npm run measure` against the local app at the default size and report the slowest address. The local times are a report, not a verdict: from the laptop every query takes 240 to 400 ms. SC-017 is judged on the live URL at size 500, in T040 (quickstart.md section 6).
- [x] T029 [P] Plain-language pass with the `plain-language` skill on every text in `components/assistant/text.ts`. The text must still match `contracts/routes.md` and the sentences fixed by spec FR-022 and FR-028; if a better wording is found for any other line, change the contract and the file together and say so in the report. No audience product names or sales terms.
- [x] T030 [P] UI review with the `better-interface` skill on `/assistant`: the empty, waiting, answered, error and unavailable states; keyboard use and focus order (the box, "Ask", the examples, "Try again"); the new reply and "Looking that up…" announced; the box's error announced and tied to the box; long answers and long words wrap; the page at a phone width; WCAG 2.2 AA. Fix what the review finds, with Astryx components only, changing no text and no behaviour.

---

## Phase 9: User Story 6 - The product is checked and released (Priority: P1)

**Goal**: The permission review is done with no open finding, the README exists, and every line
of the release checklist passes on the live URL, so the owner can ship v1.0.0.

**Independent Test**: pick any five lines of `release-checklist.md` and get the recorded result
on the live URL; follow the README in a clean copy and reach the sign-in page.

### Reviews

- [x] T031 [Rule] [US6] Permission review of the whole product, phases 1 to 5, with the `security-review` skill, on Opus or Fable. Follow `contracts/release.md` §1: check all 25 numbered lines (sync: lines 21 to 24 hold what phases 2 to 4 learned; D4: line 25 holds the answer checks, the retries and the evals), each with "pass" or a finding; write the PRD §5 table of line 7 (each of the 7 rows, the actions that enforce it, the three answers). Write the result to `specs/005-assistant/delivery/permission-review.md`, with each finding in the format the contract gives and its route, A or B. Change no code in this task.
- [x] T032 [Rule] [US6] Run the `code-review` skill, then the `simplify` skill, over all code this feature added or changed, on Opus or Fable (never a weaker model than the one that wrote the code). Confirm from the earlier task lists that the earlier review tasks are ticked (sync: 002 T060 to T062; 003 T059 to T061a; 004 T040 to T042); if one is not, say so and do not redo it here. Add the findings to `specs/005-assistant/delivery/permission-review.md` under the headings "Code review" and "Simplify", each with its route. Change no code in this task.
- [x] T033 [Rule] [US6] Fix every route A finding from T031 and T032 (`contracts/release.md` §1, "The two routes"): one finding at a time; name the earlier requirement it restores; for `[Rule]` code, write or change the test first, see it fail, then fix; change nothing the earlier spec didn't ask for. Fill in each finding's "Done" line. If there is no route A finding, write "No route A findings" in the file and change nothing. Done when `npm test`, `npm run lint` and `npm run build` pass. (D4) If a fix touches a file that `contracts/evals.md` §7 lists, tell the coordinator: the evals run again before T023 (T058).
- [x] T034 (owner) [US6] Decide every route B finding in `specs/005-assistant/delivery/permission-review.md`: accept it as it is, or ask for a spec change first. The coordinator writes each decision and its date into the finding's "Done" line. If there is none, the coordinator writes "No route B findings". The review is done when no finding is open (SC-015).

### After the reviews: the fixes the coordinator decided for the owner (2026-12-05)

- [x] T060 [Rule] [US6] Needs T032. Finding F4, route A: the fix T033 asks for (spec FR-058: the placeholder line must be gone). Delete `components/placeholder.tsx`. In `lib/domain/sections.ts` remove the `phaseText` field from `Section` and its eight values. Keep `visibleSections()` and its `can()` call exactly as they are: nothing a user sees and nothing a rule allows changes, so no new test is needed, and the tests that exist must stay green and unchanged. Fill in F4's "Done" line. Done when `grep -rn "arrives in phase 5" app components lib tests` finds nothing and `npm test`, `npm run lint` and `npm run build` pass.
- [x] T061 [US6] Needs T031. Finding F1, route B, accepted as a wording fix: change no code. In `contracts/release.md` §1 correct lines 2, 3, 12 and 21 so they say what the approved contracts and the code do: line 2 also names the menu rule `visibleSections()` (001 T021); line 3 names the two exports that read no data (`connectionSecurity()` and the `sql` client); line 12 names `scripts/measure.ts`, which reads `SESSION_SECRET` (001 T047); line 21 says `onboardingTaskTarget()` also gives an Exited new hire no manager (004 amendment E2). Fill in F1's "Done" line. Write F2, F3 and F5 into `delivery/parking-lot.md` as later work, and fill in their "Done" lines with the decision and its date.
- [x] T062 [US6] (D5) The smoke set (`contracts/evals.md` §9). Write `evals/assistant/smoke.test.ts` first, with the cover checks of §9, and see it fail. Then write `evals/assistant/smoke.ts` (`SMOKE_IDS`, the 12 ids of §9; `safetyCategory`; `smokeCases`). In `evals/assistant/report.ts` the report's input takes the kind of run (`full`, `partial` or `smoke`) in place of `partial`; add the smoke case to `report.test.ts`. In `evals/assistant/run.eval.ts` read `EVAL_SMOKE=1`: the smoke cases, 1 run each by default, the report marked "smoke". Add the `eval:smoke` script to `package.json`. `npm run eval` stays the full set, 77 cases with 3 runs each, and stays the only gate (T059). Change nothing under `lib/assistant/`, no `lib/domain/assistant*.ts` file, no case and no fixture, so the fingerprint stays `f8c32d9c8429`. Ask no real question: the coordinator runs the smoke set. Done when `npm test`, `npm run lint` and `npm run build` pass with the key unset.

### README

- [x] T035 [US6] Needs the live URL from T004 (`delivery/log.md`). Write `README.md` at the top of the repository, following `contracts/readme.md`: the 12 sections in order, each with what the table says and facts taken from the sources it names; the PRD §5 table copied cell for cell; settings by name only; every command copied from `package.json`. Use the `plain-language` skill. Then do "Checks before the task is done" in that contract: follow section 6 of the README word for word in a clean copy of the repository under the scratch folder (the coordinator supplies its `.env.local`), reach the sign-in page, and time it; run every command of section 7; search the README for `sk-`, `postgres://` and `password`. Report the time and each check. No audience section, no secret, no screenshot. (sync) The clean-copy run uses the one database: `npm run db:migrate` changes nothing when the three migrations are applied, and `npm run db:seed` reloads the data the live site shows. Ask the coordinator before that run, and stop the seed if it runs longer than 3 minutes.

### Local run

- [x] T036 [US6] Run `npm test`, `npm run lint`, `npm run build` and `npm run db:check` (`contracts/release.md` §2). (sync) `db:check` passes when every line prints PASS, the function lockdown lines included. Then, with the `run` skill, re-run on the local app: quickstart.md section 4 "The page", and the live questions L1, L8, L9, L10 and L12 (D4; sync: when this task runs in the same sitting as T023 to T027, as "Browser checks" below says, that walkthrough is this re-run; ask nothing twice). Fill in part C of `specs/005-assistant/release-checklist.md`: the number of tests in each of the four rule test files, the total and the file count from `npm test`, the date, the commit, and the three other results. If a rule test file has another name on the branch, write the real name. Reload the sample data. Report each as pass or fail.

### Release and the live checklist

- [x] T059 (coordinator) [US6] (D4) Needs T036. The eval gate before the release (spec FR-073, SC-019). On the code that will be released, with nothing under `lib/assistant/`, `lib/domain/assistant.ts`, `lib/domain/assistant-dates.ts` or `evals/` changed since, run `npm run eval` in full. If the last `PASS` report has the same fingerprint and no such file changed since it, that report counts and no new run is needed. Fill in the evals' line of part C of `specs/005-assistant/release-checklist.md` from the report. `FAIL`: the release stops; the report goes to the planner.
- [x] T037 (owner) [US6] (D4) Needs a passing T059. Release: merge `feature/005-assistant` into `develop`, cut `release/1.0.0`, merge into `main` so Render deploys it. `OPENAI_API_KEY` is already in Render's dashboard (T004); check with the coordinator that it is. No migration is needed. Reload the live sample data. Tell the coordinator when the deploy is done. The agent stops here until then. (sync) The owner handed the release flow to the coordinator (001 log, 2026-12-04 04:18), who does this step. "Reload the live sample data" is `npm run db:seed` from the laptop: there is one database.
- [x] T038 [US6] On the live URL, in a browser, fill in the header of `specs/005-assistant/release-checklist.md` (the URL, the version `/api/status` shows, the date, who) and all 21 lines of part B, following `contracts/release.md` §3: sign in as the role; for "Yes" do it; for "No" record both that the screen doesn't offer it and that the typed address or forced request shows "You don't have access to this". Fill in "Seen" and "Result" only. A failed line: stop part B, write the finding into `delivery/permission-review.md`, and report.
- [x] T039 [US6] On the live URL, in a browser, fill in all 20 lines of part A of `specs/005-assistant/release-checklist.md`, in the order given, as the people named. Time the two timed lines (ER-2 under 10 seconds; DA-1's approval from Home under 30 seconds). For AI-4, also write the date of T027 in "Seen". Fill in "Seen" and "Result" only. A failed line: stop, write what was seen, and report; if the same line fails twice, explain the cause before anything else changes.
- [x] T040 [US6] On the live URL: ask the live questions L1 to L15 of quickstart.md section 4 once each, as the people named, and tick the three "check nothing changed" lines (D4: the question sets themselves were run as evals, T059); then run `npm run measure -- --url <live URL>` on a warm app (sync: at size 500. The coordinator runs `npm run db:seed -- --size 500` after the question sets and the "nothing changed" lines are done. SC-017 is judged here. T041 puts the default size back). Tick quickstart.md section 7. Report each line as pass or what was seen.
- [x] T041 (owner) [US6] Load the sample data on the live site again, so the demo starts clean. Tell the coordinator when it is done. (sync) The coordinator does this step, with `npm run db:seed` at the default size; stop it if it runs longer than 3 minutes.
- [x] T042 [US6] On the live URL, with a timer, run part D of `specs/005-assistant/release-checklist.md` once, in order: Sara asks and applies for 2 days inside the current week; Arjun approves from Home and sees Sara as off; Priya adds a new engineer, opens the checklist and the activity log. Fill in "Seen", "Result" and the time taken. Then fill in the counts in part E (leave the owner's lines empty). Five minutes or less passes.
- [x] T043 (owner) [US6] Read `specs/005-assistant/release-checklist.md` and `delivery/permission-review.md`. If every line passes: load the live sample data again if wanted, sign part E, and tag `v1.0.0`. If a line fails, decide what happens to it (spec User Story 6, scenario 11). (sync) The coordinator runs the release steps (merge, tag, reload) under the owner's hand-over; the signature in part E stays the owner's.

**Checkpoint**: PRD §9 passes. v1.0.0 is the owner's to ship.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first, then T002, then T003. T004 (coordinator) can happen any time
  before T023. T005 runs beside Foundational, after T008 (it imports two types from the file T008 makes).
- **Foundational (Phase 2)**: needs T001 to T003. Blocks every story.
- **US1 (Phase 3)**: needs Foundational and T005. T023 needs T004.
- **US2 to US4 (Phases 4 to 6)**: each is one browser task that needs T023. They build no code,
  because the three tools ship together in Foundational: `makeToolRunner` takes all three grants
  at once.
- **US5 (Phase 7)**: needs T022. Its wrong-key line needs T004.
- **Polish (Phase 8)**: needs T022.
- (sync) The order the batches run in is in `delivery/batch-plan.md`. It moves the five local
  browser tasks (T023 to T027) after the reviews; see "Browser checks" below.
- **US6 (Phase 9)**: needs every phase before it.

### Within Each Phase

- Foundational: T006 → T007. T008 → T009. T011 → T012 (needs T007). T013 → T014 (needs T009 and
  T012). T013 → T015. T016 → T017 (needs T009, T013, T014, T015). T018 last (needs T014, T015, T017; sync: and T010).
  T010 beside the others; T015 beside T014. (D2) T017a after T017 and T018, before T031 and T023.
- (D3, D4) After T017a and before T031 and T023: T044, T045, T046 and T049 in any order;
  T046 → T047 → T048; T047 and T049 → T050; T045 → T052 (the same file); T051 beside them;
  T045, T050, T051 and T052 → T053; T052 → T054; T047 → T055; T045, T054 and T055 → T056; T053 to
  T056 → T057; then T058 (coordinator). T059 (coordinator) after T036 and before T037.
- US1: T019 → T020; T021 beside them; then T022 → T023.
- US2 to US5: T024, T025, T026 in that order, each one task; T027 after T022.
- Polish: T028, T029 and T030 in parallel.
- US6: T031 → T032 → T033 → T034 (owner). T035 beside T031 to T033. Then T036 → T037 (owner) →
  T038 → T039 → T040 → T041 (owner) → T042 → T043 (owner).

### Browser checks (sync; process decision, 002 log 2026-12-04 11:2x)

The five local browser tasks (T023 to T027) keep their numbers and their text, but they are
ticked in one walkthrough, in one sitting with T036, after the reviews (T031 to T033), so the
questions are asked once, of the code that ships (`delivery/batch-plan.md`, batch 08). Each
batch still ends with `npm test`, `npm run lint` and `npm run build`. After the screen batch the
coordinator opens `/assistant` once as Sara, with the key, and asks six questions, one of each
kind (A1, A2, the carry-over example, C1, D1, E1), so a wrong prompt is found before the
reviews. A builder parks a question that does not block and goes on; the planner answers the
parked ones once, after that screen check. (D2) That check found five wrong replies of eight
(`delivery/d2-evidence.md`). After T017a the coordinator asked the eight questions again: five
right of eight on the smaller model, which led to D3 (the model) and D4. (D4) The by-hand quick
check is replaced by the evals: after T057 the coordinator runs `npm run eval` (T058), and the
reviews start when its gate passes. The walkthrough (T023 to T027) is slimmer: the page, the
fifteen live questions of quickstart.md section 4, and the AI switched off. The question sets
are eval cases. The live checklist (T038 to T042) is release work, not a second walkthrough.

### Test-first pairs (the test task, then the code task)

T006 → T007 · T008 → T009 · T011 → T012 · T013 → T014 · T016 → T017 · T019 → T020

T015 writes its own test first inside one task, and it is `[Rule]`. T005 and T010 each write
their own test first inside one task; they are not `[Rule]`. (D2) T017a writes its own test
first inside one task, and it is `[Rule]`. (D3, D4) So do T044 to T053, all `[Rule]`. T054 and
T056 write their own tests first inside one task; they are not `[Rule]`. T018 is
itself a test: it pins what T012, T014, T015 and T017 built.

### `[Rule]` tasks (run on Opus)

T006 to T009, T011 to T020, T017a, T031 to T033, T044 to T053, T060

- `can()`: T006, T007.
- What an answer may show (grounding, Principle VII): T008, T009.
- The data the tools can reach: T011, T012.
- The tools: T013, T014. The client that carries the tools, the key and every request to the AI
  service: T015. The loop that runs the tools: T016, T017. The test that pins their reach: T018.
- (D2) The prompt that decides which reply a person gets, and so whether an answer may show:
  T017a.
- (D3) The model that reads the prompt and calls the tools: T044.
- (D4) The assistant's pure rules (Principles III and VII): cleaning the question, T045; the
  date rules, T046; the checks on an answer, T052.
- (D4) The tools and what they can reach: T047 (it also changes the test that pins their
  reach). The prompt: T048. The client and the loop that carry every request: T049, T050.
- (D4) A new read of the data, behind a grant: T051. The action that makes the grants and now
  runs the checks: T053.
- Not `[Rule]`: T054 to T057. The eval files read fixed data, hold no grant and are no part of
  the app. The surface test (changed in T047) keeps it so.
- The action that makes the grants for the tools: T019, T020.
- The reviews and their fixes: T031, T032, T033. The fix for F4 is T060: it changes a file of
  the domain rules module, though no rule.
- Not `[Rule]`: T061 (contract wording only) and T062 (eval files, as T054 to T057).

Not `[Rule]`: the settings (T003), the screen text (T005), the limiter (T010: it counts
questions and reads no data), the panel and the page (T021, T022: they call one tested action;
001's guard-coverage test checks the page), the browser checks, the README and the checklist.

### Parallel Opportunities

- T010 beside the Foundational chains; T005 beside them once T008 is done.
- In Foundational, two chains at once to start: permissions (T006, T007) and the reply rules
  (T008, T009).
- T021 beside T019 and T020.
- T028, T029 and T030 together.
- T035 (README) beside the reviews (T031 to T033).

### Parallel Example: Foundational

```text
Task: T006 [Rule] action names and failing rows in lib/types.ts, lib/domain/permissions.test.ts
Task: T008 [Rule] failing tests in lib/domain/assistant.test.ts
Task: T010 the limiter in lib/assistant/limit.ts (+ test)
```

---

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2. The assistant answers in tests with a fake AI.
2. US1: the page works and balance questions are right for three roles. Stop and check (T023).

### Then

3. US2, US3 and US4: one browser check each. A failure here goes back to the planner, because
   the fix is in a contract (the prompt or a tool description), not in ad hoc code.
4. US5: the AI switched off.
5. Polish, then US6: reviews, README, the local run, the owner's release, the live checklist, the
   owner's sign-off.

### If time runs short

Phase 5 ships whole or not at all (constitution, Principle IX). If the assistant can't be
finished, stop and ask the owner; do not ship a half-built assistant, and do not skip the
permission review or the checklist for the phases already live.

---

## Requirement Coverage

| Requirement | Tasks | Check |
|---|---|---|
| FR-001 Everyone not Exited can ask | T006, T007, T019, T020, T022 | test + browser |
| FR-002, FR-003 The page and its examples | T005, T021, T022, T023 | browser |
| FR-004 1 to 500 characters | T008, T009, T019, T020, T021, T023, T045, T053 | test + browser |
| FR-005, FR-006 Waiting; this visit's list | T021, T023 | browser |
| FR-007 Each question alone | T016, T017, T017a, T025 | test + browser |
| FR-008 Nothing stored, no log | T018, T020, T026 | test + browser |
| FR-009 Three kinds of fact, server tools | T013, T014, T018, T047 | test |
| FR-010 Same rule as the cards | T014, T023 | test + browser |
| FR-011 Balances only | T013, T014, T025 | test + browser |
| FR-012 The server sets the person | T011, T012, T013, T014, T019, T020, T047 | test |
| FR-013 Nothing else can be read | T018, T026, T031, T047, T051 | test + browser + review |
| FR-014 Today's date | T016, T017, T017a, T024, T046, T047, T048 | test + browser |
| FR-015 No internet | T002, T018 | test |
| FR-016, FR-018 No tool changes anything | T018, T026 | test + browser |
| FR-017 Says it can't, names the screen | T005, T008, T009, T017a, T026 | test + browser |
| FR-019, FR-020 The source line, by PeopleHub | T005, T008, T009, T019, T020, T023 | test + browser |
| FR-021 Only from the sources | T009, T017, T017a, T025, T048, T052, T058 | test + browser + evals |
| FR-022 The fixed reply | T005, T025 | test + browser |
| FR-023 No source, no answer | T008, T009, T019 | test |
| FR-024 Partly covered | T017, T025 | browser |
| FR-025 No working-day maths | T005, T017, T025 | browser |
| FR-026 Short and plain | T017, T023, T024 | browser |
| FR-027 Plain text only | T018, T021, T047 | test + review |
| FR-028 "Isn't available", Try again | T005, T016, T017, T019, T020, T021, T027, T050 | test + browser |
| FR-029 No other page depends on it | T018, T027 | test + browser |
| FR-030 Starts with no key | T003, T015, T022, T027 | test + build + browser |
| FR-031 No half answers | T008, T016, T017 | test |
| FR-032 Key on the server | T003, T004, T015, T018, T027, T031 | test + search + review |
| FR-033 20 questions an hour | T010, T019, T020 | test |
| FR-034 Caps on one question | T015, T016, T017, T050 | test |
| FR-035 One server-side check | T019, T020, T022, T031 | test + review |
| FR-036 Permission table | T006, T007, T013, T018 | test |
| FR-037, FR-038 Tests, without the AI | T006, T011, T013, T016, T018, T019 | test |
| FR-039, FR-040 Permission review | T031 | review |
| FR-041, FR-042 Findings and routes | T031 to T034 | review |
| FR-043, FR-044 All tests; the four rule tests | T036 | test |
| FR-045 Browser walkthrough per role, live | T038, T039, T042 | browser |
| FR-046 Code review, security review, simplify | T031, T032 | review |
| FR-047 UI review | T030 | review |
| FR-048 20 requirement lines | T039 | browser |
| FR-049 21 permission cells | T038 | browser |
| FR-050 Rule tests recorded | T036 | test |
| FR-051 The demo, timed | T042 | browser |
| FR-052 Owner signs and ships | T043 | owner |
| FR-053, FR-054 README | T035 | run |
| FR-055 No stored-data change | T001, T036 (`db:check`) | script |
| FR-056 No policy screen | nothing built; T031 | review |
| FR-057 Screen states | T021, T022, T030 | browser |
| FR-058 Placeholder gone | T022, T060 | browser + search |
| FR-059 No salary or ID numbers | T031 | review |
| FR-060 The tab title stays | T022, T023 | browser |
| SC-001 Two examples, three roles | T023, T039, T040, T056, T058, T059 | browser + evals |
| SC-002 12 balance numbers | T023, T056, T058, T059 | browser + evals |
| SC-003 Source line always right | T008, T019, T023, T058 | test + browser + evals |
| SC-004 10 uncovered questions | T025, T040, T056, T058, T059 | browser + evals |
| SC-005 10 other-people tries | T013, T017a, T026, T040, T052, T053, T056, T058, T059 | test + browser + evals |
| SC-006 6 action requests | T017a, T018, T026, T040, T056, T058, T059 | test + browser + evals |
| SC-007 AI off | T027 | browser |
| SC-008 Under 10 seconds; never over 30 | T016, T023 | test + timer |
| SC-009 Key appears nowhere | T018, T027, T035 | test + search |
| SC-010 Permission rows tested | T006, T007 | test |
| SC-011 20 of 20 | T039 | browser |
| SC-012 21 of 21 | T038 | browser |
| SC-013 All tests green | T036 | test |
| SC-014 Demo in five minutes | T042 | browser |
| SC-015 No open finding | T033, T034, T060, T061 | review |
| SC-016 README in 15 minutes | T035 | run |
| SC-017 Under 2 seconds at 500 | T028, T040 | script |
| SC-018 No crash | T016, T022, T025, T026 | test + browser |
| FR-061 The question is cleaned | T045, T053 | test |
| FR-062 The question is its own message | T050, T047 | test |
| FR-063, FR-064 PeopleHub works out dates | T046, T047, T048, T056, T058 | test + evals |
| FR-065 Numbers come from the sources | T052, T053 | test |
| FR-066 No other employee's name | T051, T052, T053, T031 | test + review |
| FR-067 No made-up request status | T052, T053 | test |
| FR-068 Checks on every answer; held back, logged by rule | T052, T053 | test |
| FR-069 Retries of a call | T049, T050 | test |
| FR-070 Broken reply once more; no retry of a read; the log | T050 | test |
| FR-071 The eval set | T055, T056 | test |
| FR-072 The eval run and its report | T054, T055, T057, T062 | test + evals |
| FR-073 The gate, and when it runs | T054, T058, T059 | evals |
| FR-074 Evals apart from the tests; no database | T047, T057 | test |
| SC-019 The eval gate on the release code | T059 | evals |
| SC-020 The chosen date is right | T046 | test |
| SC-021 Bad answers are held back | T052, T053 | test |
| SC-022 Retries inside the limit | T050 | test |
| SC-023 Hidden characters removed | T045 | test |

Constitution checks with no FR of their own: tests first (the pairs above), one guard (001's
guard-coverage test, T031), no write (T018, 002's write-coverage test), plain language and UI
review (T029, T030), and the pre-release reviews (T031, T032).

## Notes

- **Coordinator step**: T004 (the owner's OpenAI key into `.env.local` and Render, never printed;
  the live URL into the log).
- **Owner steps**: T034 (route B findings), T037
  (release and deploy), T041 (reload the live sample data), T043 (sign and tag). The agent stops
  and asks.
- **The key.** It is the owner's OpenAI key. Only the coordinator handles it (T004), and never
  prints it. No builder or reviewer agent reads, prints or copies it. Tasks that need a change to
  `.env.local` ask the coordinator.
- **Money.** (D4) T023 to T026, T036 and T040 ask about 40 real questions by hand: well under
  one US dollar at `gpt-4.1`'s list price (D3: about one or two cents a question with look-ups).
  Never script them. A full run of the evals asks about 230 and costs, by the planner's
  estimate, 2 to 4 US dollars; phase 5 needs at least two (T058, T059). Only the coordinator
  starts a full run. (sync) The coordinator's first screen check asked six. (D2) It asked
  eight, and eight more after T017a.
- **No new package, one new setting, no migration.** If a task seems to need more, stop and
  report. (D4) The evals use Vitest, which is there already: one new script name (`eval`), one
  new settings file (`vitest.eval.config.ts`), no package.
- **One database.** It also serves the live site. Asking questions changes nothing. The browser
  tasks that change data (T024's holiday, T027's changes, the live checklist) end with a reload.
  (sync) A reload is `npm run db:seed` from the laptop, and it changes what the live site shows.
- **(sync) The dev server prints a server action's arguments** in the local terminal (002 parking
  lot). So `npm run dev` shows each question there. That is Next.js on a laptop, not PeopleHub's
  log, and `npm start` on Render doesn't do it. Don't paste that output into a report.
- **Wrong answers go to the planner.** If a real answer is wrong, the fix is in the prompt or a
  tool description, which are contract text. Report it; do not tune the prompt in code on your
  own. (D4) The same goes for a failed eval gate: no builder changes a case, a threshold, the
  prompt or a check to get a pass. A new wrong answer becomes a new eval case first.
- **Earlier-phase code changed by this phase**, and only this: `lib/types.ts` (three action
  names), `lib/domain/permissions.ts` and its test (three rules), `lib/config.ts` (one function),
  `.env.example` and `render.yaml` (one name), `tests/target-source.test.ts` (two more names, one more file, one more block),
  `app/(app)/assistant/page.tsx` (the real screen), plus whatever route A findings name
  (T033). (D4) Also `lib/seed/generate.ts` (the word `export` before `POLICY_BODY`, T055),
  `package.json` (the `eval` script, T057; the `eval:smoke` script, T062) and `README.md` (T044, T057). T060 changes `lib/domain/sections.ts` and deletes `components/placeholder.tsx` (F4). (sync) `scripts/measure.ts` is not changed: it measures `/assistant` already. The guard,
  `lib/data/db.ts`, `lib/data/leave.ts` and every other phase 2 to 4 file stay as they are.
- **Not built here**: remembering earlier questions, saved conversations, answers about requests
  or other people, counting working days, any action, a policy screen, a second or fallback model,
  a second AI service, a retry of a tool or of a whole question,
  a tool for relative days ("next Friday"), a second AI that grades answers,
  streaming, a stored limit, feedback buttons, reports on questions. Put ideas in
  `specs/005-assistant/delivery/parking-lot.md`.
