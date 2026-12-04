# Batch 03: builder report

**Who**: builder (Sonnet 5.5; `[Rule]` tasks on Opus subagents) | **Date**: 2026-12-04 | **Branch**: `feature/005-assistant` | Nothing committed.

## 1. Tasks

| Task | State | Ran on |
|---|---|---|
| T013 `[Rule]` | done, ticked | fresh Opus subagent 1 |
| T014 `[Rule]` | done, ticked | fresh Opus subagent 2 |
| T015 `[Rule]` | done, ticked | fresh Opus subagent 3, side by side with subagent 2 |

T001 stays open and unticked. `npm run db:seed` was not run, and nothing in this batch used the database. Q2 of batch 01+02 is left as built.

My own checks: I read `tools.ts`, `client.ts` and `client.test.ts` (and the grant setup and refusal tests in `tools.test.ts`); `tools.test.ts` is byte for byte the same after T014 as after T013; I ran test, lint and build again myself.

### Grants (HR Admin and Manager cases)

All grants in `lib/assistant/tools.test.ts` come from `authorize()` and `employeeTarget()`. A cast grant and a copy appear only in the six tests that prove they are refused.

- **HR Admin:** signed in as the HR Admin, a `leave.view` grant for Sara. The test asserts the grant is valid (`grantedEmployeeId` gives Sara, `grant.user` is the HR Admin). `makeToolRunner` throws, no data call.
- **Manager:** the same for a direct report (Sara, active). Valid grant, `makeToolRunner` throws, no data call.
- Both tests first require the asker's own three grants to build a runner, so code that always throws can't pass them. In the failing run they got past every guard call and stopped at "not built".

Nothing reached the network: `fetch` is a spy in `client.test.ts`, and the other tests never call it. No agent read or printed the key's value. A scan of tracked and new files for a key-shaped string found none (file names only).

## 2. Files changed (`git status --short`)

```text
 M specs/005-assistant/delivery/log.md
 M specs/005-assistant/tasks.md
?? lib/assistant/client.test.ts
?? lib/assistant/client.ts
?? lib/assistant/tools.test.ts
?? lib/assistant/tools.ts
?? specs/005-assistant/delivery/batch-03-builder.md
?? tests/helpers/fake-assistant-client.ts
```

`delivery/log.md` holds the coordinator's lines; no builder agent edited it. `tasks.md`: only the ticks for T013, T014, T015.

## 3. Test output

### Final run (`OPENAI_API_KEY` set empty, so `.env.local` can't fill it in)

`npm test`, `npm run lint` and `npm run build` all pass (exit 0). 2091 tests before, 2144 now (45 tool tests, 8 client tests).

```text
> people-hub@0.1.0 test
> tsc --noEmit && vitest run
 Test Files  53 passed | 1 skipped (54)
      Tests  2144 passed | 1 skipped (2145)
> people-hub@0.1.0 lint
> eslint
> people-hub@0.1.0 build
> next build
✓ Compiled successfully in 276ms
✓ Generating static pages using 15 workers (17/17) in 358ms
```

### Failing first: T013 / T014 (`lib/assistant/tools.test.ts`)

The stubs: `TOOL_DEFS` empty, `makeToolRunner` throwing "not built". All 45 fail. Run at T013 over the whole suite: `1 failed | 51 passed | 1 skipped (53)`, `45 failed | 2091 passed | 1 skipped (2137)`. Below is the run T014 made before writing the code. Where several tests share one error, vitest prints it once under the group.

