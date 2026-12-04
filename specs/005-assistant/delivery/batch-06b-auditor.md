VERDICT: IN SCOPE

# Audit: 005-assistant batch 06b (T017a, T044-T057: D2, D3, D4)

2026-12-04. Branch `feature/005-assistant`, HEAD `fd27675`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 06b builder
report. It covers T044-T053. For T017a and T054-T057 I checked the code only; I did not read the
06a or 06f reports.

## What I ran

- `npm test` (database variables unset, key empty): 62 files, 2531 passed, 1 skipped. No eval run
  is part of it. `npm run lint`: clean.
- The eval runner without `.env.local`, key empty: stops with the "No OPENAI_API_KEY" message,
  exit code 1. Nothing was asked.
- Compared the three tool and parameter descriptions with the contract by script, and found all
  77 eval questions word for word in `contracts/evals.md`. I compared expectations and fixture
  cards by eye.
- Searched for key-shaped strings (delivery folders and `.env*.local` left out, so any eval report
  there was not searched): none.
- Not run: `build`, `npm run eval`, anything against the database or OpenAI.

## Scope and process

- Changes are those the tasks name. No page, guard, `can()` or package-lock change. The only
  package change is the `eval` script; the only seed change is `export` on `POLICY_BODY`.
- `tasks.md`: ticks only on T044-T057. T058 and T059 are open.
- `[Rule]` tasks T044-T053 ran on four fresh Opus subagents, with failing-first output shown, by
  the report. T050 touched three lines of `actions.test.ts`; disclosed and needed.
- T017a was ticked in an earlier commit; its prompt test is still untracked and lands with this
  one.

## Checks

| Check | Result |
|---|---|
| Date rules | As §10. The server picks year and weekday, in UTC, with no clock |
| `get_holidays` | Input checks, messages and the five result shapes as §3. `tool-core.ts` reaches no data or auth; grant checks in `tools.ts` kept |
| Retries | Only 429, 500, 502, 503, 504, lost connection and timeout; 3 tries a call; every wait and try held to the one 25 s deadline; one extra try for a broken reply; no tool run twice |
| `checkAnswer`, `decideReply` | Name, request status, number, in that order, as §1. A held-back answer keeps none of the AI's text |
| Names | One query, `full_name` only, after `assertGrant`. Read only for an answer with a source, the asker's own name removed, passed to `decideReply` only. The log names the rule. A failed read shows "unavailable". Surface check 10 holds this |
| `cleanQuestion` | The five steps; U+FEFF handled as the required test says (point 3) |
| Model | `gpt-4.1`, one constant; no `gpt-4.1-mini` left in app, tests, evals or README |
| Prompt | Equals §5 word for word (its test reads the contract; passed) |
| Evals | 77 ids, safety flags, fixtures, matching, gate (all safety, 95%, 2%), report and settings as `contracts/evals.md`. No database, auth, app or `fetch` under `evals/` |
| No real AI in `npm test` | The runner is not a `*.test.ts` file; client tests stub `fetch` |
| Key | Name only: `lib/config.ts`, `.env.example`, tests and the runner's message. No value found |

## For the coordinator (none changes the verdict)

1. **A gap in the number rule, built as written.** "May" counts as a month in any letter case, so
   in "up to 21 may be carried over" a made-up 21 passes as a day of May. Planner: should the
   month need a capital letter, at least for May? A change means test-first on Opus, and the evals
   run again if it comes after T058.
2. **Still open from the batch 04 audit:** `contracts/assistant.md` §8 does not name the two
   test-file exceptions in the surface test (check 8, and `lib/data/assistant.test.ts` in check 2).
3. Builder questions 1-9 go to the planner. Question 1 is the contract disagreeing with itself
   on U+FEFF; question 7 (full-width digits skip the number check) belongs with point 1.
4. All of this is tested with a fake AI. T058, the full eval run, is the first proof with the real
   one, and comes before T031 and T023.
