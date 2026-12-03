# Research: Assistant and release (Phase 5)

**Feature**: `specs/005-assistant` | **Date**: 2026-12-04

Phases 1 to 4 fixed the stack, the guard, the tables and the leave rules. This file records only
what phase 5 must decide. Each point has a decision, a reason, and what we turned down. "001"
means `specs/001-foundation`, and so on. "The skill" means the `claude-api` skill, which
AGENTS.md names for the HR assistant.

## 1. Which Claude surface and which model

**Decision**: the Messages API with tool use, called from our own server through the official
TypeScript SDK, `@anthropic-ai/sdk`. The model is `claude-opus-5-5` (Claude Opus 5.5), with
`output_config.effort` set to `"low"`. We write the loop ourselves with `client.messages.create`.

**Why**:

- PRD §6 and the constitution both say "Claude API … with tool use, called only from the server".
- The tools must run inside our server. They need a grant from our guard, and they read through
  `lib/data/`. A hosted agent product would run the loop somewhere that has neither.
- The skill says to default to `claude-opus-5-5` unless the owner names another model. It is the
  current Opus. Our questions are simple look-ups, and the skill says such routes "do well at
  `low`" effort. Opus 5.5's own default is `medium`, so we set it.
- A hand-written loop needs no beta feature, and it gives us three things we need: a hard cap on
  rounds, one deadline for the whole question, and the list of tools that really ran.

**What Opus 5.5 does not accept** (the skill; each one is a 400 error): `thinking: { type:
"disabled" }`, a thinking budget, `temperature` / `top_p` / `top_k`, a forced `tool_choice`
(`any` or `tool`), and a prefilled assistant turn. We send none of them. `tool_choice` is left at
its default, `auto`.

**Turned down**:
- *Managed Agents.* Anthropic would host the loop and the tools' sandbox. Our tools can't leave
  our server, the PRD names the Claude API, and it is a beta product.
- *The SDK's tool runner.* It writes the loop for us, but it is a beta helper, and we would still
  have to hook in the round cap, the deadline and the source list.
- *Claude Haiku or Sonnet.* Cheaper and faster. The skill says model choice for cost is the
  owner's call, never ours. It is one constant if the owner wants it (plan, Open Points).
- *Streaming the answer.* The reply is a small JSON object, read whole and checked before
  anything is shown (section 5). There is nothing to show early.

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

**Turned down**: *a second, slimmer read that returns only cards* (a second SQL path for the same
numbers; the extra rows cost a few milliseconds).

## 5. A structured reply, and the source line written by the server

**Decision**: every request sets `output_config.format` to a JSON schema with two fields:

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
- The skill says structured outputs work with tool use on Opus 5.5 and guarantee the shape.

**What is still the AI's job**: reading the tool results correctly and writing a true sentence.
Rule 1 can't check that. The question sets in quickstart 4 do, by hand.

**If the reply is broken**: `stop_reason` other than `end_turn`, text that is not the JSON shape,
an unknown kind, or an empty text for an `answer` → the "isn't available" message (spec FR-031).
The one exception is `stop_reason: "refusal"`: the AI declined, so the person gets the fixed
`not_in_sources` reply (spec, Edge Cases).

**Turned down**:
- *Ask the AI to end its answer with "Source: …".* The AI would be writing the source.
- *The API's citations feature.* It cites documents passed in the request, not tool results, and
  the skill says it can't be combined with a JSON output format.
- *A fourth tool called "give_final_answer".* A forced tool call is rejected by Opus 5.5, and the
  surface test should be able to say "exactly three tools".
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
| Each call to the AI | the time left, passed as the request's `timeout` | unavailable |
| SDK retries | `maxRetries: 0` | – |
| Calls to the AI for one question | 4 | unavailable |
| `max_tokens` for one call | 4096 | `stop_reason: "max_tokens"` → unavailable |
| Waiting in the browser | 30 seconds, then the same message | – |

Every failure becomes the one outcome `unavailable`: no key, a wrong key, a rate limit from the
provider, a network error, a timeout, a 5xx, a cut-off reply, a broken reply, too many rounds, or
a data function that throws. `runAssistant` never throws. The page shows the FR-028 message and
"Try again", and keeps the question in the box.

**Why**: spec FR-028, FR-031, FR-034 and SC-008. The SDK retries twice by default, and the skill
warns that wall-clock time can reach `timeout × (retries + 1)`; with retries off and the
remaining time as each call's timeout, 25 seconds is a real ceiling. A typical question is two
calls (look up, then answer); four leaves room for a question that needs all three sources.
4096 tokens is far more than a short answer needs, and it leaves room for the model's thinking,
which Opus 5.5 can't switch off.

**Turned down**: *retrying inside the action* (the person can press "Try again"); *16 000
`max_tokens`, the skill's general default* (spec FR-034 asks for a cap, and answers are a few
sentences); *an `AbortController`* (the per-request timeout does the same job with what the
skill's SDK notes document).

## 8. The key and the client

**Decision**:

- `lib/config.ts` gains `getAssistantKey(): string | null`. It returns
  `process.env.ANTHROPIC_API_KEY` or null. It is not part of `getConfig()`, so a missing key
  stops nothing.
- `lib/assistant/client.ts` is the only file that constructs the SDK client:
  `new Anthropic({ apiKey, maxRetries: 0 })`. `getAssistantClient()` returns null when there is
  no key. The key is passed in, so the app behaves the same on a laptop that happens to have
  other Claude sign-ins.
- The rest of the code sees only a small interface, `AssistantClient`, with one method,
  `create(body, options)`. Tests pass a fake.
- `render.yaml` lists `ANTHROPIC_API_KEY` with `sync: false`, so its value is typed into Render's
  dashboard and never into git. `.env.example` gets the name and a comment.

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

**Why a server action and not a route handler**: every change and read since 002 goes through
server actions, and 001's guard-coverage test already checks every `actions.ts` for a guard call.

## 12. Tests without the AI

**Decision**: `tests/helpers/fake-assistant-client.ts` exports `fakeClient(script)`. `script` is
a list of replies (or errors) to give in order. The fake records every request body it was sent.
The loop, the tools and the action are tested with it. No test file imports `@anthropic-ai/sdk`
for anything but types, and `npm test` needs no key and no network.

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
owner signs → the owner tags v1.0.0. If a checklist line fails after the release, the fix follows
FR-042 and ships as a hotfix or a new release, as the owner decides.

## 14. Speed

`/assistant` reads nothing but the session, so it opens as fast as the placeholder did.
`scripts/measure.ts` gains the address for each of the six users (SC-017). Answer time is not
measured by the script, because it would spend money on every run; quickstart 4 times it by hand.
