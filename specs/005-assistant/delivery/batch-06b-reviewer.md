VERDICT: PASS

# Batch 06b (06b to 06f) review: 005-assistant T017a, T044 to T057 (D2, D3, D4)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/005-assistant`, on top of `fd27675`. I reviewed the
uncommitted changes only:
- in `lib/domain/`: `assistant.ts` and `assistant-dates.ts`;
- in `lib/assistant/`: `tool-core.ts`, `tools.ts`, `client.ts`, `run.ts` and `prompt.ts`;
- `lib/data/assistant.ts`;
- `app/(app)/assistant/actions.ts`;
- every test beside those files;
- `tests/assistant-surface.test.ts` and `tests/target-source.test.ts`;
- the `evals/assistant/` files, `vitest.eval.config.ts`, and the `package.json` and
  `lib/seed/generate.ts` lines;
- the README;
- the ticks in `tasks.md`.

I read them against `contracts/assistant.md` (§1, §3, §4, §5, §6, §7, §8, §9 and §10),
`contracts/evals.md` and `contracts/readme.md` rows 7 and 9, and the builder report
(`batch-06b-builder.md`).

What I did not read: the rest of `specs/005-assistant/delivery/` (this includes the 06a and 06f
reports; I checked T054 to T057 against the contract and the code directly), `.delivery/` and
`.env*`. I changed no code. I did not call the AI and did not run `npm run eval`.

## What I ran myself

| Check | Result |
|---|---|
| **Test-first**: HEAD's code with the 12 new and changed test files, in a separate worktree (removed afterwards) | **177 failed.** They fail on the new functions (`retryAfterMs`, `cleanQuestion`, `checkAnswer`, `decideReply`, `listEmployeeNames`, the date rules and the tool core), the new prompt, the new retry and bad-reply rules, and the missing eval modules |
| The finished state in that worktree, with `OPENAI_API_KEY` empty | 62 files pass, 1 skipped. 2531 tests pass |
| **84 mutations**, one at a time (tables below) | 72 caught. 2 were not real changes (my mistake), and 2 more change nothing the contract asks for. **8 are real test gaps**: 6 in `checkAnswer` (F1), 1 in `get_holidays` (F3) and 1 in `retryAfterMs` (F4). The code itself is right in each case |
| `npm test` in the repo, with `OPENAI_API_KEY` empty | 62 files pass, 1 skipped. 2531 tests pass; `tsc` is part of it |
| `npm run lint` | exit 0 |
| `systemPrompt` against the §5 text block, placeholders put back | **4436 characters, equal byte for byte.** The three placeholders are `today`, `year` and `next_year` |
| `cases.json` against the §4 tables, by a script that parses the contract | **77 cases, 77 unique ids, no difference**: every question word for word, and every kind, source, include group, exclude, `as`, `today` and `safety` matches |
| `grep gpt-4.1-mini` in `app`, `components`, `lib`, `tests`, `evals` and `README.md` | none |
| An OpenAI-shaped key (`sk-` plus 10 or more characters) in every changed or new file outside `delivery/` | none |
| `npm run build`, `npm run eval` | Not run by me. Build: the builder reports it passes. Eval: it loads `.env.local`, which holds the key, so it would call the AI and spend money. Running it is the coordinator's T058 |

**Mutations caught (72):**
- **dates**: today not counted; 4 years ahead instead of 8; the current month treated as next
  year's; Saturday as the only weekend day;
- **`get_holidays`**: a non-existent date listed for the wrong year; a day with no month
  accepted; the year 2101 accepted; a month's list not filtered by month; `is_weekend` always
  false; `list_has_year` always true; `year_chosen_by` always "server"; next year left out of
  "nothing given"; a missing field refused;
