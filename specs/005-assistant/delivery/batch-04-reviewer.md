VERDICT: PASS

# Batch 04 (with 05) review: 005-assistant T001, T016 to T020

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/005-assistant`, on top of `89535f2`. I reviewed the
uncommitted changes only:
- `lib/assistant/run.ts` and its test;
- `lib/assistant/prompt.ts`;
- `app/(app)/assistant/actions.ts` and its test;
- `tests/assistant-surface.test.ts`;
- the `tests/target-source.test.ts` diff;
- the ticks in `tasks.md`.

I read them against `contracts/assistant.md` §5, §7, §8 and §9, and the builder report. I did not
read the rest of `specs/005-assistant/delivery/`, `.delivery/` or `.env*.local`. I changed no code.
I did not touch the database.

## What I ran myself

| Check | Result |
|---|---|
| The new and changed tests, with `guard-coverage`, in a separate worktree on HEAD (removed afterwards), with `OPENAI_API_KEY` empty | 200 passed |
| 23 mutations, one at a time, in that worktree (table below) | 20 caught. 2 survivors are the same in effect as the real code (no finding). 1 is a real gap, F1 |
| `npm test` with `OPENAI_API_KEY` empty | 56 files pass, 1 skipped. 2237 tests pass |
| `npm run lint` | exit 0 |
| `npm run build`, `db:seed`, `db:check` | Not re-run by me (shared `.next` and shared database). The builder reports all exit 0 |
| Test-first | The red runs fail against stubs that throw "not built": T016 38 of 38, and T019 34 of 35. The 35th, "exports askAction and nothing else", was already true of the stub. `guard-coverage` also failed on the stub. The builder checked that both test files are byte for byte their red-run copies. T018 shows each of checks 1 to 8, and the must-exist list, failing on a temporary bad file. I found no `zz-*` file left |

| # | Mutation | Result |
|---|---|---|
| R1 | `store: true` | caught (1) |
| R2 | A `user` field in the body | caught (2) |
| R3 | `MAX_ROUNDS` 5 | caught (1) |
| R4 | Call timeout = time left, with no 20 s cap | caught (2) |
| R5 | No deadline check before a call | caught (1) |
| R6 | 403 not mapped to `auth` | **survives** (F1) |
| R7 | `TypeError` not mapped to `connection` | caught (1) |
| R8 | The question logged | caught (1) |
| R9 | A refusal keeps what was read | caught (1) |
| R10 | `read` gains a source without checking `ok` | survives; the same in effect, since an `ok: false` outcome has no `source` |
| R11 | The user's name added to a message | caught (3) |
| R12 | `length` treated like `content_filter` | caught (1) |
| P1 | No weekday in the prompt date | caught (1) |
| A2 | The second `authorize` wrapped in a try that returns `unavailable` | caught (the redirect test) |
| A3 | The limiter before the client check | caught (1) |
| A4 | The untrimmed question passed on | caught (1) |
| A5 | Fixed replies always in the Employee wording | caught (2) |
| A6 | `employeeTarget(policy.user.id)` | survives; the same in effect, since every grant from `authorize()` in one request is for the same user, and `makeToolRunner` throws otherwise |
| A7 | No check for a null target | caught (1) |
| A8 | The question in the catch's log line | caught (1) |
| A9 | `today` in UTC, not the company time zone | caught (1) |
| A10 | The AI's text shown for a fixed kind | caught (7) |

## The loop (T016, T017): `lib/assistant/run.ts`

- The constants are exactly §7's: `gpt-4.1-mini`, 4096, 4 rounds, 25 000, 20 000 and 1 000 ms.
- **Every body has exactly the seven fields** of §7:
  - `model`, `max_completion_tokens`, `temperature: 0` and **`store: false`**;
  - `messages`;
  - `tools: [...TOOL_DEFS]`;
  - `response_format`: `json_schema`, named `assistant_reply`, `strict`, with `FINAL_SCHEMA`.

  No `tool_choice`, `parallel_tool_calls`, `stream`, `user`, `metadata`, `n` or
  `web_search_options`. The test pins the seven fields and each banned one.
- **`messages`** starts with the system prompt and the question only.
- **The steps** follow §7 in order:
  - each call checks the time left, and gives `timeout` under 1 s;
  - each call gets `min(20 000, time left)`;
  - a missing choice or message gives `bad_reply`;
  - `tool_calls` with an empty list gives `bad_reply`;
  - after `tool_calls`, it pushes the assistant message with the calls unchanged, then one `tool`
    message for each call, in order;
  - a call's input is parsed in a try, and bad JSON gives "The tool input was not valid JSON."
    with no tool run;
  - `read` gains a source only when `ok` is true and `source` is not null;
  - `stop` with a refusal, and `content_filter`, give `not_in_sources` with `read: []`;
  - `stop` otherwise runs `parseFinal`, and null gives `bad_reply`;
  - any other finish gives `stopped_<finish_reason>`;
  - after 4 rounds it gives `too_many_rounds`.
- **Error reasons**, in §7's order:
  - `AssistantHttpError` 401 or 403 → `auth`, 429 → `rate_limited`, any other → `api_<status>`;
  - `TimeoutError` or `AbortError` → `timeout`;
  - `TypeError` → `connection`;
  - anything else → `error`.

  `runAssistant` catches everything. The test also covers a thrown `null`, a tool that throws at
  once, and a clock that throws.
- **Logging**: one `console.error("assistant unavailable:", reason)` on each `unavailable`, and
  nothing else in `lib/assistant/`. The test pins that the line holds the reason and not the
  question, and that a final reply logs nothing.
- **Nothing about the person**: the test checks that no body holds Sara's name, role or id, and
  that no body has a `user` field. `RunInput` has no user at all.

## The prompt: `lib/assistant/prompt.ts`

- `FINAL_SCHEMA` is §5's.
- I compared the template with the §5 text block, placeholders put back: **3259 characters, equal
  byte for byte**.
- `longDate` builds the weekday from the UTC date, so the server's time zone can't shift it.
  "2026-12-04" gives "Friday 4 December 2026".
- The prompt holds no person and no sentence of the policy.

## The surface test (T018): `tests/assistant-surface.test.ts`

All eight §8 checks are there, and each names the file that breaks it:
1. The tools are read from the file's syntax tree. A list that is not written out in full is
   reported, not trusted.
2. Imports are found with `ts.preProcessFile`, so `import`, `export … from`, `import()` and
   `require` are all seen.
3. to 8. The rest of §8's checks.

- Test files are left out of checks 3, 4 and 6, as §8 says. They are also left out of check 8
  (builder Q1).
- Check 2 leaves out `lib/data/assistant.test.ts` by name (builder Q2). That is T011's own test,
  and it never ships.
- Both choices are sound. They need a line in §8, not a code change.
- The test never opens a `.env*` file: the file walker skips them by name.
- `target-source` gains the five must-exist assistant files.

## The action (T019, T020): `app/(app)/assistant/actions.ts`

- It starts with `"use server"` and exports `askAction` only.
- The steps run in §9's order:
  1. `authorize('assistant.ask', none)`;
  2. `checkQuestion`;
  3. the client, or `unavailable`;
  4. `questionLimiter.tryTake(gate.user.id, Date.now())`, or `limited`;
  5. `read_policy`, `read_holidays`, `employeeTarget(gate.user.id)` (null → `no_access`) and
     `leave.view`, each refusal giving `no_access`.
- **All five guard calls are outside the try**, so a sign-in redirect reaches Next.js. The test
  pins this for the first call and for each later one (A2).
- Steps 6 to 9 sit in one try:
  - `todayInZone(COMPANY_TIME_ZONE)`;
  - `makeToolRunner` with the three grants;
  - `runAssistant` with the trimmed question and `Date.now`;
  - `buildReply`, then `sourceLine` or `fixedReplyText(key, gate.user.role)`.
- The catch logs only the word "error".
- The person's id comes only from the guard. A question that names another id still gives one
  `employeeTarget(gate.user.id)`.
- It redirects nowhere, revalidates nothing and writes nothing.
- The stand-in grants appear only in `actions.test.ts`, where the guard, the tools and the loop
  are mocked, as §9 allows. The real-grant tests of the tools (batch 03) still pass.

## T001

- The builder checked `.env.local` with `test -f` only. **This closes my batch 01 F2.**
- The ticks in 001 to 004, the named files and settings, `npm test`, lint and build all match
  what T001 asks.
- `db:seed` ran in 10.4 s (150 employees, 1 policy document) under the batch instruction, and
  `db:check` passed on every line afterwards. Running the seed before the check is a harmless
  change of order.
- The tick is justified.

## No network, no key value

- `run.test.ts` uses only `fakeClient`. Its one mention of "fetch" is the text inside a
  `TypeError`.
- `actions.test.ts` mocks the client.
- No test reaches OpenAI.
- I searched the diff and every new file for an OpenAI-shaped key (`sk-` plus 10 or more
  characters): **nothing was found**.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (builder Q3) | `lib/assistant/run.test.ts` | Two of §7's error mappings have no test: 403 → `auth`, and `AbortError` → `timeout`. My R6 mutant (403 dropped) survived. The code is right; only the pin is missing. §7's test list names six errors and leaves these two out | The planner adds the two cases to §7's list. Then add two test rows on Opus (one line each in the existing table) |
| F2 | LOW (builder Q4) | `run.ts`, `response.choices?.[0]` | If the service ever answered with a literal JSON `null`, `response.choices` throws a `TypeError`, and the reason logged is `connection`, not `bad_reply`. The person sees "unavailable" either way. This is the contract's own wording | Accept, or the planner writes `response?.choices?.[0]` into §7 |
| F3 | LOW (builder Q1, Q2; contract wording) | `tests/assistant-surface.test.ts` | Check 8 leaves out test files, and check 2 leaves out `lib/data/assistant.test.ts` by name. Both are sensible, but §8 doesn't say either | The planner adds one line to §8 for each |
| F4 | NOTE (carried) | `parseFinal` | Batch 01 F1 is still open: must a fixed reply's `text` be a string? The prompt now says "leave text empty" and the schema requires a string `text`, so with `strict` the risk is small | The planner closes it, or accepts it as built |

## Note for the coordinator

The batch is ready to commit. Next comes the page (US1 screens), which check 7 already expects:
`app/(app)/assistant/page.tsx` exists from 001. T004 (the key, by you only) is still the only
thing between this and one real question.
