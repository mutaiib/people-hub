VERDICT: PASS

# Batch 03 review: 005-assistant T013, T014, T015

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/005-assistant`, on top of `1b97669`. I reviewed the
uncommitted changes only:
- `lib/assistant/tools.ts` and its test;
- `lib/assistant/client.ts` and its test;
- `tests/helpers/fake-assistant-client.ts`;
- the ticks in `tasks.md`.

I read them against `contracts/assistant.md` §3, §6 and §7 (the fake client), the D1 amendment
in `plan.md` and `research.md`, and the builder report. I did not read the rest of
`specs/005-assistant/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| The three new test files, in a separate worktree on HEAD (removed afterwards), with `OPENAI_API_KEY` empty | 60 passed: 45 tool tests, 8 client tests, and the rest |
| 14 mutations, one at a time, in that worktree (table below) | **Every one was caught** |
| `npm test` with `OPENAI_API_KEY` empty | 53 files pass, 1 skipped. 2144 tests pass |
| `npm run lint` | exit 0 |
| `npm run build` | Not re-run by me. The builder reports exit 0 with the key unset |
| Test-first | The builder's red runs fail against stubs that throw "not built": 45 of 45 tool tests, and 8 of 8 client tests. The refusal tests expect the guard's own message, so a stub can't pass them. The HR Admin and Manager tests got past every guard call in the red run and stopped at "not built", so they build real grants. The builder checked that `tools.test.ts` did not change between T013 and T014 |

| # | Mutation | Caught by |
|---|---|---|
| M1 | No "balances grant is the asker's own" check | 2 tests (HR Admin, Manager) |
| M2 | No "all three grants are for one user" check | 3 tests |
| M3 | No `assertGrant` on the policy grant | the forged, copied and wrong-action policy tests |
| M4 | The overview's `requests` added to the balances content | "puts no request field in the content", and the shape tests |
| M5 | The card's `leaveTypeId` sent | the five-fields test |
| M6 | Holiday year 1999 accepted | 1 test |
| M7 | The tool's input passed on to `getLeaveOverview` | the extra-input test |
| M8 | `source` "policy" with no document | 1 test |
| M9 | A data error caught in the tool | the "rejects" test |
| M10 | One retry on an error status | 3 tests ("exactly one fetch") |
| M11 | The error reply's body read into the error | 3 tests |
| M12 | No `cache: "no-store"` | 1 test |
| M13 | No `AbortSignal` | 1 test |
| M14 | The key put in the address | the address test |

## The tools (T013, T014): `lib/assistant/tools.ts`

**`TOOL_DEFS`.**
- There are exactly three, in the order `get_leave_policy`, `get_holidays`,
  `get_my_leave_balances`.
- Each is `{ type: "function", function: { name, description, parameters, strict: true } }`,
  and each schema has `additionalProperties: false`.
- The only property in any schema is `year`. It is an integer for holidays, and an enum
  `this_year`/`next_year` for balances.
- I compared the three descriptions, the `year` description and the three `ok: false` messages
  with the contract text: **all are word for word**.

**`makeToolRunner`**, before it returns anything:
1. `assertGrant(policy, 'assistant.read_policy')`;
2. `assertGrant(holidays, 'assistant.read_holidays')`;
3. `grantedEmployeeId(balances, 'leave.view')`;
4. then it throws unless that id is `balances.user.id`, and unless the policy and holidays grants
   are for the same user.

So the id comes only from the grant, and the three checks are exactly §3's.

**The grant tests use real grants and cover the refusals.** Every grant comes from `authorize()`
and `employeeTarget()`, with the mocks of `people.test.ts`.
- **HR Admin**: signed in as Priya, a real `leave.view` grant for Sara. The test first proves the
  grant is valid (`grantedEmployeeId` gives Sara), then that `makeToolRunner` throws with no data
  call.
- **Manager**: the same, for an Active direct report.
- **Other cases**: two users across the three grants; the policy and holidays grants for the
  wrong action; a balances grant for `leave.apply` or for `assistant.read_policy`.
- The only casts are the forged grants. A `{ ...grant }` copy of each of the three is also
  refused.

