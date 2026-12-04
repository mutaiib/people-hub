VERDICT: IN SCOPE

# Audit: 005-assistant batch 04 with 05 (T001, T016-T020)

2026-12-04. Branch `feature/005-assistant`, HEAD `89535f2`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 04 builder report.

**Before commit: `contracts/assistant.md` §8 needs a small amendment for two test-file exceptions
(point 1).**

## What I ran

- `npm test` (database variables unset, key empty): 2237 passed, 1 skipped. `npm run lint`: clean.
- Compared the system prompt with §5 by script: identical (3259 characters).
- Searches for log calls, key-shaped strings and leftover `zz-*` files: three log calls, none of
  the others.
- Not run: `build`, `db:seed`, `db:check`, anything against the database or OpenAI.

## Scope and process

- New: `lib/assistant/prompt.ts`, `run.ts`, `app/(app)/assistant/actions.ts`, their tests, and
  `tests/assistant-surface.test.ts`. `target-source.test.ts` gains the five must-exist files. No
  page, guard, `can()`, data, tool, client or package change.
- `tasks.md`: ticks only on T001 and T016 to T020. T021 on is open.
- `[Rule]` tasks ran on three Opus subagents, by the report. Failing-first output is shown for
  T016 (38) and T019 (35, with guard coverage), and each surface check was proved with a bad file.
  2144 + 93 = 2237.

## Checks

| Check | Result |
|---|---|
| Request body | Exactly the seven fields; `store: false`, temperature 0, `gpt-4.1-mini`, 4096. A test lists the banned fields |
| No name, role or id in a body | The loop is never given the user; its input has five keys, none a person. A test searches every body sent. The question is sent as typed |
| Rounds and deadline | Four calls at most; 25 s budget, 1 s minimum, 20 s per call or the time left |
| Error reasons | `auth` (401, 403), `rate_limited`, `api_<status>`, `timeout`, `connection`, `error`, in the contract's order; refusal and `content_filter` give `not_in_sources` |
| Logging | Only `assistant unavailable:` and a reason, once per failure. No question, reply, user or key |
| Prompt | Word for word; holds only the date and year |
| Action | Steps in order; all five guard calls outside the try; `employeeTarget(gate.user.id)` only; limiter after the client check and before the data grants; one export |
| Outcomes | `no_access`, `invalid`, `unavailable`, `limited`, `answer`, `fixed` as §9. All its required cases are tested; stand-in grants only here, as allowed |
| Surface test | All eight checks of §8, reading files from disk; no `.env` file is read |
| No network in tests | The loop uses the fake client; the action mocks client and loop; the surface test only reads files |

## For the coordinator (none changes the verdict)

1. **The surface test is narrower than §8 in two places, ahead of the contract.** Check 8 skips
   test files, and check 2 skips `lib/data/assistant.test.ts` by name. Read word for word, both
   would fail on tests that tasks require, and neither weakens anything that ships. The builder
   disclosed both (Q1, Q2, deviations 3 and 4). Our rule is spec first: have the planner write
   them into §8.
2. **T001 was ticked over two departures.** `ACTIONS` has 27 names where the task says 24 and
   "if anything differs, stop"; the cause is T007, committed earlier, and it is harmless. And
   `db:seed`, which reloads the live site's data, ran before `db:check` had run in this batch; it
   passed afterwards. The report does not say who approved the seed; confirm that you did.
3. Builder Q3: 403 and `AbortError` are built but untested. Worth two test rows (on Opus).
4. Builder Q4: a literal `null` reply would be logged as `connection`. The person still sees
   "unavailable". Fine to park.
5. Nothing has been sent to OpenAI yet; T023 is the first real call.
