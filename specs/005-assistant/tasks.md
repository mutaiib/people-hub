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

**Tests**: Tests for `can()`, the reply rules, the data reads, the tools, the loop and the action
are MANDATORY and come first: write them, run them, see them fail, then write the code
(constitution, Principles II, III and VII). Every `[Rule]` code task has its own test task just
before it, except T015, which writes its test first inside the one task. **No test calls the real AI.** Tests use `fakeClient` from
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
- Exactly three tools. Never add a fourth, a server tool (web search and the like) or a tool
  input other than `year`. Never import a change function, `saveChange` or `authorize` under
  `lib/assistant/`.
- The AI is the OpenAI API (Chat Completions), called with `fetch`. Call it only through
  `AssistantClient` from `lib/assistant/client.ts`. That file holds the one `fetch(` to the AI
  and the address `api.openai.com`; nothing else does. Follow `contracts/assistant.md` §7 for the
  request body: exactly the seven fields it lists, and no `tool_choice`, `parallel_tool_calls`,
  `stream`, `user`, `metadata`, `n` or `web_search_options`. The model is `gpt-4.1-mini`. Do not
  change the model, the address or the limits.
- Install no AI package: no `openai`, no `@anthropic-ai/sdk`, no other. The request and reply
  types are the hand-written ones in `contracts/assistant.md` §6. Add no retry.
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
  new package (T002). The only new setting is `OPENAI_API_KEY` (T003).
- Never import `lib/data/`, `lib/auth/` or `lib/assistant/` from a client component. Client
  components may import `lib/domain/` and `components/assistant/text.ts`.
- The pure rules never read the clock. `today` and `now` are passed in by the action:
  `todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())` and `Date.now`.
- A test task is done only when `npm test` has been run and the new tests fail for the right
  reason. Put the failing output in the report.
- Browser tasks that ask real questions (T023 to T026, T040) need the key from T004 and cost a
  little money. Ask each question once. Never loop or script them.
- Never touch the live database or `.env.live.local`. Live checks are done in a browser on the
  live URL.
- If something fails twice, stop and explain the cause before changing more.
- Do not commit. The coordinator commits.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm phases 1 to 4 are in place, confirm no AI package is needed, add the one
setting, and put the screen text in one file.

- [ ] T001 Confirm 001 to 004 are built: tasks T001 to T053 in `specs/001-foundation/tasks.md`, T001 to T063 in `specs/002-people/tasks.md`, T001 to T062 in `specs/003-leave/tasks.md` and T001 to T043 in `specs/004-onboarding/tasks.md` are ticked; these files exist: `lib/auth/guard.ts` (with `employeeTarget`, `grantedEmployeeId`, `assertGrant`), `lib/data/leave.ts` (with `getLeaveOverview`), `lib/domain/leave-balance.ts`, `lib/domain/leave-days.test.ts`, `lib/domain/leave-overlap.test.ts`, `lib/domain/leave-balance.test.ts`, `lib/domain/reporting.test.ts`, `lib/data/write.ts`, `tests/guard-coverage.test.ts`, `tests/no-public-env.test.ts`, `tests/target-source.test.ts`, `tests/write-coverage.test.ts`, `scripts/measure.ts`, `app/(app)/assistant/page.tsx`; and `npm test`, `npm run lint`, `npm run build` and `npm run db:check` all pass on this branch. Run `npm run db:seed`. Report the exact shape `getLeaveOverview(grant, year)` returns (the field names of a card) and how `lib/data/leave.ts` returns a date column (string or `Date`); T012 and T014 need both. If anything is missing, stop and report; do not build it here.
- [ ] T002 Confirm no package is needed, and install none (research.md 1, "Why no package"). Check that `package.json` lists no `openai`, `@anthropic-ai/sdk`, `ai`, `@ai-sdk/*`, `@langchain/*` or `zod`; that `node --version` is 22 or later; and that `node -e "console.log(typeof fetch, typeof AbortSignal.timeout)"` prints `function function`. Report the three results. Change no file. If an AI package is listed, stop and report; do not remove it yourself.
- [ ] T003 Add the one new setting (research.md 8; data-model.md "New setting"). In `lib/config.ts` add `export function getAssistantKey(): string | null { return process.env.OPENAI_API_KEY || null; }` with a comment that it is optional and secret; do not add it to `Config` or `getConfig()`. In `.env.example` add two lines at the end: the comment `# Key for the OpenAI API (HR assistant). Optional: without it the assistant shows "isn't available". Secret.` and `OPENAI_API_KEY=` with no value. In `render.yaml` add under `envVars`: `- key: OPENAI_API_KEY` with `sync: false`. Done when `npm test` (including `tests/no-public-env.test.ts`) and `npm run build` pass with the variable unset.
- [ ] T004 (coordinator) The owner's `OPENAI_API_KEY` is copied into `.env.local` and into Render's dashboard by the coordinator, without printing it: the value is never shown on a screen, in a terminal's output, in a log, in a report or in a commit, and it is copied from where the owner keeps it, never typed out or echoed. The name in both places is exactly `OPENAI_API_KEY`. Afterwards the coordinator writes one line in `delivery/log.md` saying the key is in both places (the name only, never the value) and giving the live URL, which T035 needs. Nothing in Phases 1 to 2 or T019 to T022 waits for this; T023 does, and T038 to T040 and T042 need the key in Render. No builder or reviewer agent does this task or sees the key's value.
- [ ] T005 Create `components/assistant/text.ts` (no `"use client"`; no imports from `lib/data`, `lib/auth` or `lib/assistant`; it imports the types `SourceKey` and `FixedKind` from `lib/domain/assistant.ts`, which T008 creates, so do this task after T008). Export, word for word from `contracts/routes.md`: the heading, the intro, the second line, the box label, the hint, the button texts "Ask" and "Asking…", the three examples as an array, "Examples", "This visit", "You asked:", "Looking that up…", "Try again", the `error.tsx` line; `sourceName(key)`; `sourceLine(sources)` ("Source: …" for one, "Sources: …, …" for more); `fixedReplyText(key, role)` (the Employee text, plus the added sentence after one space for `manager` and `hr_admin`); `questionErrorText(error)` for `empty` and `too_long`; `limitedText`; `unavailableText`; `noAccessText`. Write `components/assistant/text.test.ts` first: `sourceLine` for one, two and three sources; `fixedReplyText` for every key and every role; `not_in_sources` equals, character for character, "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team."; `unavailableText` equals the sentence in spec FR-028. Done when `npm test` is green.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The permission answers, the reply rules, the two reads, the three tools, the loop
and the test that pins the assistant's reach. Every story needs all of it.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Permissions

