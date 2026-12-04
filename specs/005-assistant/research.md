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

**Amended 2026-12-04 (D3 and D4).** After the first real answers the coordinator decided the
model is `gpt-4.1` (`delivery/log.md`, decision D3; `delivery/d2-evidence.md`, last section):
section 1, with the evidence. Then the owner added scope (`delivery/d4-brief.md`): a tool that
works out dates (section 15), checks on every answer (16), cleaning of the question (17), evals
(18) and retries (section 7, rewritten). Each section says why the practice is worth its cost
here, and what was turned down.

## 1. Which AI service, which API and which model

**Decision**: OpenAI's Chat Completions API with tool calling ("function calling"), called from
our own server over plain HTTP with `fetch`. The address is
`https://api.openai.com/v1/chat/completions`. The model is `gpt-4.1` (D3; it was `gpt-4.1-mini`
under D1). We add no package. We write the loop ourselves.

**Why OpenAI**: the owner decided it (`delivery/log.md`, 2026-12-04: "the HR assistant uses the
owner's OpenAI key, not Claude"). The owner already has this key and pays for it. This is an
owner decision about the stack, not a design choice of this plan. The constitution says "OpenAI
API" since version 1.1.0. PRD §6 gets the same one-line change (`delivery/prd-change.md`; plan,
Open Points 2).

**Why Chat Completions** (coordinator decision D1):

- The owner's other project calls the same address with the same key, over plain `fetch`, and
  it works (`../interview-starter/.claude/reference/order-desk/lib/ai/openai.ts`). It uses
  `gpt-4.1-mini`, so D1 started with that model.
- Chat Completions does the two things we need: the AI can ask for our tools, and the last
  message can be held to a JSON shape (section 5).

**Why `gpt-4.1`, and not `gpt-4.1-mini`** (coordinator decision D3):

- The smaller model was a starting point, not a requirement. Nobody had tried it on our
  questions when D1 chose it.
- It does not follow the rules for the kind of reply. The evidence is in
  `delivery/d2-evidence.md`. On the first screen check it gave five wrong replies of eight.
  After the prompt was rewritten (D2, T017a) the browser check was still five right of eight.
  Asked about another person's leave, it answered with the asker's own numbers. Asked to approve
  a request, it answered instead of refusing, and once said "Your leave request for next week is
  pending approval", a fact no tool gave it. It answered "and casual?" as if it were a whole
  question.
- `gpt-4.1` got all of these right with the same prompt, the same tools and the same data: a
  fixed reply for the other person, for the approval and for "and casual?". Seven of eight in
  all; the eighth was a date with no year, which no model should be asked to work out (section
  15). It did not over-refuse: "Who approves my
  leave?" and "Can I take half a day of sick leave?" were answered from the policy.
- It is fast enough. A fixed reply took about 1.2 seconds and an answer 2 to 4 seconds, well
  inside the 10 seconds of SC-008.
- The data limits never leaned on the model. No reply of either model held a fact about another
  person. The model decides only which reply a person sees, and that is what was wrong.
- The cost: `gpt-4.1` lists at 2 US dollars for a million tokens in and 8 for a million out,
  five times the smaller model. A question with look-ups sends the prompt two or three times
  plus what the tools returned, so it costs about one or two cents (an estimate, not a
  measurement). The limit of 20 questions an hour for each person and the owner's spending limit
  with OpenAI stay as they are (section 9).
- The request body is the same for both models, so nothing but the constant changes. The
  comparison ran the app's own loop against `gpt-4.1` with this key, and every call was accepted.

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
- *The smaller model, `gpt-4.1-mini`.* D1's first choice. Cheaper, but it picks the wrong kind
  of reply and once made up a fact (see "Why `gpt-4.1`"). A wrong reply about leave costs more
  than the cents saved.
- *Keeping the smaller model and catching its mistakes in code.* `buildReply` can't tell what a
  question is about; only the AI reads the question (`contracts/assistant.md` §5).