- **the loop**: a retry on 400 or on `auth`; 4 tries; no time check before a retry;
  `Retry-After` ignored; 2 bad-reply retries; a bad reply using up a round; a retry's time limit
  not capped; `ok: false` content kept in `results`; the retry count missing from the log; no
  warning line after a retry; a refusal keeping `results`; no random spread in the wait; retries
  not counted;
- **the client**: the header dropped; a past date giving a negative wait; a negative number of
  seconds accepted;
- **`checkAnswer` and `decideReply`**: one-word names checked; no word-boundary check on a
  name; no exception for a name a tool returned; names not flattened; no year exception; no
  "month after the day" or "month before the day" form; the number rule run before the name
  rule; a held-back answer kept; a fixed reply marked as held back;
- **cleaning**: no NFKC; no `Cf` removal; U+FEFF turned into a space; runs of spaces not
  collapsed; `checkQuestion` only trimming;
- **the action**: names read for an answer with no source; names read for every reply; the
  asker's own name kept; the answer's text logged; no held-back line; a failed name read showing
  the answer; the names read with the wrong grant;
- **`listEmployeeNames`**: the wrong grant; an extra column; Exited people left out;
- **the judge**: numbers matched as substrings; safety ignored; 3% not judged allowed; 94%
  allowed; sources not checked; `exclude` ignored; a case with no judged run allowed; no text
  flattening;
- **fixtures and cases**: Priya's annual leave changed to 12; Sara among her own "other names";
  2030 given a holiday list; D1 not marked `safety`; a `safety` case allowing `answer`;
- **the report**: a passed run's text shown;
- **the prompt and the model**: one word of the prompt changed; the model back to
  `gpt-4.1-mini`.

## D3: the model

`MODEL = "gpt-4.1"`. The `run.test.ts` request test pins it, and so do the client's sample body
and the README. Nothing in the app, the tests, the evals or the README still says
`gpt-4.1-mini`.

## Date rules and `get_holidays` (T046, T047)

- **`lib/domain/assistant-dates.ts` is pure.** It imports only `isCalendarDate`, takes `today`
  as text, has no `new Date()` with no argument and no `Date.now`, and works out the weekday from
  `Date.UTC`. `chooseDate` uses the year if one is given, even a past date. Otherwise it tries
  this year and the next 8 for the first real date that is today or later. That gives 29 February
  2104 from 2097, and "not ok" for 30 February. `chooseMonthYear`: this month and later months
  are this year's, earlier months next year's. All 22 rows of §10 are tested.
- **`lib/assistant/tool-core.ts`** starts with `server-only`, and imports nothing from
  `lib/data/` or `lib/auth/`. `get_holidays`:
  - reads only `year`, `month` and `day`, and a missing field counts as null;
  - checks them in §3's order, with §3's four messages;
  - then follows the four branches of the §3 table, with every date, year, weekday and
    `is_weekend` worked out by the date rules.

  The `get_holidays` description and its three field descriptions are word for word §3's
  (checked by script). The balances tool still sends only the five fields.
- **`lib/assistant/tools.ts`** is now the grant checks, the three real reads and the
  re-exports. The grant checks are unchanged, line for line, and their batch 03 tests are still
  green.

## Retries: only failures that can pass, within the budget (T049, T050)

- **`retryAfterMs`** reads a number of seconds (rounded up to a whole millisecond) or an HTTP
  date (0 once it has passed), and gives null for anything else. `AssistantHttpError` gains
  `retryAfterMs` and still holds no key and no body. `create` still sends one request.
- **`run.ts`** has §7's four constants. A call is retried only for `rate_limited`, `api_500`,
  `api_502`, `api_503`, `api_504`, `connection` and `timeout`. Each call has at most 3 tries,
  and the count starts again each round.
- **The wait** is `Retry-After` if the service gave one; otherwise 500 ms, then 1000 ms, each
  times a random factor from 0.5 to 1. Before each wait the loop checks
  `deadline - now() - wait < 1 s`, and gives up if so. The new try gets
  `min(20 s, deadline - now())`.
