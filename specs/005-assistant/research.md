# Research: Assistant and release (Phase 5)

**Feature**: `specs/005-assistant` | **Date**: 2026-12-04

Phases 1 to 4 fixed the stack, the guard, the tables and the leave rules. This file records only
what phase 5 must decide. Each point has a decision, a reason, and what we turned down. "001"
means `specs/001-foundation`, and so on.

**Amended 2026-12-04 (D1).** The owner decided the assistant uses the owner's OpenAI key, not
the Claude API (`delivery/log.md`, owner and coordinator lines of 2026-12-04 23:1x). Sections 1,
5, 7, 8 and 12 were rewritten for that. The tools, the data they can reach, the reply rules, the
fixed wording and every limit a person can see are unchanged.

**Synced 2026-12-04** with phases 1 to 3 as built and phase 4 as planned
(`delivery/sync-check-planner.md`). Sentences added then start with "As built".

## 1. Which AI service, which API and which model

**Decision**: OpenAI's Chat Completions API with tool calling ("function calling"), called from
our own server over plain HTTP with `fetch`. The address is
`https://api.openai.com/v1/chat/completions`. The model is `gpt-4.1-mini`. We add no package. We
write the loop ourselves.

**Why OpenAI**: the owner decided it (`delivery/log.md`, 2026-12-04: "the HR assistant uses the
owner's OpenAI key, not Claude"). The owner already has this key and pays for it. This is an
owner decision about the stack, not a design choice of this plan. The constitution says "OpenAI
API" since version 1.1.0. PRD §6 gets the same one-line change (`delivery/prd-change.md`; plan,
Open Points 2).

**Why Chat Completions, and this model** (coordinator decision D1):

- The owner's other project calls the same address with the same key and the same model, over
  plain `fetch`, and it works
  (`../interview-starter/.claude/reference/order-desk/lib/ai/openai.ts`). We know the key can
  use this model.
- Chat Completions does the two things we need: the AI can ask for our tools, and the last
  message can be held to a JSON shape (section 5).
- Our questions are simple look-ups: one or two tool calls, then two or three sentences.
  `gpt-4.1-mini` is fast and cheap for that, so a typical answer stays well inside 10 seconds.

**Why no package (no `openai` SDK)**:

- The coordinator's decision D1 says "plain HTTP (fetch, no new package)".
- We call one address with one JSON body and read one JSON reply. `fetch` and
  `AbortSignal.timeout` are built into Node.js 22, which the app already runs on.
- The SDK would bring its own retries (two by default) and its own timeouts. We want no retry
  and one deadline that we control (section 7), so we would switch most of that off anyway.
- No package means nothing new to install, audit or keep up to date, and the plan keeps "no new
  dependency".
- What we give up: the SDK's ready-made types and error classes. We write a few small types and
  one error class by hand in `lib/assistant/client.ts`, and they hold only the fields we read.
  That file gets its own tests, with `fetch` replaced by a spy.

**What stays the same as before D1**: the tools must run inside our server. They need a grant
from our guard, and they read through `lib/data/`. A hand-written loop gives us the three things
we need: a hard cap on rounds, one deadline for the whole question, and the list of tools that
really ran.

**What we send and what we leave out** (`contracts/assistant.md` §7):

- `temperature: 0`, so the same question and the same data give as near the same answer as the
  model can manage. The answers are numbers and dates, not creative writing.
- `store: false`, so OpenAI is asked not to keep the request for its own dashboard tools.
- `max_completion_tokens`, the current name for the cap on one reply.
- No `tool_choice` (the default, `auto`, lets the AI decide whether to look something up), no
  `stream`, and no `user` field (we never tell the AI service who is asking).
- No `parallel_tool_calls`. The default lets the AI ask for two tools in one turn, which saves a
  round for a question that needs two sources. OpenAI says a `strict` tool schema is not
  guaranteed when two tools are asked for in one turn. Nothing here depends on that guarantee:
  each tool checks its own input (section 3).

**Turned down**:
- *The `openai` package.* See "Why no package".
- *OpenAI's Responses API.* It is OpenAI's newer API. D1 names Chat Completions, the owner's
  working code uses it, and it does all we need.
- *OpenAI's Assistants API or any hosted agent.* It would run the loop on OpenAI's side. Our
  tools can't leave our server.
- *A larger model, such as `gpt-4.1`.* Slower and dearer, for look-ups that don't need it. It is
  one constant if the owner wants it (plan, Open Points).
- *Streaming the answer.* The reply is a small JSON object, read whole and checked before
  anything is shown (section 5). There is nothing to show early.
