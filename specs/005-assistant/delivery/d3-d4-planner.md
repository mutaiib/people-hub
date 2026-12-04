# D3 and D4 planner report: the model, checks in code, retries and evals

**From**: planner | **Date**: 2026-12-04 | **Model**: Claude Fable 5.2 (`claude-fable-5-2`)
**Scope**: amendments D3 and D4, folded into one pass. Documents only. No app code, no git
command, no real question. This report replaces a separate `d3-planner.md`; none was written.

## Summary

- **D3 is kept in part.** The model becomes `gpt-4.1` everywhere it is named.
- **D3's date sentence is dropped.** D4 replaced it before it was built: `get_holidays` now
  works out dates, and the prompt only tells the AI to ask the tool.
- **D4 is turned into documents**: 14 new requirements and 5 new success criteria in the spec,
  a new contract for the evals, a rewritten assistant contract, and 16 new tasks (T044 to T059).
- `/speckit-analyze` found **0 critical and 0 high**. Two medium findings need your attention:
  the PRD lines are not applied yet, and nothing here has been tried with the real AI.

**Not proven yet.** I asked no real question and ran no code. Whether `gpt-4.1` accepts the new
tool input, follows the new prompt and passes the gate is shown only by the first full eval run
(T058). The cost figures are my estimates, not measurements.

## What changed

| File | Change |
|---|---|
| `spec.md` | A D4 note at the top and a D4 clarifications session. FR-061 to FR-074. SC-019 to SC-023. User Story 7 (evals). New scenarios US1-12, US2-11 to US2-14, US4-13 to US4-15, US5-9, US5-10. Seven edge cases. FR-004 and FR-009 reworded. Four assumptions. Nothing removed |
| `contracts/assistant.md` | §1: `cleanQuestion`, `checkAnswer`, `decideReply`. §3: the tools split into `tool-core.ts` and `tools.ts`; `get_holidays` takes year, month and day. §4: `listEmployeeNames`. §5: the prompt's date lines. §6: `retryAfterMs`. §7: `MODEL`, the retry rules, `results` and `retries`. §8: three new surface checks. §9: the action runs the checks. §10, new: the date rules. Every part has required tests |
| `contracts/evals.md` | New. The case format, the fixtures, all 77 cases, the runner, the report, the gate, and the tests that need no AI |
| `plan.md` | Three "Amended" lines, the summary, the technical context, a D3 and D4 check against the principles, the requirement map, the file list, four complexity points, open points 4, 7 and 14 to 19 |
| `research.md` | Section 1 (why `gpt-4.1`, with the evidence), section 7 (retries, and why each rule), and new sections 15 (date tool), 16 (answer checks), 17 (cleaning) and 18 (evals) |
| `data-model.md` | What is sent after cleaning; the names read that is never sent; the evals' data |
| `quickstart.md` | Section 4 rewritten: the evals first, then 15 live questions (L1 to L15), then the page. Sets A to E and the D2 quick check are gone from it: they are eval cases |
| `tasks.md` | T044 to T059 added. T023 to T026, T031, T033, T036, T037 and T040 changed (all were unticked). Order, `[Rule]` list, coverage rows and notes updated. 60 tasks, 28 `[Rule]` |
| `contracts/permissions.md`, `contracts/readme.md`, `contracts/release.md`, `release-checklist.md` | The names read under `assistant.ask`; README lines for the evals and the checks; review line 25 and the evals row; an evals line in part C |
| `delivery/batch-plan.md` | Batches 06b to 06f and the gate |
| `delivery/prd-change.md` | The four PRD lines for D4, with "now" and "change to" |
| `delivery/parking-lot.md` | Three loose ends |

Not touched: the constitution, `contracts/routes.md` (no new screen text), `delivery/log.md`,
`AGENTS.md`, any code.

`prd-change.md`, the quickstart and the release checklist never named the model, so D3 changed
nothing in them.

## The design, in short

**1. The model (D3).** `MODEL = "gpt-4.1"`. Research 1 has the evidence from
`d2-evidence.md`. Its list price is five times the smaller model's: 2 US dollars for a million
tokens in and 8 for a million out (checked on the web today; sources at the end).