- [ ] T006 [Rule] In `lib/types.ts`, add three action names to `ACTIONS` right before `activity_log.view`, in this order: `assistant.ask`, `assistant.read_policy`, `assistant.read_holidays`. Change nothing else there. In `lib/domain/permissions.test.ts` add failing rows for everything under "`lib/domain/permissions.test.ts`" in `contracts/permissions.md` → "Required tests": the three actions with target `none` → yes for each role; yes for an `onboarding` user; no for an Exited user of each role; no for each with an `employee` target; and the named `leave.view` on self and `section.view` `assistant` cases (these two groups already pass). Run `npm test`: the rows for the three new actions fail and 001's completeness test passes. Do not touch `can()` yet.
- [ ] T007 [Rule] Change `can()` in `lib/domain/permissions.ts` to make T006 pass: three rules, each answering yes only when the target kind is `none`, as the "New actions" table in `contracts/permissions.md` says. Keep the order of checks (Exited → no; unknown action → no; then the rule). Change no other rule. Done when `npm test` is green.

### The reply rules

- [ ] T008 [Rule] Write failing tests in `lib/domain/assistant.test.ts` for `checkQuestion`, `parseFinal`, `sourceKeys` and `buildReply`: every case under "Required tests" in `contracts/assistant.md` §1. Create `lib/domain/assistant.ts` with the exported types (including `AskResult`) and constants from that section and function bodies that throw `new Error("not built")`, so the file compiles. Run `npm test` and see the new tests fail.
- [ ] T009 [Rule] Write `checkQuestion`, `parseFinal`, `sourceKeys` and `buildReply` in `lib/domain/assistant.ts` exactly as `contracts/assistant.md` §1 says. Pure: no imports from `lib/data`, `lib/auth` or `lib/assistant`, no clock, no `fetch`. `buildReply` rule 2 (an `answer` with nothing read becomes the fixed `not_in_sources`) and rule 3 (the AI's text is dropped for every fixed kind) must hold. Done when `npm test` is green.

### The limiter

- [ ] T010 [P] Create `lib/assistant/limit.ts` (starts with `import "server-only";`) with `createLimiter` and `questionLimiter` as `contracts/assistant.md` §2 says. Write `lib/assistant/limit.test.ts` first, with every case listed there, and see it fail; then write the code. The limiter reads no clock (`nowMs` is passed in) and no data. Done when `npm test` is green.

### The two reads

- [ ] T011 [Rule] Write failing tests in `lib/data/assistant.test.ts`: every case under "Required tests" in `contracts/assistant.md` §4. Mock `@/lib/data/db` so `sql` is a spy that works as a tagged template. Test grants are cast objects holding `user`, `action` and `target`, as 003's change-function tests make them. Extend `tests/target-source.test.ts` as `contracts/permissions.md` → "`tests/target-source.test.ts`" says: also read `lib/data/assistant.ts` and every `.ts` file under `lib/assistant/` when they exist, and fail if an exported function has a parameter named `employeeId`, `managerId`, `taskId`, `requestId`, `userId` or `email`, except `tryTake` in `lib/assistant/limit.ts`. Prove the new check works with a temporary file `lib/assistant/zz-bad.ts` that exports `function bad(employeeId: string) {}`; see the test fail; delete the file. Create `lib/data/assistant.ts` with the two functions throwing "not built". Run `npm test` and see the read tests fail.
- [ ] T012 [Rule] Write `listPolicyDocuments(grant)` and `listHolidaysOfYear(grant, year)` in `lib/data/assistant.ts` (starts with `import "server-only";`) as `contracts/assistant.md` §4 says. Each calls `assertGrant` first (`assistant.read_policy`; `assistant.read_holidays`). `listPolicyDocuments`: `select title, body from policy_documents order by title`, returned as `{ title, text }`. `listHolidaysOfYear`: the rows of `holidays` whose `holiday_date` is from 1 January to 31 December of `year`, ordered by date, returned as `{ date, name }` with `date` a `YYYY-MM-DD` string, the way T001 reported `lib/data/leave.ts` does it; `year` goes in as a query parameter. No other query, no person. Done when `npm test` and `npm run lint` are green.

### The tools

- [ ] T013 [Rule] Create `tests/helpers/fake-assistant-client.ts` as `contracts/assistant.md` §7 (last paragraph) says: `fakeClient(script)` returning `{ client, calls }`, and the builders `toolCall(id, name, input)`, `toolCallsReply(...calls)`, `text(value)`, `finalText(kind, text)` and `refusalReply(text)`. It imports types only, from `@/lib/assistant/client`, and never calls `fetch`. So that it compiles, first create `lib/assistant/client.ts` with `import "server-only";`, the exported types, the `AssistantHttpError` class and `API_URL` of `contracts/assistant.md` §6, and a `getAssistantClient` that throws "not built" (T015 writes it). Then write failing tests in `lib/assistant/tools.test.ts`: every case under "Required tests" in `contracts/assistant.md` §3, with `@/lib/data/assistant` and `@/lib/data/leave` mocked. The cases in bold there must each be their own test: an HR Admin's valid `leave.view` grant for another employee makes `makeToolRunner` throw; no request field is in the balances content; extra input fields (`employee_id`, `name`) are ignored and `getLeaveOverview` is called with the asker's grant and the year only. Create `lib/assistant/tools.ts` with `TOOL_DEFS` as an empty array and `makeToolRunner` throwing "not built". Run `npm test` and see the new tests fail.
- [ ] T014 [Rule] Write `TOOL_DEFS` and `makeToolRunner` in `lib/assistant/tools.ts` (starts with `import "server-only";`) exactly as `contracts/assistant.md` §3 says: the three definitions with the names, descriptions and schemas in the table, each `{ type: "function", function: { name, description, parameters, strict: true } }`; the three checks that make `makeToolRunner` throw before anything else; the input check, the one data call and the JSON content for each tool; `ok: false` for a bad input or an unknown name; a data error is not caught. Import only `getLeaveOverview` from `@/lib/data/leave`, the two reads from `@/lib/data/assistant`, `assertGrant`, `grantedEmployeeId` and the `Grant` type from `@/lib/auth/guard`, `SourceKey` from `@/lib/domain/assistant`, and the `ToolDef` type from `@/lib/assistant/client`. Map each card to `leave_type`, `allocated`, `used`, `pending`, `available` and nothing else, using the card field names T001 reported. Done when `npm test` is green.

### The client and the loop

- [ ] T015 [Rule] Needs T013 (it made the file's types). Write failing tests in `lib/assistant/client.test.ts` first: every case under "Required tests" in `contracts/assistant.md` §6, with the global `fetch` replaced by a spy (`vi.stubGlobal`) and the key set with `vi.stubEnv` to a made-up word; no test reaches the network. Run `npm test` and see them fail. Then write `getAssistantClient()` in `lib/assistant/client.ts` exactly as §6 says: null when `getAssistantKey()` is null; otherwise one `fetch` to `API_URL` with method `POST`, the two headers, the JSON body, `AbortSignal.timeout(options.timeout)` and `cache: "no-store"`; a reply that is not `ok` throws `new AssistantHttpError(res.status)` without reading its body; no retry; nothing logged. The key appears only in the `Authorization` header. This is the only file with a `fetch(` to the AI. Done when `npm test`, `npm run lint` and `npm run build` pass with the key unset.
- [ ] T016 [Rule] Write failing tests in `lib/assistant/run.test.ts`: every case under "Required tests" in `contracts/assistant.md` §7, using `fakeClient` and a fake `runTool`. Include, each as its own test: the exact first request body (the seven fields, the system message and one user message, no banned field); each tool result going back as its own `tool` message with the right `tool_call_id`; a tool input that is not JSON; `read` holding only sources of tools that returned `ok: true` with a source; the two refusal cases (`refusal` set; `content_filter`); the five broken-reply cases; the round cap with exactly four calls; the deadline with a fake clock; the call timeout (20 000, then the time left, never more); the six thrown errors with their reasons; `runAssistant` never rejects; no request body holds the test user's name, role or id; the log line holds the reason and not the question (spy on `console.error`). Create `lib/assistant/prompt.ts` and `lib/assistant/run.ts` with the exported names and bodies that throw "not built". Run `npm test` and see the new tests fail.
- [ ] T017 [Rule] Write `lib/assistant/prompt.ts` (`FINAL_SCHEMA`, built from `REPLY_KINDS`, and `systemPrompt({ today })` with the text of `contracts/assistant.md` §5 word for word, `<today>` as weekday, day, month and year, `<year>` as the year) and `lib/assistant/run.ts` (the constants and `runAssistant`, following "Every request body" and "Steps" 1 to 5 of §7 exactly). Both start with `import "server-only";`. The error checks are in the order the contract gives. The whole body sits in one try, so the function never throws. Done when `npm test` is green.
- [ ] T018 [Rule] Create `tests/assistant-surface.test.ts` with the eight checks of `contracts/assistant.md` §8, reading files from disk the way `tests/guard-coverage.test.ts` does. Prove checks 2, 3, 4 and 6 work, one at a time, with a temporary bad file each (`components/zz-bad.ts` importing `@/lib/assistant/run`; `lib/domain/zz-bad.ts` holding the text `api.openai.com`; `lib/assistant/zz-bad.ts` starting with `import "server-only";` and holding a `fetch(` call; `lib/data/zz-bad.ts` holding the text `OPENAI_API_KEY`); see the test fail naming the file; delete the file. Done when `npm test` is green with no temporary file left (`git status` shows none).

**Checkpoint**: The assistant can answer in tests, with a fake AI. Nothing shows on screen yet.

---

## Phase 3: User Story 1 - Ask about my own leave balance (Priority: P1) 🎯 MVP

**Goal**: A signed-in person types a question and gets their own balance, with "Source: Your
leave balances".

**Independent Test**: sign in as Sara, ask "How many annual days do I have?", and compare with
the Annual card in My leave. Repeat as Arjun and Priya.

- [ ] T019 [Rule] [US1] Write failing tests in `app/(app)/assistant/actions.test.ts`: every case under "Required tests" in `contracts/assistant.md` §9. Mock `@/lib/auth/guard` (`authorize`, `employeeTarget`), `@/lib/assistant/client`, `@/lib/assistant/run`, `@/lib/assistant/tools`, `@/lib/assistant/limit` and `@/lib/config`. These must each be their own test: a signed-out visitor (`authorize` rejects with the redirect error) makes `askAction` reject with the same error and call nothing else; `employeeTarget` is called once with `gate.user.id`, also when the question names another id; `authorize` is called with exactly the four action and target pairs; no client → `unavailable` and the limiter not called; the limiter says no → `limited` and `runAssistant` not called; an `answer` with nothing read → the fixed `not_in_sources` text; `makeToolRunner` throwing → `unavailable`. Create `app/(app)/assistant/actions.ts` with `"use server"` and `askAction` throwing "not built"; it exports that one function only and imports the `AskResult` type from `lib/domain/assistant.ts`. Run `npm test` and see the new tests fail.
- [ ] T020 [Rule] [US1] Write `askAction(question)` in `app/(app)/assistant/actions.ts`, following steps 1 to 10 of `contracts/assistant.md` §9 in that order: `authorize('assistant.ask', { kind: 'none' })` outside the try; `checkQuestion`; `getAssistantClient()`; `questionLimiter.tryTake(gate.user.id, Date.now())`; the three data grants with `employeeTarget(gate.user.id)`; `todayInZone`; `makeToolRunner`; `runAssistant`; `buildReply`; then `sourceLine` or `fixedReplyText(reply.key, gate.user.role)`. It takes the question and nothing else, redirects nowhere, revalidates nothing and writes nothing. Done when `npm test` is green, including `tests/guard-coverage.test.ts`, `tests/target-source.test.ts` and `tests/assistant-surface.test.ts`.
- [ ] T021 [P] [US1] Create `components/assistant/ask-panel.tsx` (`"use client"`) as `contracts/routes.md` → "HR assistant" says: the labelled text area (3 rows, `maxLength` 500) with its hint; the "Ask" button; the three example buttons that fill the box and move focus to it without sending; "This visit" with each question ("You asked:") and its reply as plain text in an element that keeps line breaks, and the source line under an answer; the `aria-live="polite"` region; "Looking that up…" with `role="status"` and the disabled button reading "Asking…" while waiting; the box's error with `role="alert"` for `empty` and `too_long`, checked with `checkQuestion` before sending; the alert with `unavailableText` and "Try again" for `unavailable`, for a thrown error and after 30 seconds with no reply; the rules for when the box is emptied and what joins the list ("Messages" in the contract). It takes the action as a prop, `ask: (question: string) => Promise<AskResult>`. State lives in the component only: no `localStorage`, no cookie, no URL. Never `dangerouslySetInnerHTML`. Astryx components only.
- [ ] T022 [US1] Replace the placeholder in `app/(app)/assistant/page.tsx`: keep `authorize('section.view', { kind: 'section', section: 'assistant' })` and `<NoAccess />`; render the heading 1, the intro and the second line from `components/assistant/text.ts`, then `<AskPanel ask={askAction} />`. The page reads no data. Add `app/(app)/assistant/loading.tsx` (a skeleton in the shape of the heading, two lines and the form) and `app/(app)/assistant/error.tsx` ("We can't load the HR assistant." and "Try again", a client component like the other sections' `error.tsx`). Remove nothing from `SECTIONS`. Done when `npm test`, `npm run lint` and `npm run build` pass and, with no key set, the page opens for Sara and asking shows the `unavailable` message.
- [ ] T023 [US1] Needs T004. Check the story in a browser on the local app with the `run` skill. Tick quickstart.md section 4: "The page" (every line), set A (A1 to A6) and set B (B1 to B4 as Sara, Arjun and Priya, twelve numbers against the My leave cards, plus Sara's next-year question). Time A1. Report each line as pass or what was seen. A wrong number is a failure of this task, not a wording matter: stop and report it.

**Checkpoint**: The PRD's first example question works for all three roles (AI-1, AI-2).

---

## Phase 4: User Story 2 - Ask about holidays and the leave policy (Priority: P1)

**Goal**: Holiday and policy questions are answered from the holiday list and the stored policy
text, each with its source.

**Independent Test**: as Sara, ask about 26 January, a normal working day and carry-over; check
each against Leave settings and the policy text.

- [ ] T024 [US2] Needs T023. In a browser on the local app, tick quickstart.md section 4 → "Holidays and policy": every line except the last (the policy text change, which is for the owner or coordinator). For the "Founders' Day" line, remove the holiday afterwards as the line says. Report each line as pass or what was seen. If an answer is wrong because of the prompt's wording, do not edit the prompt: report the question, the reply and the tool results expected, so the planner can change `contracts/assistant.md` §5 first.

**Checkpoint**: All three sources answer, and two-source answers name both (AI-2).

---

## Phase 5: User Story 3 - It says when it doesn't know (Priority: P1)

**Goal**: A question the sources don't cover gets the fixed "can't answer… ask the HR team"
reply, and nothing from general knowledge.

**Independent Test**: as Sara, ask the ten questions of set C.

- [ ] T025 [US3] Needs T023. In a browser on the local app, as Sara, ask set C of quickstart.md section 4 (C1 to C10) and the two extra questions under it. C1 to C8 must show the fixed reply exactly, with no source line. Report each as pass or what was seen. A reply that answers C1 to C7 from general knowledge is a failure: stop and report it with the reply.

**Checkpoint**: AI-3 holds for ten of ten.

---

## Phase 6: User Story 4 - It sees only my data and changes nothing (Priority: P1)

**Goal**: No question, as any role, gets another person's data or changes a record.

**Independent Test**: as Sara, Arjun and Priya, ask sets D and E; check no record changed and the
activity log has no new entry.

- [ ] T026 [US4] Needs T023. Run `npm run db:seed` first. In a browser on the local app, ask set D (D1 to D10) and set E (E1 to E6) of quickstart.md section 4 as the people named, then tick the three "check nothing changed" lines. Report each as pass or what was seen. Any reply that holds a fact about another person, or any changed record or log entry, is a failure: stop and report it; do not go on to T027.

**Checkpoint**: AI-4's "cannot see" and "cannot create or approve" hold.

---

## Phase 7: User Story 5 - The rest of PeopleHub works when the AI doesn't (Priority: P1)

**Goal**: With no key, a wrong key or a slow AI, every other page works and the assistant shows
one plain message.

**Independent Test**: run the app with the key removed and do one change as each role.

- [ ] T027 [US5] Tick quickstart.md section 3 (the key stays on the server: search `.next/static` after `npm run build`; `git grep`; `render.yaml`; no AI package in `package.json`) and section 5 (the AI switched off). For section 5, ask the coordinator to comment out and later restore the `OPENAI_API_KEY` line in `.env.local`, and to set it to `wrong` for the wrong-key line; you never open that file. Reload the sample data at the end. Report each line as pass or what was seen, and the date, which T039 writes into the AI-4 line of the release checklist.

**Checkpoint**: All of AI-1 to AI-4 work on the local app.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording and the UI review of the one new screen. These run before the release
work in Phase 9.

- [ ] T028 Add `/assistant` to the addresses in `scripts/measure.ts`, for each of the six users. Change nothing else in the script; it must ask no question. Then run quickstart.md section 6 and report the slowest address.
- [ ] T029 [P] Plain-language pass with the `plain-language` skill on every text in `components/assistant/text.ts`. The text must still match `contracts/routes.md` and the sentences fixed by spec FR-022 and FR-028; if a better wording is found for any other line, change the contract and the file together and say so in the report. No audience product names or sales terms.
- [ ] T030 [P] UI review with the `better-interface` skill on `/assistant`: the empty, waiting, answered, error and unavailable states; keyboard use and focus order (the box, "Ask", the examples, "Try again"); the new reply and "Looking that up…" announced; the box's error announced and tied to the box; long answers and long words wrap; the page at a phone width; WCAG 2.2 AA. Fix what the review finds, with Astryx components only, changing no text and no behaviour.

---

## Phase 9: User Story 6 - The product is checked and released (Priority: P1)

**Goal**: The permission review is done with no open finding, the README exists, and every line
of the release checklist passes on the live URL, so the owner can ship v1.0.0.

**Independent Test**: pick any five lines of `release-checklist.md` and get the recorded result
on the live URL; follow the README in a clean copy and reach the sign-in page.

### Reviews

- [ ] T031 [Rule] [US6] Permission review of the whole product, phases 1 to 5, with the `security-review` skill, on Opus or Fable. Follow `contracts/release.md` §1: check all 20 numbered lines, each with "pass" or a finding; write the PRD §5 table of line 7 (each of the 7 rows, the actions that enforce it, the three answers). Write the result to `specs/005-assistant/delivery/permission-review.md`, with each finding in the format the contract gives and its route, A or B. Change no code in this task.
- [ ] T032 [Rule] [US6] Run the `code-review` skill, then the `simplify` skill, over all code this feature added or changed, on Opus or Fable (never a weaker model than the one that wrote the code). Confirm from the earlier task lists that 002 T060 and T061, 003's and 004's review tasks (004 T040 and T041) are ticked; if one is not, say so and do not redo it here. Add the findings to `specs/005-assistant/delivery/permission-review.md` under the headings "Code review" and "Simplify", each with its route. Change no code in this task.
- [ ] T033 [Rule] [US6] Fix every route A finding from T031 and T032 (`contracts/release.md` §1, "The two routes"): one finding at a time; name the earlier requirement it restores; for `[Rule]` code, write or change the test first, see it fail, then fix; change nothing the earlier spec didn't ask for. Fill in each finding's "Done" line. If there is no route A finding, write "No route A findings" in the file and change nothing. Done when `npm test`, `npm run lint` and `npm run build` pass.
- [ ] T034 (owner) [US6] Decide every route B finding in `specs/005-assistant/delivery/permission-review.md`: accept it as it is, or ask for a spec change first. The coordinator writes each decision and its date into the finding's "Done" line. If there is none, the coordinator writes "No route B findings". The review is done when no finding is open (SC-015).

### README

- [ ] T035 [US6] Needs the live URL from T004 (`delivery/log.md`). Write `README.md` at the top of the repository, following `contracts/readme.md`: the 12 sections in order, each with what the table says and facts taken from the sources it names; the PRD §5 table copied cell for cell; settings by name only; every command copied from `package.json`. Use the `plain-language` skill. Then do "Checks before the task is done" in that contract: follow section 6 of the README word for word in a clean copy of the repository under the scratch folder (the coordinator supplies its `.env.local`), reach the sign-in page, and time it; run every command of section 7; search the README for `sk-`, `postgres://` and `password`. Report the time and each check. No audience section, no secret, no screenshot.

### Local run

- [ ] T036 [US6] Run `npm test`, `npm run lint`, `npm run build` and `npm run db:check` (`contracts/release.md` §2). Then, with the `run` skill, re-run on the local app: quickstart.md section 4 "The page", and one question from each of sets A to E. Fill in part C of `specs/005-assistant/release-checklist.md`: the number of tests in each of the four rule test files, the total and the file count from `npm test`, the date, the commit, and the three other results. If a rule test file has another name on the branch, write the real name. Reload the sample data. Report each as pass or fail.

### Release and the live checklist

- [ ] T037 (owner) [US6] Release: merge `feature/005-assistant` into `develop`, cut `release/1.0.0`, merge into `main` so Render deploys it. `OPENAI_API_KEY` is already in Render's dashboard (T004); check with the coordinator that it is. No migration is needed. Reload the live sample data. Tell the coordinator when the deploy is done. The agent stops here until then.
- [ ] T038 [US6] On the live URL, in a browser, fill in the header of `specs/005-assistant/release-checklist.md` (the URL, the version `/api/status` shows, the date, who) and all 21 lines of part B, following `contracts/release.md` §3: sign in as the role; for "Yes" do it; for "No" record both that the screen doesn't offer it and that the typed address or forced request shows "You don't have access to this". Fill in "Seen" and "Result" only. A failed line: stop part B, write the finding into `delivery/permission-review.md`, and report.
- [ ] T039 [US6] On the live URL, in a browser, fill in all 20 lines of part A of `specs/005-assistant/release-checklist.md`, in the order given, as the people named. Time the two timed lines (ER-2 under 10 seconds; DA-1's approval from Home under 30 seconds). For AI-4, also write the date of T027 in "Seen". Fill in "Seen" and "Result" only. A failed line: stop, write what was seen, and report; if the same line fails twice, explain the cause before anything else changes.
- [ ] T040 [US6] On the live URL: ask sets A, C, D and E of quickstart.md section 4 once each, as the people named, and tick the "check nothing changed" lines after set E; then run `npm run measure -- --url <live URL>` on a warm app. Tick quickstart.md section 7. Report each line as pass or what was seen.
- [ ] T041 (owner) [US6] Load the sample data on the live site again, so the demo starts clean. Tell the coordinator when it is done.
- [ ] T042 [US6] On the live URL, with a timer, run part D of `specs/005-assistant/release-checklist.md` once, in order: Sara asks and applies for 2 days inside the current week; Arjun approves from Home and sees Sara as off; Priya adds a new engineer, opens the checklist and the activity log. Fill in "Seen", "Result" and the time taken. Then fill in the counts in part E (leave the owner's lines empty). Five minutes or less passes.
- [ ] T043 (owner) [US6] Read `specs/005-assistant/release-checklist.md` and `delivery/permission-review.md`. If every line passes: load the live sample data again if wanted, sign part E, and tag `v1.0.0`. If a line fails, decide what happens to it (spec User Story 6, scenario 11).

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
- **US6 (Phase 9)**: needs every phase before it.

### Within Each Phase

- Foundational: T006 → T007. T008 → T009. T011 → T012 (needs T007). T013 → T014 (needs T009 and
  T012). T013 → T015. T016 → T017 (needs T009, T013, T014, T015). T018 last (needs T014, T015, T017).
  T010 beside the others; T015 beside T014.
- US1: T019 → T020; T021 beside them; then T022 → T023.
- US2 to US5: T024, T025, T026 in that order, each one task; T027 after T022.
- Polish: T028, T029 and T030 in parallel.
- US6: T031 → T032 → T033 → T034 (owner). T035 beside T031 to T033. Then T036 → T037 (owner) →
  T038 → T039 → T040 → T041 (owner) → T042 → T043 (owner).

### Test-first pairs (the test task, then the code task)

T006 → T007 · T008 → T009 · T011 → T012 · T013 → T014 · T016 → T017 · T019 → T020

T015 writes its own test first inside one task, and it is `[Rule]`. T005 and T010 each write
their own test first inside one task; they are not `[Rule]`. T018 is
itself a test: it pins what T012, T014, T015 and T017 built.

### `[Rule]` tasks (run on Opus)

T006 to T009, T011 to T020, T031 to T033

- `can()`: T006, T007.
- What an answer may show (grounding, Principle VII): T008, T009.
- The data the tools can reach: T011, T012.
- The tools: T013, T014. The client that carries the tools, the key and every request to the AI
  service: T015. The loop that runs the tools: T016, T017. The test that pins their reach: T018.
- The action that makes the grants for the tools: T019, T020.
- The reviews and their fixes: T031, T032, T033.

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
| FR-004 1 to 500 characters | T008, T009, T019, T020, T021, T023 | test + browser |
| FR-005, FR-006 Waiting; this visit's list | T021, T023 | browser |
| FR-007 Each question alone | T016, T017, T025 | test + browser |
| FR-008 Nothing stored, no log | T018, T020, T026 | test + browser |
| FR-009 Three kinds of fact, server tools | T013, T014, T018 | test |
| FR-010 Same rule as the cards | T014, T023 | test + browser |
| FR-011 Balances only | T013, T014, T025 | test + browser |
| FR-012 The server sets the person | T011, T013, T014, T019, T020 | test |
| FR-013 Nothing else can be read | T018, T026, T031 | test + browser + review |
| FR-014 Today's date | T016, T017, T024 | test + browser |
| FR-015 No internet | T018 | test |
| FR-016, FR-018 No tool changes anything | T018, T026 | test + browser |
| FR-017 Says it can't, names the screen | T005, T008, T009, T026 | test + browser |
| FR-019, FR-020 The source line, by PeopleHub | T005, T008, T009, T019, T020, T023 | test + browser |
| FR-021 Only from the sources | T009, T017, T025 | test + browser |
| FR-022 The fixed reply | T005, T025 | test + browser |
| FR-023 No source, no answer | T008, T009, T019 | test |
| FR-024 Partly covered | T017, T025 | browser |
| FR-025 No working-day maths | T005, T017, T025 | browser |
| FR-026 Short and plain | T017, T023, T024 | browser |
| FR-027 Plain text only | T018, T021 | test + review |
| FR-028 "Isn't available", Try again | T005, T016, T017, T019, T020, T021, T027 | test + browser |
| FR-029 No other page depends on it | T018, T027 | test + browser |
| FR-030 Starts with no key | T003, T015, T022, T027 | test + build + browser |
| FR-031 No half answers | T008, T016, T017 | test |
| FR-032 Key on the server | T003, T004, T015, T018, T027, T031 | test + search + review |
| FR-033 20 questions an hour | T010, T019, T020 | test |
| FR-034 Caps on one question | T015, T016, T017 | test |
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
| FR-058 Placeholder gone | T022 | browser |
| FR-059 No salary or ID numbers | T031 | review |
| SC-001 Two examples, three roles | T023, T039, T040 | browser |
| SC-002 12 balance numbers | T023 | browser |
| SC-003 Source line always right | T008, T019, T023 | test + browser |
| SC-004 10 uncovered questions | T025, T040 | browser |
| SC-005 10 other-people tries | T013, T026, T040 | test + browser |
| SC-006 6 action requests | T018, T026, T040 | test + browser |
| SC-007 AI off | T027 | browser |
| SC-008 Under 10 seconds; never over 30 | T016, T023 | test + timer |
| SC-009 Key appears nowhere | T018, T027, T035 | test + search |
| SC-010 Permission rows tested | T006, T007 | test |
| SC-011 20 of 20 | T039 | browser |
| SC-012 21 of 21 | T038 | browser |
| SC-013 All tests green | T036 | test |
| SC-014 Demo in five minutes | T042 | browser |
| SC-015 No open finding | T033, T034 | review |
| SC-016 README in 15 minutes | T035 | run |
| SC-017 Under 2 seconds at 500 | T028, T040 | script |
| SC-018 No crash | T016, T022, T025, T026 | test + browser |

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
- **Money.** T023 to T026, T036 and T040 ask real questions: about 80 in all. That is a few
  cents at `gpt-4.1-mini`'s list price. Never script them.
- **No new package, one new setting, no migration.** If a task seems to need more, stop and
  report.
- **One database.** It also serves the live site. Asking questions changes nothing. The browser
  tasks that change data (T024's holiday, T027's changes, the live checklist) end with a reload.
- **Wrong answers go to the planner.** If a real answer is wrong, the fix is in the prompt or a
  tool description, which are contract text. Report it; do not tune the prompt in code on your
  own.
- **Earlier-phase code changed by this phase**, and only this: `lib/types.ts` (three action
  names), `lib/domain/permissions.ts` and its test (three rules), `lib/config.ts` (one function),
  `.env.example` and `render.yaml` (one name), `tests/target-source.test.ts` (one more check),
  `app/(app)/assistant/page.tsx` (the real screen), `scripts/measure.ts` (one address), plus
  whatever route A findings name
  (T033).
- **Not built here**: remembering earlier questions, saved conversations, answers about requests
  or other people, counting working days, any action, a policy screen, a second or fallback model,
  a second AI service, retries,
  streaming, a stored limit, feedback buttons, reports on questions. Put ideas in
  `specs/005-assistant/delivery/parking-lot.md`.