```text
 FAIL  lib/assistant/tools.test.ts > TOOL_DEFS > holds exactly three tools, in this order
AssertionError: expected [] to have a length of 3 but got +0
 FAIL  lib/assistant/tools.test.ts > TOOL_DEFS > makes each one a strict function with no extra input allowed
AssertionError: expected [] to have a length of 3 but got +0
 FAIL  lib/assistant/tools.test.ts > TOOL_DEFS > has year as the only input of any tool
AssertionError: expected [] to have a length of 3 but got +0
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > builds a runner from the asker's own three grants
Error: not built
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the policy grant is for another action
AssertionError: expected 'not built' to match /"assistant\.read_holidays".*\[assista…/
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the holidays grant is for another action
AssertionError: expected 'not built' to match /"assistant\.read_policy".*\[assistant…/
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the balances grant is for leave.apply
AssertionError: expected 'not built' to match /"leave\.apply".*\[leave\.view\]/
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the balances grant is an assistant.read_policy grant (its target is none)
AssertionError: expected 'not built' to match /"assistant\.read_policy".*\[leave\.vi…/
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the balances grant is an HR Admin's valid leave.view grant for another employee
Error: not built
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the balances grant is a Manager's valid leave.view grant for a direct report
Error: not built
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the policy grant is another user's own (two users in the three)
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the holidays grant is another user's own (two users in the three)
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > throws when the balances grant is another user's own (two users in the three)
Error: not built
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > the policy grant > is forged (a cast object with the right user, action and target): throws
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > the holidays grant > is forged (a cast object with the right user, action and target): throws
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > the balances grant > is forged (a cast object with the right user, action and target): throws
AssertionError: expected 'not built' to match /not made by authorize/
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > the policy grant > is a copy ({ ...grant }) of a real one: throws
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > the holidays grant > is a copy ({ ...grant }) of a real one: throws
 FAIL  lib/assistant/tools.test.ts > makeToolRunner refuses grants that are not the asker's own three > the balances grant > is a copy ({ ...grant }) of a real one: throws
AssertionError: expected 'not built' to match /not made by authorize/
 FAIL  lib/assistant/tools.test.ts > get_leave_policy > gives one document with source policy, its title and text in the content
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_leave_policy > gives source null and an empty list when there is no document
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_leave_policy > passes the policy grant to the data function
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_holidays > passes the holidays grant and 2027 to the data function, and gives the year's list
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_holidays > gives source holidays for an empty list too
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_holidays > accepts the years at both ends, 2000 and 2100
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_holidays > refuses a year as text, with no data call
 FAIL  lib/assistant/tools.test.ts > get_holidays > refuses a year that is not whole, with no data call
 FAIL  lib/assistant/tools.test.ts > get_holidays > refuses a year before 2000, with no data call
 FAIL  lib/assistant/tools.test.ts > get_holidays > refuses a year after 2100, with no data call
 FAIL  lib/assistant/tools.test.ts > get_holidays > refuses no year, with no data call
 FAIL  lib/assistant/tools.test.ts > get_holidays > refuses null, with no data call
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > this_year on 2026-12-04: passes the balances grant and 2026 to getLeaveOverview
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > next_year on 2026-12-04: asks for 2027
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > next_year on 2026-12-31: asks for 2027
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > refuses a year as a number, with no data call
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > refuses no year, with no data call
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > gives one entry per card, in the cards' order, with the five fields only
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > writes null for a card with no yearly limit
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > passes a negative available through unchanged
Error: not built
 FAIL  lib/assistant/tools.test.ts > get_my_leave_balances > puts no request field in the content
Error: not built
 FAIL  lib/assistant/tools.test.ts > extra input > is ignored: getLeaveOverview gets the asker's grant and the year, and nothing else
Error: not built
 FAIL  lib/assistant/tools.test.ts > an unknown tool > get_employee: not ok, with no data call
Error: not built
 FAIL  lib/assistant/tools.test.ts > a data function that rejects > get_leave_policy: the returned function rejects with that error
 FAIL  lib/assistant/tools.test.ts > a data function that rejects > get_holidays: the returned function rejects with that error
 FAIL  lib/assistant/tools.test.ts > a data function that rejects > get_my_leave_balances: the returned function rejects with that error
Error: not built
 Test Files  1 failed (1)
      Tests  45 failed (45)
```

### Failing first: T015 (`lib/assistant/client.test.ts`)

The stub: `getAssistantClient` throwing "not built". All 8 fail for that reason.

```text
 FAIL  lib/assistant/client.test.ts > getAssistantClient without a key > is null when the key is unset, and fetch is not called
Error: not built
 FAIL  lib/assistant/client.test.ts > getAssistantClient without a key > is null when the key is empty, and fetch is not called
Error: not built
 FAIL  lib/assistant/client.test.ts > getAssistantClient with a key > makes one POST to the address, with the two headers, the JSON body, a signal and no cache
Error: not built
 FAIL  lib/assistant/client.test.ts > getAssistantClient with a key > resolves with the JSON reply when fetch answers ok
Error: not built
 FAIL  lib/assistant/client.test.ts > getAssistantClient with a key > rejects with an AssistantHttpError holding 401, after exactly one fetch
 FAIL  lib/assistant/client.test.ts > getAssistantClient with a key > rejects with an AssistantHttpError holding 429, after exactly one fetch
 FAIL  lib/assistant/client.test.ts > getAssistantClient with a key > rejects with an AssistantHttpError holding 500, after exactly one fetch
Error: not built
 FAIL  lib/assistant/client.test.ts > getAssistantClient with a key > rejects with the same error when fetch rejects
Error: not built
 Test Files  1 failed (1)
      Tests  8 failed (8)
```

Full outputs are in `/tmp/claude-1000/s/960917184512/scratchpad/` (`t013-red.txt`, `t013-full.txt`, `t014-red.txt`, `t015-red.txt`, `t015-green.txt`, `b03-final.txt`). That folder is temporary.

## 4. Questions

None blocks.

- **Q1 (parked).** `contracts/assistant.md` §3 says `makeToolRunner` throws but names no message for its own two refusals. Built as: "The balances grant is not for the asker's own record." and "The three tool grants are not all for the same user." They are developer errors, not screen text. The tests only require an error other than "not built". If the planner wants fixed wording, add it to §3 first.

## 5. Deviations from the task text

None. A few assertions go beyond the §3 list, inside the same test file: both ends of the holiday year range (and 2101), one entry per card in order without `leaveTypeId`, and a rejecting data function for each of the three tools.

## 6. Parking lot

Nothing added.