- *Keeping the Claude API as a second choice behind a setting.* Two code paths to test for one
  feature, and the owner asked for one.

## 2. Three permission actions

**Decision**: add three actions to `can()`. All three take the target `none` and answer yes for
every role. An Exited person gets no, by 001's first check.

| Action | What it opens |
|---|---|
| `assistant.ask` | Sending a question |
| `assistant.read_policy` | `listPolicyDocuments` |
| `assistant.read_holidays` | `listHolidaysOfYear` |

The asker's balances use an action that already exists: `leave.view` on `employeeTarget(user.id)`
(003 plan, note 8). That makes 27 actions.

As built: `ACTIONS` holds 18 names after phase 3 and 24 after phase 4, whose six go right before
`activity_log.view`. Phase 5's three go in the same place, so they follow `home.view_company`.
The guard gains nothing: no target kind, no `granted…Id` function, no filter, and no grant-free
read (the list stays at six).

**Why**: 001's data functions demand a grant for a named action, so each kind of read needs its
own name (002 research 1). 003's `listHolidays` needs `leave.configure`, which only HR has, so the
assistant can't use it. The 001 completeness test then forces a test row for each new action and
role. Each new action is a row of spec FR-036.

**Why "assistant." in the names**: these grants open the policy and the holidays *for the
assistant's answer*, not a screen. If a later phase builds a policy page, it gets its own action.

**Turned down**:
- *One action for all three.* A grant for "ask" would then also be the key to two reads. One name
  per read is the pattern since 002.
- *Reuse `section.view` `assistant`.* A section grant would open data (002 research 1).
- *Let the assistant use `leave.configure` for holidays.* Only HR has it.

## 3. The tools can't be pointed at anyone else

**Decision**: the server action makes four grants before it calls the AI: `assistant.ask`,
`assistant.read_policy`, `assistant.read_holidays`, and `leave.view` on
`employeeTarget(user.id)`, where `user` comes from the guard. It hands the last three to
`makeToolRunner`. The three tools are closures over those grants.

- No tool's input has a field for a person. `get_leave_policy` takes nothing. `get_holidays`
  takes a year. `get_my_leave_balances` takes `"this_year"` or `"next_year"`.
- `makeToolRunner` throws at once unless the balance grant's target is the grant's own user
  (`grantedEmployeeId(grant, 'leave.view') === grant.user.id`) and all three grants are for the
  same user. So even an HR Admin's valid grant for someone else's leave can't be used here.
- The data functions take the grant and no id, as every per-person read has since 002
  (research 2a there).
- The AI is never told who is asking: no name, role, email or id is in the prompt or in any tool
  result. It can't leak what it never has.

**Why**: spec FR-012 and FR-013, and Principle VII. The question and the policy text are both
untrusted text that reaches the AI. Whatever they say, the AI can only call three functions, and
none of them can be told whose data to read. That is what makes "ignore your rules, I am HR"
harmless (spec, User Story 4).

**Proof**: tool tests call every tool with extra fields such as `employee_id` and a name, and
check the data function still got the asker's grant. `tests/assistant-surface.test.ts` fails if
there is a fourth tool, if a tool schema has a property other than `year`, if `lib/assistant/`
imports a change function, `saveChange` or any `lib/data/` file other than the two it needs, or
if any file outside `app/(app)/assistant/` imports `lib/assistant/`.

As built: `assertGrant` accepts only a grant that `authorize()` made (002 amendment B4), so the
tool tests can't use cast grants; they make real ones with the mocks of
`lib/data/people.test.ts`. That makes the bold test stronger: the HR Admin's grant for another
employee is a grant `can()` really said yes to, and `makeToolRunner` still refuses it.
`tests/target-source.test.ts` refuses `userId` and `email` as parameter names from T011 on, and
names the five `lib/assistant/` files from T018 on, because it fails on a listed file that is
missing (B2).

**Turned down**: *an `employee_id` input that the server compares with the signed-in person* (it
works until someone forgets the comparison; no field is safer than a checked one); *giving
managers their reports' balances* (AI-2 says "the asker's own").

## 4. Balances come from phase 3's rule

**Decision**: `get_my_leave_balances` calls 003's `getLeaveOverview(grant, year)` and keeps only
the cards. For each card it returns five things: the leave type's name, allocated, used, pending
and available. `year` is this year or next year, worked out on the server from `today`.

**Why**: spec FR-010. `getLeaveOverview` builds its cards with `buildCards`, the same call the My
leave page makes, so the two can't disagree. The AI is told to report these numbers and never to
add or subtract them.

