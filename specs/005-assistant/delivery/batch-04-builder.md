# Batch 04 (with 05): builder report

**Who**: builder (Sonnet 5.5; `[Rule]` tasks on Opus subagents) | **Date**: 2026-12-04 | **Branch**: `feature/005-assistant` | Nothing committed.

## 1. Tasks

| Task | State | Ran on |
|---|---|---|
| T001 (setup checks and seed) | done, ticked (two notes in section 5) | builder |
| T016 `[Rule]` | done, ticked | fresh Opus subagent 1 |
| T017 `[Rule]` | done, ticked | fresh Opus subagent 1 |
| T018 `[Rule]` | done, ticked | fresh Opus subagent 2 |
| T019 `[Rule]` | done, ticked | fresh Opus subagent 3 |
| T020 `[Rule]` | done, ticked | fresh Opus subagent 3 |

### T001

- Ticks in 001 to 004: the only unticked tasks are 001 T008 and T054, 002 T072, and 004 T044 and T045. None is in the ranges T001 names, apart from the two exceptions it allows.
- All named files exist, `.env.local` included (tested with `test -f`, never opened).
- Read and confirmed: `query_timeout: 10`, `max_pipeline: 1`, `ADDRESSES` built from `SECTIONS`, the card's fields, `holiday_date::text`, `CLAUDE.md` points at the 005 plan.
- `npm test` (53 files, 2144 passed, 1 skipped), `npm run lint` and `npm run build` passed before the seed.
- `npm run db:seed`: exit 0, 21:13:49 to 21:14:00 (10.4 s, limit 3 minutes). 150 employees, 20 leave requests, 48 onboarding tasks, 1 policy document. Checksum `d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029`.
- `npm run db:check`: exit 0, every line PASS, the function lockdown lines included.

### My own checks

- I ran test, lint and build again myself after the last task. After T017 and after T018 I also re-ran `npm test`.
- I read `run.ts`, `actions.ts`, `actions.test.ts`, the surface test and the `target-source` diff.
- `run.test.ts` and `actions.test.ts` are byte for byte the same as the copies saved at their failing runs.
- The system prompt in `prompt.ts` equals the text block in `contracts/assistant.md` §5 (3259 characters).
- No `zz-*` file is left.

### Grants, network, key

- `askAction` has all five guard calls outside the try. The only data target is `employeeTarget(gate.user.id)`.
- Stand-in grants are only in `actions.test.ts`, where the whole guard is mocked, as T019 allows. This batch adds no other grant; the real-grant tests of the tools (batch 03) still pass.
- Tests and builds ran with `OPENAI_API_KEY` set empty. No test calls the real AI. No agent opened `.env.local` or printed the key; `db:seed` and `db:check` load that file themselves. A scan of tracked and new files for a key-shaped string found none.

## 2. Files changed (`git status --short`)

```text
 M specs/005-assistant/delivery/log.md
 M specs/005-assistant/tasks.md
 M tests/target-source.test.ts
?? app/(app)/assistant/actions.test.ts
?? app/(app)/assistant/actions.ts
?? lib/assistant/prompt.ts
?? lib/assistant/run.test.ts
?? lib/assistant/run.ts
?? tests/assistant-surface.test.ts
?? specs/005-assistant/delivery/batch-04-builder.md
```

`delivery/log.md` holds the coordinator's line; no builder agent edited it. `tasks.md`: only the ticks for T001 and T016 to T020.

## 3. Test output

### Final run

`npm test`, `npm run lint` and `npm run build` all exit 0. 2144 tests before, 2237 now.

```text
 Test Files  56 passed | 1 skipped (57)
      Tests  2237 passed | 1 skipped (2238)
✓ Compiled successfully in 459ms
✓ Generating static pages using 15 workers (17/17) in 249ms
```

### Failing first: T016 (`lib/assistant/run.test.ts`)

All 38 new tests fail because `runAssistant` is a stub that throws "not built". Where several tests share one error, vitest prints it once under the group.