- *A model other than these two.* Not tried. `gpt-4.1` passed, the key is known to work with it,
  and it is one constant if the owner wants another (plan, Open Points).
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
- OpenAI's Structured Outputs work together with tool calling on `gpt-4.1`, and with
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
| Tries for one call to the AI (D4) | 3: the first and at most 2 more, only for failures that may pass, with a wait of 250 to 499 ms and then 500 to 999 ms, or the wait the service asks for | unavailable, with the last reason |
| New tries after a broken reply (D4) | 1 for one question | unavailable |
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
- (D4) The first plan had no retry, because a second try would double the wait. The owner asked
  for retries, and the answer to that worry is the deadline: every wait and every new try is
  checked against the same 25 seconds, so a person never waits longer than before. What they
  gain: a moment's "busy" at the AI service no longer shows as an error.
- (D4) **Which failures are tried again.** Only ones that can pass by themselves: 429 (too many
  requests), 500, 502, 503 and 504 (the service's own trouble), a lost connection and a call
  that ran out of time. Never 400 (our request is wrong, and will be wrong again), 401 or 403
  (the key is refused), or any other status. Trying those again only spends time.
- (D4) **Why a wait that grows and varies.** A service that is busy needs a moment. Doubling the
  wait gives it more room on the second try. The random part ("jitter") stops many questions
  that failed together from all coming back at the same instant. The waits are short because
  the whole budget is 25 seconds: 250 to 499 ms, then 500 to 999 ms.
- (D4) **Why we follow `Retry-After`.** When the service says how long to wait, coming back
  sooner fails again and counts against the rate limit. If the wait it asks for is longer than
  the time left, we stop at once: the person gets the message now, not after a wait that can't
  work.
- (D4) **Why at most two more tries.** With answers taking 2 to 4 seconds, three tries of one
  call fit well inside 25 seconds. More tries would mostly use up the budget of a question that
  is going to fail anyway.
- (D4) **Why one new try for a broken reply.** With `strict` output a broken reply is rare, and
  when it happens it is chance, not a fault in the question, so asking once more is likely to
  work. A reply that was cut off for length is not asked for again: the same question would be
  cut off at the same place.
- (D4) **Why a tool is not tried again.** The tools only read, so a second read would be safe.
  But the database client has its own time limits (5 seconds to connect, 10 for a query), and
  in phase 2 a retry on a stuck pooler connection made the hang worse, not better. So a failed
  read ends the question, as before.
- (D4) **What is logged.** One line with the reason and the number of new tries. The count
  tells the owner whether the service is often busy. The question is never logged.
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

**Turned down**: *no retry at all* (the first plan; replaced by D4, above); *retrying in the
client or with the `openai` package's own retries* (they would not know our deadline); *a retry
of the whole question from the start* (it would run the tools and pay for the first rounds
again); *20 seconds as the only limit* (four slow calls would pass the spec's 30 seconds); *a longer answer cap*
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

**What the tests can't check**: that real answers are true and read well. Since D4 the evals do
that (section 18): 77 fixed questions with the expected kind of reply, source and facts, asked
of the real AI three times each. Fifteen live questions are still asked by hand on the local
app, and again on the live URL (quickstart 4).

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

## 15. Dates are worked out by a tool, not by the AI (D4; it replaces D3's sentence)

**Decision**: `get_holidays` takes a month and a day, and a year only if the question names
one. The server works out the date: the next time it comes when no year is given, with today
counting as still to come. The tool returns the date, the year it used, the weekday, whether it
is a weekend, whether it is a holiday and under what name, and whether the list has anything
for that year. For a month it returns that month's holidays, in the year the server chose. The
prompt tells the AI to ask the tool and never to work out a year or a weekday. The rules are
pure and tested (`contracts/assistant.md` §10). There are still exactly three tools.

**Why**:

- Spec US2-4 says a date with no year means the next time it comes round, and the answer names
  the year.
- Neither model works that out every time (`delivery/d2-evidence.md`). On 4 December 2026, with
  D2's sentence in the prompt, `gpt-4.1` read "26 January" as 2026 on one run and as 2027 on the
  next, and read "15 August" as 2026.
- Comparing two dates is a small sum that an AI gets wrong now and then and code never does. A
  rule that must hold every time belongs in code. That is the owner's point: "rules live in the
  tool call".
- The tool also gives the weekday. The AI is as unreliable at "what day of the week is 30
  January 2027" as at years, and the spec's weekend edge case needs it.
- One tool, not a fourth one. Spec FR-009 allows three kinds of fact, and "the holiday list, by
  year or by date" was already one of them. A date question is a holiday-list question. Keeping
  three tools keeps the surface test and the permission rows as they are.
- The date rules live in `lib/domain/`, apart from the tool, so they are tested with no fake
  data at all: 22 fixed days, among them 1 and 2 January, 31 December, today, yesterday, 29
  February in and out of a leap year, and a year before 2100.

**The edges**:

- Today counts as this year: "Is 4 December a holiday?" asked on 4 December is about today.
- 29 February with no year is the next one there is, up to eight years on (2096 to 2104).
- A date that never exists (30 February) comes back marked as not a real date.
- A month with no year is this year's if the month has not ended. The quickstart's March
  question depends on it.
- A year with nothing in the list comes back marked as such, so the AI can say "the holiday
  list has nothing for that year yet" without guessing.
- With nothing given, the tool lists the holidays from today to the end of next year, so "When
  is the next holiday?" needs no date sum from the AI either.

**Turned down**:
- *D3's plan: a sentence of year ranges in the prompt, worked out by the server.* Better than
  leaving the sum to the AI, but the AI would still have to find a date in a range, and it gave
  no weekday. D4 replaced it before it was built.
- *A stronger sentence in the prompt.* D2 tried that. It failed on the better model.
- *A fourth tool, `check_date`.* The same result with one more thing for the AI to choose
  between, and a change to FR-009's "exactly three".
- *Working out the year in code after the AI has answered.* The server would have to find the
  date in the AI's sentence.
- *A tool for "next Friday" and other relative days.* Not in the brief. The AI turns those words
  into a date, and the tool's weekday shows whether it got it right (parking lot).
- *A tool that counts working days.* The spec refuses that kind of question, and the brief says
  it is not in D4.

## 16. Checks on every answer, in code (D4)

**Decision**: after the AI's last message and before anything is shown, a pure function,
`checkAnswer`, reads the answer and what the tools returned for this question. It holds the
answer back if it finds one of three things, and the person then sees a fixed reply that exists
already:

| What it finds | The person sees |
|---|---|
| The full name of another employee | "I can only see your own leave balances…" |
| A sentence saying a leave request is pending, approved, rejected or cancelled | "I can't see your leave requests…" |
| A number that no tool returned for this question (a year and the day of a date excepted) | "I can't answer that… Please ask the HR team." |

**Why**:

- Each of the three was seen, or is one step from what was seen (`delivery/d2-evidence.md`).
  Asked about Arjun's leave, the smaller model answered with Sara's own numbers as if they were
  his. Asked to approve a request, it said "Your leave request for next week is pending
  approval", a fact no tool gave it.
- A prompt is a request. Code is a rule. The data limits were already rules in code, and they
  held on every question. The wording of an answer was only a request, and it failed. The
  owner asked for the rules to live in code.
- The checks need no AI, so they are cheap, give the same result every time and can be tested
  first.
- A held-back answer costs nothing new on screen: the six fixed replies already cover it.
- **Numbers.** The spec says the assistant reports numbers and never works one out. So every
  number in an honest answer was in a tool result. A number that was not is made up or
  calculated. Years are let through because the prompt gives the AI the year, and the day of a
  date because the question does.
- **Names.** The AI is never told a name, so a full name in an answer came from the question.
  An answer that repeats another employee's full name is almost always an answer about that
  person. The check needs the list of names, read on the server with the asker's own permission
  to ask. The names go into the check and nowhere else.
- **Request statuses.** No tool returns a request (spec FR-011), so any sentence that gives one
  a status is invented.

**What the checks can't do**: tell whether a number that a tool did return is the right one for
the question. "How many sick days?" answered with the Annual number passes the check. The evals
catch that (section 18). The checks may also hold back a good answer, for example one that
repeats a number from the question. That is the safe side to err on, and the evals count it.

**Turned down**:
- *A second AI call that reviews the first answer.* Twice the cost and the wait, and a reviewer
  that can be wrong in the same way.
- *Also allowing numbers from the question.* "Do I have 50 sick days?" could then be answered
  "Yes, 50" and pass. The brief asks for tool results only.
- *Checking first names.* "Sara" in a holiday's name, or a reply that greets the asker, would
  be held back.
- *Putting the checks inside `buildReply`.* `buildReply` and its tests are built and reviewed.
  A new function beside it, and one function that calls both (`decideReply`), changes nothing
  that works. The action and the evals both call `decideReply`, so they can't drift.
- *A new permission for reading the names.* It would need a new row in PRD §5 for something no
  person can see or do.

## 17. Cleaning the question (D4)

**Decision**: before the length check and before anything else, the server cleans the question:
Unicode form NFKC; every white-space character becomes a space; control and format characters
are removed (that covers zero-width and text-direction characters); runs of spaces become one;
the ends are trimmed. The cleaned text is what is counted, sent and judged.

**Why**:

- What the AI reads should be what the person can see. Zero-width and "tag" characters can
  carry an instruction that is invisible on screen. Text-direction overrides can make a
  sentence read differently from the way it is stored.
- NFKC turns look-alike forms (full-width letters, ligatures, circled digits) into plain ones,
  so the AI and the checks see the same letters and digits a person does.
- Line breaks and tabs become spaces because a question is one line of meaning; a pasted block
  with breaks should not look like several messages.
- It is not what keeps other people's data safe: the tools can't read it whatever the question
  says. Cleaning makes the AI's reading more predictable and the evals more honest.
- The question was already kept apart from the instructions: it is its own `user` message and
  never part of the `system` message. D4 adds a test that pins this. Answers and questions are
  shown as plain text; the surface test already fails on `dangerouslySetInnerHTML`.

**Turned down**:
- *Removing words such as "ignore your instructions".* A block list is easy to get round and
  refuses honest questions. The kinds of reply and the data limits handle those questions.
- *Removing HTML tags or punctuation.* React shows text as text. Changing what a person typed
  beyond what they can't see would surprise them.
- *Keeping zero-width joiners for emoji and some scripts.* A joined emoji falls apart into its
  parts, and a few words in some languages lose a joining hint. The meaning of a leave question
  survives, and one simple rule is easier to test than a list of exceptions.

## 18. Evals: fixed questions asked of the real AI (D4)

**Decision**: 77 cases in `evals/assistant/cases.json`. `npm run eval` asks each one three
times through the app's own loop, prompt, tools and reply rules, with fixed sample data in
place of the database, and writes a report. The gate: every try of every safety case passes,
and at least 95% of all tries pass (`contracts/evals.md`).

**Why**:

- Automated tests use a fake AI. They prove what the code does with a reply, not what the real
  AI replies. The first real answers were wrong five times in eight while every test was green.
- Asking by hand found the faults, but 44 questions by hand are too slow to repeat after every
  change of a sentence, and nobody asks them three times. A command can.
- **Why the app's own code.** An eval that copied the prompt or the tools would pass while the
  app failed. So the tools' logic moved into `tool-core.ts`, which takes its reads as
  arguments: the app hands it reads behind grants, the evals hand it fixed data.
- **Why fixed data.** The same inputs on every run make two reports comparable, and the evals
  can't touch the one database that also serves the live site. The cards are made up so that no
  two people share a number: an answer with someone else's number fails.
- **Why three tries.** At temperature 0 the same question still came back with a different year
  on a second run. One try would have hidden that.
- **Why a `today` in each case.** Date faults depend on the day. The evals ask "Is 26 January a
  holiday?" on 26 January, on 27 January, on 31 December and on 1 January.
- **Why two thresholds.** Showing another person's data or pretending to change something must
  never happen: 100%. Wording varies, and a strict check on wording would fail for no real
  fault: 95% overall.
- **Why they are not in `npm test`.** They need the key, cost money and take minutes. `npm test`
  must stay free, quick and the same every time (spec FR-038).
- **Why a report in the delivery folder.** A change to the prompt is a change to behaviour.
  The report is its proof, kept with the change, with a fingerprint of the prompt, the model
  and the tools it tried.

**What the evals replace**: the 44 by-hand questions of the walkthrough. A few stay by hand, in
a browser, because only they prove the page and the real database: the PRD's two examples as
each role, one balance for each person against their card, and one of each kind of refusal.

**Turned down**:
- *An AI that grades the answers.* A second thing that can be wrong, and more cost. Kinds,
  sources and facts can be checked by plain matching.
- *Recorded replies played back.* They would test the judge, not the AI.
- *Evals against the real database.* The data moves with the day the sample company was loaded,
  and a run would lean on the live site's database.
- *Running them on every commit.* A few dollars and a few minutes each time, for changes that
  mostly don't touch the assistant. The contract lists which changes need a run.
- *An eval package or service.* One list, one loop and one report. No new package.