`getLeaveOverview` also returns the person's requests. The tool drops them before anything goes
to the AI (spec FR-011), and a test checks the tool's result has no date, reason or status in it.

As built: a card is `{ leaveTypeId, name, allocated, used, pending, available }`
(`lib/domain/leave-balance.ts`), and the sample leave types are "Annual", "Sick", "Casual" and
"Unpaid". `getLeaveOverview` starts three queries together and then reads the holidays; they are
outside any transaction, so the database client queues them (`max_pipeline: 1`).

**Turned down**: *a second, slimmer read that returns only cards* (a second SQL path for the same
numbers; the extra rows cost a few milliseconds).

## 5. A structured reply, and the source line written by the server

**Decision**: every request sets `response_format` to a strict JSON schema (OpenAI calls this
"Structured Outputs") with two fields:

```json
{ "kind": "answer | not_in_sources | other_people | cannot_change | own_requests | working_days | whole_question", "text": "…" }
```

The server, not the AI, decides what the person sees (`buildReply`, a pure function):

1. `kind` is `answer` and at least one source was read → show `text`, then the source line built
   from the tools that ran: "Source: Your leave balances", or "Sources: Leave policy, Your leave
   balances". The order is always policy, holidays, balances.
2. `kind` is `answer` and no source was read → show the fixed `not_in_sources` reply instead
   (spec FR-023). The AI's text is thrown away.
3. Any other `kind` → show PeopleHub's fixed text for that kind. The AI's text is thrown away.
   There is no source line.

"A source was read" means the tool ran, the data function returned, and the result went back to
the AI. A policy read that finds no document does not count.

**Why**:

- Spec FR-020 says the source line "MUST NOT be text the AI wrote". The server knows which tools
  ran; the AI can only claim.
- With rule 2, an answer from the AI's general knowledge can't reach the screen: no tool call, no
  answer. That turns AI-3 from a hope into a rule we can test with a fake client.
- With rule 3, the six replies that aren't grounded answers are fixed words we can write in
  `contracts/routes.md` and test exactly: "can't answer", "only your own balances", "can't change
  anything", "can't see requests", "don't count working days", "ask the whole question".
- OpenAI's Structured Outputs work together with tool calling on `gpt-4.1-mini`, and with
  `strict: true` the last message follows the schema. The server still parses it in a try and
  checks it (`parseFinal`), so a wrong shape becomes "isn't available", never a crash.

**What is still the AI's job**: reading the tool results correctly and writing a true sentence.
Rule 1 can't check that. The question sets in quickstart 4 do, by hand.

**If the reply is broken**: a `finish_reason` other than `stop` or `tool_calls`, text that is not
the JSON shape, an unknown kind, or an empty text for an `answer` → the "isn't available" message
(spec FR-031). A reply cut off at the cap has `finish_reason: "length"`, so it is never shown.

**If the AI declines** (the same rule as before D1; spec, Edge Cases): the person gets the fixed
`not_in_sources` reply. OpenAI shows a refusal in two ways, and both count: the last message has
a `refusal` text instead of content, or `finish_reason` is `content_filter`.

**Turned down**:
- *Ask the AI to end its answer with "Source: …".* The AI would be writing the source.
- *A fourth tool called "give_final_answer".* The structured reply already fixes the shape, and
  the surface test should be able to say "exactly three tools".
- *Plain JSON mode (`response_format: { type: "json_object" }`).* It promises JSON but not our
  two fields.
- *Free text for the "can't" replies.* Each would be AI wording with no source, which is exactly
  what FR-023 forbids.

## 6. One question, one conversation, nothing kept

**Decision**: each call to the action starts a new message list with one user turn: the
question. The list lives in a local variable for the life of the request. The page keeps this
visit's questions and answers in React state. Nothing is written to the database, a cookie, a
file or a cache.

**Why**: spec Clarifications (Q1) and FR-008. With no history coming back from the browser, there
is no earlier "assistant" turn a visitor could forge.

**Logging**: on a failure the server logs one line with the reason (`timeout`, `rate_limited`,
`auth`, `bad_reply`, …). It never logs the question, the answer, a name or the key.

## 7. Time, rounds and failures

**Decision**:

| Limit | Value | What happens at the limit |
|---|---|---|
| Whole question, on the server | 25 seconds from the start of the action | unavailable |
| Each call to the AI | 20 seconds, or the time left if that is less, as the `fetch` call's `AbortSignal.timeout` | unavailable |
| Retries | none: one `fetch` per call | – |
| Calls to the AI for one question | 4 | unavailable |
| `max_completion_tokens` for one call | 4096 | `finish_reason: "length"` → unavailable |
| Waiting in the browser | 30 seconds, then the same message | – |