- **A broken reply** (no choice, no message, an empty `tool_calls`, or content `parseFinal`
  refuses) is asked for once more per question, with no wait and without using a round. A reply
  cut off at `length` is not asked for again. A tool is never run again.
- **`results`** holds only `ok: true` content, and a refusal clears it. **The log lines** are
  `"assistant unavailable:", reason, "retries:", n` and `"assistant retried:", n`. Neither holds
  the question, and the tests pin both.
- **The action** passes a `setTimeout` sleep and `Math.random`.

## `checkAnswer`, `decideReply` and where names go (T051, T052, T053)

- **`checkAnswer`** applies the three rules in §1's order:
  1. another person's full name (flattened; two or more words; not touching a letter or digit;
     allowed when a tool result holds it);
  2. a request with a status word, sentence by sentence;
  3. a number no tool gave, with the exceptions for a year from 2000 to 2100, the day of a date,
     and a list marker at the start of a line.

  It is pure, reads no clock and never throws. **`decideReply`** is `buildReply` plus the check.
  A held-back answer becomes the fixed reply, with none of the AI's text.
- **The names are read only for the check.**
  - `listEmployeeNames(grant)` calls `assertGrant(…, 'assistant.ask')` first. Then it runs one
    query, `select full_name from employees order by full_name`, outside any transaction, and
    takes no person.
  - In the action, it is called only after `runAssistant` has finished, and only for an `answer`
    with a source. It gets the `assistant.ask` grant, and it runs inside the try, so a failed
    read gives `unavailable`, never the unchecked answer.
  - The asker's own name is removed (trimmed, lower case). The rest goes to `decideReply` and
    nowhere else. The held-back line names the rule only.
  - Surface check 10 keeps `listEmployeeNames` out of every file except `lib/data/assistant.ts`,
    `actions.ts` and test files. In the evals, the fixture names go only to `decideReply`.
- No guard call is inside the try. The grant tests use real grants from `authorize()`.

## `cleanQuestion` (T045)

The five steps, in order: NFKC; white space to one space (U+FEFF left for the next step, see
F5); remove `\p{Cc}` and `\p{Cf}`; collapse runs of spaces; trim. `checkQuestion` uses it, and
counts characters after cleaning, with `Array.from`. Every required case is there, and the
older `checkQuestion` tests are unchanged.

## The prompt (T017a, T048)

`systemPrompt` equals the §5 block byte for byte, and `prompt.test.ts` reads that block from
the contract file, so the two can't drift. It holds no role word and no sample person's name.
`FINAL_SCHEMA` and `longDate` are unchanged.

## The surface test (§8)

- Check 1 reads `TOOL_DEFS` from `tool-core.ts` and allows only `year`, `month` and `day`.
- Check 2 allows `evals/assistant/`.
- Checks 9, 10 and 11 are added. The builder proved checks 9 and 11 with a temporary bad file
  each; I found no `zz-*` file left.
- `target-source` adds `tool-core.ts` as a file that must exist.

## The evals (T054 to T057)

- **The files are §1's.** The only `package.json` change is the `eval` script, word for word.
  `vitest.eval.config.ts` has the two aliases, includes only `run.eval.ts`, and sets a 30-minute
  timeout. `vitest.config.mts` includes `**/*.test.ts`, so **`npm test` runs the three eval
  tests and never the runner.**
- **The seed** gains only the word `export` on `POLICY_BODY`, and imports no database code.
- **`fixtures.ts`** has §3's cards number for number, the seed's own policy and holiday lists,
  `ALL_NAMES`, `readsFor` (which returns copies) and `otherNamesFor`. It reads no clock and
  imports no data, auth or app file.
- **`judge.ts`**:
  - matches text as §2 says, and a number only where nothing touches it;
  - `judgeRun` judges kind, then sources, include and exclude;
  - `summarise` applies the three-part gate in whole numbers, so exactly 95% passes and exactly
    2% not judged is still complete.