**The function it returns** reads only `input.year`, through `yearField`. Any other field is
never read or passed on.
- **`get_leave_policy`** passes the policy grant and returns `{"documents":[{title,text}]}`.
  `source` is `policy`, or null with no document.
- **`get_holidays`** passes an integer year from 2000 to 2100 with the holidays grant. Anything
  else gives the contract's message and no data call. `source` is `holidays`, even for an empty
  list.
- **`get_my_leave_balances`** accepts only `this_year` or `next_year`, and works the year out
  from `today`. It calls `getLeaveOverview(grants.balances, year)` and sends, for each card in
  order, only `leave_type` (the card's `name`), `allocated`, `used`, `pending` and `available`.
  **No request, date, reason, status, person's name or id is sent.** The `requests` in the mock
  are pinned as absent, `null` passes through for no limit, and a negative `available` passes
  through unchanged.
- An unknown tool name gives "There is no such tool." and no data call. A data error is not
  caught.

The imports are exactly the ones T014 allows.

## The client over `fetch` (T015, D1): `lib/assistant/client.ts`

- It starts with `server-only`. The hand-written types `ToolDef`, `ToolCall`, `ChatMessage`,
  `ChatRequest`, `ChatResponse` and `AssistantClient` are field for field §6's.
- The request body fields are exactly `model`, `max_completion_tokens`, `temperature`,
  `store: false`, `messages`, `tools` and `response_format` (`json_schema`, `strict: true`).
  There are no others. The body itself is built in T019 or later. This file only types it, and
  sends `JSON.stringify(body)` unchanged.
- `AssistantHttpError(status)` has the message "AI service answered <status>" and the name
  "AssistantHttpError", and holds the status only.
- `API_URL` is the contract's address.
- `getAssistantClient()` returns null when `getAssistantKey()` is null. Otherwise `create` makes
  **one** `fetch(API_URL, …)` with:
  - `method: "POST"`;
  - `Content-Type: application/json`;
  - `Authorization: Bearer <key>`;
  - `body: JSON.stringify(body)`;
  - `signal: AbortSignal.timeout(options.timeout)`;
  - `cache: "no-store"`.

  An error status throws `new AssistantHttpError(res.status)` without reading the body. There is
  no retry and nothing is logged. **This is §6's code line for line.**
- It imports only `getAssistantKey` from `@/lib/config`. It is the only file in `app/`, `lib/` or
  `components/` with `fetch(`.

## No network in tests, no key value anywhere

- `client.test.ts` replaces the global `fetch` with a spy (`vi.stubGlobal`) before each test, sets
  the key to the made-up word `test-key` with `vi.stubEnv`, and undoes both after.
- `tools.test.ts` and the fake client don't mention `fetch` at all. The fake imports only types
  from the client.
- So no test can reach OpenAI, and the builder reports none did.
- The client tests pin that an error's message holds neither the key nor the reply body.
- I searched `lib/`, `tests/` and the builder report for anything shaped like an OpenAI key
  (`sk-` followed by 10 or more characters). **Nothing was found.** The only key in the code is
  `test-key`, inside the test.

## The fake client (T013)

`fakeClient(script)` returns `{ client, calls }`:
- it records a deep copy of each body (`structuredClone`) with its options;
- it gives the next script item, or throws `{ throw }`;
- it throws once the script is used up.

The five builders (`toolCall`, `toolCallsReply`, `text`, `finalText`, `refusalReply`) build the
reply shapes §7 describes. It imports types only and never calls `fetch`.

## Findings

No HIGH, MEDIUM or LOW findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | NIT (builder Q1) | `makeToolRunner` | §3 names no message for its two own refusals. As built: "The balances grant is not for the asker's own record." and "The three tool grants are not all for the same user." These are developer errors that never reach the screen. Under §9 the action never makes such grants, and the loop turns any error into `unavailable` | Accept. Add wording to §3 only if the planner wants it fixed |
| F2 | NOTE (carried) | `parseFinal` | Batch 01 F1 (does a fixed reply need a string `text`?) is still with the planner. Settle it before T019 builds the loop and the prompt | — |

## Note for the coordinator

The batch is ready to commit. T001 (seed) and T004 (the key in `.env.local` and Render, by you
only) are still open. Nothing here needed either.