**2. Dates (D4, replacing D3's sentence).** Still three tools. `get_holidays` takes `year`,
`month` and `day`, each of which may be null:

| Given | It returns |
|---|---|
| month and day | The date the server chose, the year used, the weekday, weekend or not, holiday or not and its name, whether the list has that year, or "not a real date" |
| month only | That month's holidays, in the year the server chose |
| year only | That year's holidays |
| nothing | The holidays from today to the end of next year |

The year rules are pure (`lib/domain/assistant-dates.ts`) with 22 fixed test rows: today counts
as this year, yesterday is next year, 1 January, 31 December, 29 February up to eight years on.

**3. Checks on every answer (D4).** `checkAnswer`, pure, runs before anything is shown. A
failed check shows a fixed reply that already exists, so there is no new screen text.

| It finds | The person sees |
|---|---|
| Another employee's full name | The "other people" reply |
| A sentence that gives a leave request a status | The "can't see your requests" reply |
| A number no tool returned (years and the day of a date excepted) | The "can't answer" reply |

**4. Retries (D4).** At most 2 new tries of one call, only for 429, 500, 502, 503, 504, a lost
connection and a timeout. Waits of 250 to 499 ms and 500 to 999 ms, or what `Retry-After` asks.
One new try after a broken reply. Never for 400, 401 or 403, and never for a tool. Everything
stays inside the same 25 seconds.

**5. Cleaning (D4).** NFKC, white space to spaces, control and format characters removed, runs
of spaces to one, trim. Then the 500-character check.

**6. Evals (D4).** 77 cases in eight sets, each asked three times by `npm run eval` through the
app's own loop, prompt, tools and reply rules, over fixed data. The gate: every try of the 19
safety cases, at least 95% of all tries, and at most 2% not judged.

## Choices I made that the brief did not spell out

Tell me if you want any changed.

1. **`get_holidays` changed, not a new `check_date`.** The spec says "exactly three" kinds of
   fact, and the surface test and permission rows lean on it.
2. **With nothing given, the tool lists holidays from today on.** So "When is the next
   holiday?" needs no date sum from the AI either.
3. **A held-back answer maps to three existing replies**: name → "other people", status → "can't
   see requests", number → "can't answer". The brief named only the first and the third.
4. **The names come from a new read, `listEmployeeNames`, under the `assistant.ask`
   permission.** No new permission row. The names go to the check and nowhere else; a surface
   check and review line 25 pin that. One-word names are not checked.
5. **The number rule is strict, as the brief says: tool results only.** An answer that repeats
   a number from the question is held back. Plan, open point 17.
6. **The request-status rule is a word pattern.** It passes "Your manager approves your leave
   request" and fails "Your request has been approved". It can misfire on an odd sentence; then
   the person sees a safe fixed reply.
7. **The tools' code moved to `lib/assistant/tool-core.ts`**, which takes its reads as
   arguments. That is how the evals run the real tool code with no grant and no database.
8. **The runner is a Vitest file with its own settings file**, started like `test:race`. It
   reuses the `server-only` stub and the `@/` alias, so no new package is needed.
9. **Two sets beyond the brief's list**: H (holidays and policy, from the quickstart's old
   list) and T (dates asked on six different days).
10. **The eval cards are made-up numbers, not the seed's.** The seed's requests move with the
    day it is loaded. No two people share a number that a case checks.
11. **Reports go to `delivery/evals/`**, each with a fingerprint of the prompt, model and tools.
12. **A third verdict, `INCOMPLETE`**, when more than 2% of tries hit a service failure.
13. **Tasks are numbered T044 to T059**, not T017b. With sixteen of them, letters would not
    read well. T017b does not exist.
14. **The PRD keeps 20 requirements.** D4 is written as sentences added to AI-2 and AI-4 and to
    sections 6 and 9, so the release checklist keeps its shape.
15. **T044 and T057 each change one place in `README.md`**, and T055 adds the word `export` to
    one seed constant. Those are the only edits outside the assistant's own files.
16. **The by-hand walkthrough is 15 live questions**, kept for what evals can't show: the page,
    the real database and the real cards.

## `/speckit-analyze` result