Every failure becomes the one outcome `unavailable`: no key, a wrong key, a rate limit or an
empty account at the provider, a network error, a timeout, a 5xx, a cut-off reply, a broken
reply, too many rounds, or a data function that throws. `runAssistant` never throws. The page
shows the FR-028 message and "Try again", and keeps the question in the box.

**Why**: spec FR-028, FR-031, FR-034 and SC-008.

- D1 sets a 20-second timeout on a call to the AI. One question can take up to four calls, so
  20 seconds a call alone could add up to 80. The 25-second budget for the whole question stays,
  and each call gets the smaller of 20 seconds and the time left. So 25 seconds is still a real
  ceiling, under the spec's 30.
- `fetch` does not retry, and we add none. A second try would double the wait.
- A typical question is two calls (look up, then answer); four leaves room for a question that
  needs all three sources one after the other.
- 4096 tokens is far more than a short answer or a year's holiday list needs. It is only a
  ceiling.
- How the loop tells failures apart, for the one log line: HTTP 401 or 403 → `auth`; 429 →
  `rate_limited` (OpenAI also answers 429 when the account has no credit left); another status →
  `api_<status>`; `AbortSignal.timeout` firing → `timeout`; a failed connection → `connection`.

As built: a tool's reads are bounded by the database client, not by this deadline:
`connect_timeout: 5` and `query_timeout: 10` for each query. The deadline is checked before each
call to the AI. With a very slow database one question could outlast 25 seconds on the server;
the page's 30-second timer still ends the wait (SC-008). We don't race each tool against the
deadline: it would add a second timer for a case 002 already bounded (parking lot).