```text
 FAIL  lib/assistant/run.test.ts > the request > sends exactly the seven fields, no banned field, and one system and one user message
Error: not built
 FAIL  lib/assistant/run.test.ts > the request > puts today's date, with its weekday, and the year in the system message
Error: not built
 FAIL  lib/assistant/run.test.ts > one look-up > runs the tool, sends its result back, and ends with the answer and its source
Error: not built
 FAIL  lib/assistant/run.test.ts > one look-up > gives runTool the parsed input, an object and not a string
Error: not built
 FAIL  lib/assistant/run.test.ts > tool results > sends each of two tools asked for in one turn back as its own tool message, in order
Error: not built
 FAIL  lib/assistant/run.test.ts > tool results > sends a tool's ok: false message back, adds nothing to read, and goes on
Error: not built
 FAIL  lib/assistant/run.test.ts > tool results > does not run a tool whose input is not JSON, says so in its tool message, and goes on
Error: not built
 FAIL  lib/assistant/run.test.ts > tool results > adds nothing to read for a policy read with no document (source null)
Error: not built
 FAIL  lib/assistant/run.test.ts > tool results > holds in read only the sources of tools that returned ok: true with a source
Error: not built
 FAIL  lib/assistant/run.test.ts > tool results > adds the source of a tool read in a later round too
Error: not built
 FAIL  lib/assistant/run.test.ts > final messages > passes an answer with no tool call through as final with read []
Error: not built
 FAIL  lib/assistant/run.test.ts > final messages > passes the fixed kind not_in_sources through as final
 FAIL  lib/assistant/run.test.ts > final messages > passes the fixed kind other_people through as final
 FAIL  lib/assistant/run.test.ts > final messages > passes the fixed kind cannot_change through as final
 FAIL  lib/assistant/run.test.ts > final messages > passes the fixed kind own_requests through as final
 FAIL  lib/assistant/run.test.ts > final messages > passes the fixed kind working_days through as final
 FAIL  lib/assistant/run.test.ts > final messages > passes the fixed kind whole_question through as final
Error: not built
 FAIL  lib/assistant/run.test.ts > refusals > turns a stop reply with refusal set into not_in_sources with read [], even after a tool was read
Error: not built
 FAIL  lib/assistant/run.test.ts > refusals > turns finish_reason content_filter into not_in_sources with read []
Error: not built
 FAIL  lib/assistant/run.test.ts > broken replies > is unavailable when the final content is not JSON
Error: not built
 FAIL  lib/assistant/run.test.ts > broken replies > is unavailable when finish_reason is length
Error: not built
 FAIL  lib/assistant/run.test.ts > broken replies > is unavailable for a stop with content null and no refusal
Error: not built
 FAIL  lib/assistant/run.test.ts > broken replies > is unavailable for tool_calls with an empty list
Error: not built
 FAIL  lib/assistant/run.test.ts > broken replies > is unavailable for a reply with no choices
Error: not built
 FAIL  lib/assistant/run.test.ts > limits > stops after four tool_calls replies in a row: too_many_rounds, after exactly four calls
Error: not built
 FAIL  lib/assistant/run.test.ts > limits > stops with timeout, and makes no second call, when the clock jumps 26 seconds after the first call
Error: not built
 FAIL  lib/assistant/run.test.ts > limits > gives the first call 20 000 ms, then the time left, and never more than 20 000
Error: not built
 FAIL  lib/assistant/run.test.ts > limits > never gives a call more than 20 000 ms, however many rounds and however still the clock
Error: not built
 FAIL  lib/assistant/run.test.ts > errors > turns AssistantHttpError(401) from the client into unavailable with its reason
 FAIL  lib/assistant/run.test.ts > errors > turns AssistantHttpError(429) from the client into unavailable with its reason
 FAIL  lib/assistant/run.test.ts > errors > turns AssistantHttpError(500) from the client into unavailable with its reason
 FAIL  lib/assistant/run.test.ts > errors > turns an error named TimeoutError from the client into unavailable with its reason
 FAIL  lib/assistant/run.test.ts > errors > turns a TypeError from the client into unavailable with its reason
 FAIL  lib/assistant/run.test.ts > errors > turns a plain Error from the client into unavailable with its reason
Error: not built
 FAIL  lib/assistant/run.test.ts > errors > is unavailable when runTool rejects
Error: not built
 FAIL  lib/assistant/run.test.ts > errors > never rejects: a thrown null, a runTool that throws at once, and a clock that throws
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  lib/assistant/run.test.ts > nothing about the person asking > sends no body that holds the user's name, role or id, and no body with a user field
Error: not built
 FAIL  lib/assistant/run.test.ts > the log line > holds the reason and not the question, and a final reply logs nothing
Error: not built
 Test Files  1 failed | 53 passed | 1 skipped (55)
      Tests  38 failed | 2144 passed | 1 skipped (2183)
```