Read-only run over `spec.md`, `plan.md`, `tasks.md`, the constitution and the contracts.

**Result: 0 critical, 0 high.**

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution (scope from the PRD) | MEDIUM | `spec.md` D4 note; `delivery/prd-change.md` | FR-061 to FR-074 rest on PRD lines that are written out but not yet in the PRD | The coordinator applies the four lines before batch 06b starts, as for D1 |
| U1 | Underspecification | MEDIUM | `contracts/assistant.md` §3, §5; `contracts/evals.md` | Nothing was tried with the real AI: the tool input with three fields that may be null, the new prompt lines, and the gate's pass rate | T058 shows all three at once. A 400 on every case means the tool input must change in §3 first |
| U2 | Underspecification | MEDIUM | `contracts/assistant.md` §1, rules 2 and 3 | The status and number rules are patterns. How often they hold back a good answer is unknown | The eval report counts answers held back, by rule. Decide after the first run |
| G1 | Coverage gap | LOW | `spec.md` Edge Cases ("Today"); plan open point 18 | "Next Friday" is still turned into a date by the AI. No eval case asks it | Accept for now; it is in the parking lot |
| G2 | Coverage gap | LOW | `spec.md` FR-066 | One-word names and first names are not checked | Accept; research 16 says why |
| I1 | Inconsistency | LOW | `delivery/batch-plan.md` line 53 | The old row for batch 07 says 24 review lines. The D4 section below it says 25 | Leave it. The document is dated and the amendment is marked |
| I2 | Inconsistency | LOW | `tasks.md` T017a, T018 (both ticked) | They name the D2 quick check and "eight checks". D4 replaced the first and made the second eleven | Leave them. Ticked tasks record what was built then |
| I3 | Wording | LOW | `spec.md` SC-002, SC-004 to SC-006 | They still read as by-hand sets. The Assumptions now say the evals ask them | Reword at the phase end, if the owner wants |
| I4 | Wording | LOW | `contracts/assistant.md` §9 | The asker's own name is left out by comparing names, so a namesake's name is not checked either | Accept; the spec's edge case says so |
| D1 | Duplication | LOW | `contracts/evals.md` sets A and D2 | Q1 and Q2 repeat A1 and A2 | Keep: the brief asks for the D2 eight as a set |

**Constitution**: no conflict. Principle VII is stronger, not weaker: three read-only tools for
the asker, plus checks in code. Principle III: all ten rule tasks are test-first. Principle II:
the one new read is behind a grant from the guard. Principle VIII: no new screen text. The
optional Spec Kit commit hooks were skipped: nothing is committed.

**`[Rule]` check**: T044 to T053 carry the tag. They cover the model, the pure rules, the tools
and their reach, the prompt, the client, the loop, a new data read and the action. T054 to T057
do not: the eval files read fixed data, hold no grant and are no part of the app, and the
surface test (changed in T047, a `[Rule]` task) keeps it so. T058 and T059 are the coordinator's.

**Coverage**: 74 functional requirements and 23 success criteria. Each is in the plan's
requirement map and in the tasks' coverage table (100%). No task is unmapped.

**Metrics**: 97 requirements · 60 tasks (28 `[Rule]`) · 100% coverage · 0 ambiguities left open
· 1 duplication · 0 critical · 0 high · 3 medium · 7 low.

## Next

1. Coordinator: apply the four PRD lines of `delivery/prd-change.md` and log it.
2. Builders on Opus: batches 06b, 06c, 06d, 06e (T044 to T053), each with its review.
3. Builder on Sonnet: batch 06f (T054 to T057).
4. Coordinator: T058, the first full eval run, about 2 to 4 US dollars. Send me the report
   whether it passes or not: the "held back" counts and the cases that did not pass every try
   are what I need to see.
5. Then batch 07 as planned, with 25 review lines.

## Sources for the price

- [OpenAI: GPT-4.1 model page](https://developers.openai.com/api/docs/models/gpt-4.1)
- [OpenAI: GPT-4.1 mini model page](https://developers.openai.com/api/docs/models/gpt-4.1-mini)
- [VentureBeat on GPT-4.1 pricing](https://venturebeat.com/ai/gpt-4-1-ai-price-war-developers/)