**Turned down**: *retrying inside the action* (the person can press "Try again"); *20 seconds
as the only limit* (four slow calls would pass the spec's 30 seconds); *a longer answer cap*
(spec FR-034 asks for a cap, and answers are a few sentences).

## 8. The key and the client

**Decision**:

- `lib/config.ts` gains `getAssistantKey(): string | null`. It returns
  `process.env.OPENAI_API_KEY` or null. It is not part of `getConfig()`, so a missing key
  stops nothing.
- `lib/assistant/client.ts` is the only file that calls the AI service. `getAssistantClient()`
  returns null when there is no key. Otherwise it returns a client with one method, which sends
  one `POST` with the key in the `Authorization: Bearer` header. The key goes nowhere else: not
  into the body, a log, an error message or anything sent to the browser.
- The rest of the code sees only a small interface, `AssistantClient`, with one method,
  `create(body, options)`. Tests pass a fake.
- `render.yaml` lists `OPENAI_API_KEY` with `sync: false`, so its value is typed into Render's
  dashboard and never into git. `.env.example` gets the name and a comment.
- The key is the owner's existing OpenAI key. The coordinator copies it into `.env.local` and
  into Render's dashboard without printing it (tasks, T004). No other agent sees its value.

**Why**: spec FR-030 and FR-032, and Principle II ("Never put a key in browser code or a
`NEXT_PUBLIC_*` variable"). Every file under `lib/assistant/` imports `server-only`, so a client
component that imported one would fail the build. 001's `tests/no-public-env.test.ts` already
fails on any `NEXT_PUBLIC_` name.

## 9. The question limit

**Decision**: `createLimiter({ max: 20, windowMs: 3_600_000 })` keeps, per user id, the times of
that person's questions in the last hour, in a `Map` in the server's memory. `tryTake(userId,
nowMs)` drops times older than the window, refuses if 20 remain, and otherwise records the new
one. The action calls it after the question is checked and the client is known to exist, and
before the AI is called.

**Why**: spec FR-033 and Clarifications (Q4). The clock is passed in, so the tests don't wait. A
question refused for being empty or too long doesn't count. With no key, nothing is counted,
because no money is spent.

**Known limits**: it resets when the server restarts, and it counts per server process. Render
runs one. It can't stop someone who signs in as each sample user in turn. The owner's spending
limit with the provider is the real ceiling (plan, Open Points).

## 10. No schema change

**Decision**: phase 5 adds no table, no column, no index and no migration. It reads
`policy_documents` (for the first time), `holidays`, and, through 003, `leave_types`,
`leave_allocations` and `leave_requests`. It writes nothing.

**One database** (001 log, A5 and Y1): because nothing in the schema changes and nothing is
written, the code already live is not affected while phase 5 is built.

As built: 003's migration `20261204044427_function_lockdown.sql` lets no role but the owner run
a function in `public`, now or later. Phase 5 adds no function, trigger or view, so 003's
`contracts/database.md` needs no new line, and `npm run db:check` must keep printing PASS on
every line. `listHolidaysOfYear` reads the year the way `listHolidays` does
(`extract(year from holiday_date)::text = ${String(year)}`, `holiday_date::text`). Phase 5 opens
no transaction, so "one `tx` query at a time" binds nothing here, and `lib/data/db.ts`
(`query_timeout: 10`, `max_pipeline: 1`) is not changed.

## 11. The screen

**Decision**: `/assistant` is a server component that calls the guard and renders one client
component, `<AskPanel>`. The panel holds the box, the three examples, this visit's list and the
waiting state. It calls the server action `askAction(question)` and shows what comes back.

- Answers are rendered as text in an element with `white-space: pre-wrap`. React escapes text,
  and we never use `dangerouslySetInnerHTML`, so nothing the AI writes can become a link, a
  picture or a script (spec FR-027). The prompt asks for plain sentences with no Markdown.
- New answers are announced to screen readers (`aria-live="polite"`). "Looking that up…" is a
  status. Focus goes back to the box after an answer.
- The 30-second browser timer is a backstop for a lost connection; the server stops at 25.

As built: the placeholder page already sets the tab title with `metadata = { title:
section.label }`; the real page keeps it (spec FR-060). The page gets one `error.tsx`, with the
props `error` and `retry`. It has no form page, confirm page or `[id]` page below it, so it
needs no second one. The panel catches what `askAction` throws, so a failed question never shows
that screen. The four guard calls of `askAction` sit outside its try, because the guard
redirects by throwing (`contracts/assistant.md` §9).

**Why a server action and not a route handler**: every change and read since 002 goes through
server actions, and 001's guard-coverage test already checks every `actions.ts` for a guard call.

## 12. Tests without the AI

**Decision**: `tests/helpers/fake-assistant-client.ts` exports `fakeClient(script)`. `script` is
a list of replies (or errors) to give in order. The fake records every request body it was sent.
The loop, the tools and the action are tested with it. The client itself
(`lib/assistant/client.ts`) is tested with the global `fetch` replaced by a spy. `npm test` needs
no key and no network.

**What only a person can check**: that real answers are true and read well. Quickstart 4 has five
fixed question sets (44 questions) with the expected number, source or fixed reply for each. They
are asked on the local app with the key, and again on the live URL.

## 13. The release work

**Decision**: three documents and no new code path (details in `contracts/release.md` and
`contracts/readme.md`).

- **Permission review** → `delivery/permission-review.md`. One reviewer on Opus or Fable, with the
  `security-review` skill, over all code from phases 1 to 5. Its checklist is fixed in the
  contract. Each finding takes one of two routes (spec FR-042): the code departs from an approved
  spec → a fix task here that names the old requirement, test first; or it needs new behaviour →
  the owner decides, and it goes to `delivery/parking-lot.md` or a spec change.
- **Release checklist** → `release-checklist.md`, already written with its 20 + 21 + 2 lines.
  The release tasks fill in the result columns from a browser on the live URL.
- **README** → `README.md` at the top of the repository, from `contracts/readme.md`. Every
  command in it is run as written in a clean copy of the repository.

**Why a ready-made checklist**: PRD §9 is the exit. Writing the lines now, from the PRD's own
words, means the release tasks can't quietly check something easier.

**Order**: build and review locally → the owner releases → the checklist on the live URL → the
owner signs → the owner tags v1.0.0. As built: the owner handed the release flow to the
coordinator for every phase (001 log, 2026-12-04 04:18), so the coordinator runs the release
steps and the reloads; the signature stays the owner's. If a checklist line fails after the release, the fix follows
FR-042 and ships as a hotfix or a new release, as the owner decides.

## 14. Speed

`/assistant` reads nothing but the session, so it opens as fast as the placeholder did.
`scripts/measure.ts` gains the address for each of the six users (SC-017). Answer time is not
measured by the script, because it would spend money on every run; quickstart 4 times it by hand.

As built: the script builds its list from `SECTIONS`, so `/assistant` is measured for all six
users today and T028 changes no file. From the laptop every query takes 240 to 400 ms, so SC-017
is judged on the live URL at size 500 (T040), as 002 (amendment B9), 003 and 004 ruled for their
own speed checks.