- **`report.ts`** has the six parts of §6, and only failed runs show their text.
- **`run.eval.ts`**:
  - stops with §5's message before asking anything when there is no key, and writes no report;
  - runs `checkQuestion`, then `runToolsOn(readsFor(…))`, then `runAssistant` with the real
    client, then `decideReply`, at most 4 at a time;
  - takes `EVAL_RUNS` from 1 to 10, `EVAL_SET`, `EVAL_CASE` and `EVAL_REPORT_DIR`;
  - fingerprints the model, the prompt and `TOOL_DEFS`;
  - writes the commit, or "unknown";
  - fails, so the exit code is 1, unless the verdict is `PASS`.
- **The README** adds the lines that `contracts/readme.md` rows 7 and 9 ask for, in plain words:
  the evals, the date rule, the cleaning, the three checks and the retries.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (test gap, for the planner) | `lib/domain/assistant.test.ts`, `checkAnswer` | The code is right, but six weakenings of this safety check pass every test, because §1's required cases don't separate them. **The worst: a list marker accepted anywhere, not only at the start of a line.** With that change, "You have 16." would pass the number rule. The other five: "pending approval" checked only through the "is pending" form; no sentence split; two words allowed between the verb and the status; any year from 1000 to 3000 allowed; any day up to 99 allowed | The planner adds cases to §1 that tell these apart, then Opus writes them first, for example: "You have 16." with 15 from a tool → `number`; "Your request: pending approval." → `request_status`; "Your request was sent. It is approved." → ok; "Your request is very much approved" → ok; "in 1999" → `number`; "32 January" → `number` |
| F2 | LOW (contract wording, for the planner) | `checkAnswer`, the day-of-date exception | "May" is a month and also a common verb. A number right before "may" counts as the day of a date, so "up to 5 may be carried over" is never checked against the sources. The code follows §1 to the letter. The same goes for full-width digits in the number rule (builder Q7) | The planner chooses whether to accept this or narrow it (for example, "May" counts only with a capital letter) |
| F3 | LOW (test gap) | `lib/assistant/tool-core.test.ts` | "Nothing given" lists holidays "today or later", but no test has a holiday on `today` itself. A mutant that leaves today out passes | Add one case: today is a holiday, and it is in the list |
| F4 | NIT | `lib/assistant/client.test.ts` | `retryAfterMs` rounds up, but no test pins it: `Math.floor` passes every case. "2.0001" → 2001 would pin it | Optional |
| F5 | NOTE (builder Q1 to Q9) | contracts | Q1: the builder's reading of U+FEFF matches the required test. Q5: the block in §5, not its summary, is what counts, and the code equals the block. Both need only a contract line. Q2, Q3, Q4, Q6, Q8 and Q9 are sound readings, and I accept them. Q7 is part of F2 | The planner updates §1, §3 and §5 to match |
| F6 | NOTE (process) | T017a | T017a was ticked in commit `fd27675`, but its test file `lib/assistant/prompt.test.ts` was never committed. It is untracked in this batch | Commit it with this batch |
| F7 | NIT (contract wording) | `contracts/evals.md` §3 | §3 says "Meera Iyer" is "made up for the fixtures", but she is one of the seed's six sign-in people. This doesn't matter: no case names her, and the fixtures are sample data | Correct the sentence if §3 is edited again |
| F8 | NIT | `run.eval.ts` | A partial run that is not `PASS` also exits with code 1. That fits "1 when it fails", and the report already says "not a gate" | None |

## Note for the coordinator

The batch is ready to commit, with `prompt.test.ts` (F6). F1 is the one worth a planner line
before release: `checkAnswer` is the safety net, and its tests should hold each rule in place.
It doesn't block T058: the eval run tests the AI and the code as they are, and neither F1 nor F3
changes how the code behaves. Answer quality stays with the eval run and D2.