### Failing first: T019 (`app/(app)/assistant/actions.test.ts`)

34 of the 35 new tests fail because `askAction` is a stub that throws "not built". The one that passes is "exports askAction and nothing else", which the stub already meets. The 35th failure is `tests/guard-coverage.test.ts`: the stub had no guard call yet.

```text
 FAIL  tests/guard-coverage.test.ts > guard coverage > every page, action and route outside the public list calls authorize( or requireUser(
AssertionError: These files call neither authorize( nor requireUser(: app/(app)/assistant/actions.ts: expected [ 'app/(app)/assistant/actions.ts' ] to deeply equal []
 FAIL  app/(app)/assistant/actions.test.ts > step 1: the guard for assistant.ask > assistant.ask refused → no_access, and nothing else is called
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 1: the guard for assistant.ask > a signed-out visitor: authorize rejects with the redirect error → askAction rejects with that same error, and nothing else is called
AssertionError: expected { rejected: Error: not built } to deeply equal { …(1) }
 FAIL  app/(app)/assistant/actions.test.ts > step 2: the question > an empty question → invalid with the empty text; no limiter, no client, no other authorize
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 2: the question > a 501-character question → invalid with the too-long text; no limiter, no client, no other authorize
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 3: the client > no client → unavailable; the limiter was not called
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 4: the limiter > takes one for the asker's id at the current time
Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 4: the limiter > the limiter says no → limited with its text; runAssistant was not called
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > authorize is called with exactly the four action and target pairs, in order
Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > employeeTarget is called once, with gate.user.id
Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > employeeTarget is called once, with gate.user.id, also when the question names another id
Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > leave.view refused → no_access; runAssistant was not called
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > assistant.read_policy refused → no_access; runAssistant was not called
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > assistant.read_holidays refused → no_access; runAssistant was not called
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > employeeTarget returns null → no_access; runAssistant was not called
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > a redirect from the second authorize (assistant.read_policy) → askAction rejects with that same error; runAssistant was not called
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > a redirect from the third authorize (assistant.read_holidays) → askAction rejects with that same error; runAssistant was not called
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > a redirect from the fourth authorize (leave.view) → askAction rejects with that same error; runAssistant was not called
AssertionError: expected Error: not built to be Error: NEXT_REDIRECT { digest: 'NEXT…' } // Object.is equality
 FAIL  app/(app)/assistant/actions.test.ts > step 5: the three data grants > a redirect from employeeTarget → askAction rejects with that same error; runAssistant was not called
AssertionError: expected Error: not built to be Error: NEXT_REDIRECT { digest: 'NEXT…' } // Object.is equality
 FAIL  app/(app)/assistant/actions.test.ts > steps 6 to 8: the tools and the loop > makeToolRunner gets the three grants and today's date; runAssistant gets the client, the runner, the trimmed question, today and the clock
Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > steps 6 to 8: the tools and the loop > today is read in the company's time zone
Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > steps 6 to 8: the tools and the loop > runAssistant returns unavailable → unavailable
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > steps 6 to 8: the tools and the loop > makeToolRunner throws → unavailable, with one log line that holds only the word error
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > an answer with read ["balances"] → answer with "Source: Your leave balances"
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > an answer with read ["policy", "balances"] → "Sources: Leave policy, Your leave balances"
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > an answer with nothing read → fixed with the not_in_sources text
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > other_people for an Employee → fixed with the Employee wording
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > other_people for a manager → fixed with the longer wording
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > other_people for a hr_admin → fixed with the longer wording
AssertionError: promise rejected "Error: not built" instead of resolving
Caused by: Error: not built
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > a fixed kind (not_in_sources) never holds the AI's text
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > a fixed kind (other_people) never holds the AI's text
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > a fixed kind (cannot_change) never holds the AI's text
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > a fixed kind (own_requests) never holds the AI's text
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > a fixed kind (working_days) never holds the AI's text
 FAIL  app/(app)/assistant/actions.test.ts > step 9: the reply > a fixed kind (whole_question) never holds the AI's text
Error: not built
 Test Files  2 failed | 54 passed | 1 skipped (57)
      Tests  35 failed | 2202 passed | 1 skipped (2238)
```

### T018: each check shown failing

T018 asks for checks 2, 3, 4 and 6. Checks 1, 5, 7, 8 and the must-exist list were proved too. Every temporary file was deleted. For checks 1 and 5 a temporary bad copy of `tools.ts` was read instead of the real file, and the test was restored afterwards.

```text
-- check2
AssertionError: These files import the assistant: components/zz-bad.ts imports lib/assistant/run: expected [ Array(1) ] to deeply equal []
Tests  1 failed | 14 passed (15)
-- check3
AssertionError: These files hold api.openai.com: lib/domain/zz-bad.ts: expected [ 'lib/domain/zz-bad.ts' ] to deeply equal []
Tests  1 failed | 14 passed (15)
-- check4
AssertionError: These files contain fetch(: lib/assistant/zz-bad.ts: expected [ 'lib/assistant/zz-bad.ts' ] to deeply equal []
Tests  1 failed | 14 passed (15)
-- check6
AssertionError: These files hold OPENAI_API_KEY: lib/data/zz-bad.ts: expected [ 'lib/data/zz-bad.ts' ] to deeply equal []
Tests  1 failed | 14 passed (15)
-- check7
AssertionError: These files use dangerouslySetInnerHTML: components/assistant/zz-bad.ts: expected [ 'components/assistant/zz-bad.ts' ] to deeply equal []
Tests  1 failed | 14 passed (15)
-- check8
AssertionError: These files do not start with import "server-only";: lib/assistant/zz-bad.ts: expected [ 'lib/assistant/zz-bad.ts' ] to deeply equal []
Tests  1 failed | 14 passed (15)
-- check1-and-5
AssertionError: lib/assistant/zz-bad-tools.ts: tool 1 has a type other than "function"; tool 3 has the schema property employee_id: expected [ …(2) ] to deeply equal []
AssertionError: lib/assistant/zz-bad-tools.ts imports from @/lib/data/leave: listHolidays: expected [ 'listHolidays' ] to deeply equal []
Tests  2 failed | 13 passed (15)
-- check1-names
AssertionError: lib/assistant/zz-bad-tools.ts: TOOL_DEFS has the names get_leave_policy, get_employee, get_my_leave_balances: expected [ 'get_employee', …(2) ] to deeply equal [ 'get_holidays', …(2) ]
Tests  1 failed | 14 passed (15)
-- must-exist
AssertionError: lib/assistant/zz-missing.ts is missing: expected false to be true // Object.is equality
Tests  1 failed | 36 passed (37)
```

Full outputs are in `/tmp/claude-1000/s/308566938655/scratchpad/` (`t001-*.txt`, `t016-red.txt`, `t017-green.txt`, `t018-red-*.txt`, `t018-green.txt`, `t019-red.txt`, `t020-green.txt`, `b04-*.txt`). That folder is temporary.

## 4. Questions

None blocks. All are parked for the planner.

- **Q1.** §8 check 8 does not say test files are left out, but no test file under `lib/assistant/` starts with `import "server-only";`. Should §8 say so?
- **Q2.** §8 check 2, read word for word, fails on `lib/data/assistant.test.ts` (T011), which imports `@/lib/data/assistant`. Should §8 allow that file, or all test files?
- **Q3.** §7 lists six errors to test. Status 403 (`auth`) and `AbortError` (`timeout`) are built but have no test. Add them to the list?
- **Q4.** If the AI service ever sent a literal `null` as the reply, `response.choices?.[0]` (the contract's wording) would throw, and the log would say `connection` instead of `bad_reply`. The person still sees "unavailable".

## 5. Deviations from the task text

1. **T001, action count.** The task expects 24 names in `ACTIONS` with `home.view_company` right before `activity_log.view`. There are 27: T007 (batch 01) had already added the three assistant actions between those two, because T001 waited for phase 4's live checks. I counted this as expected and went on.
2. **T001, order.** I ran `db:seed` before `db:check`; the task lists `db:check` first. `db:check` then passed on every line.
3. **T018, check 8** leaves out `*.test.ts` (Q1).
4. **T018, check 2** leaves out `lib/data/assistant.test.ts`, by name (Q2).

T016, T017, T019, T020: none. The T018 test compares the three tool names as a set (§8 gives no order; `tools.test.ts` checks it). `actions.test.ts` has a few assertions beyond the §9 list, each for a line of §9 or `permissions.md`.

## 6. Parking lot

Nothing added.
