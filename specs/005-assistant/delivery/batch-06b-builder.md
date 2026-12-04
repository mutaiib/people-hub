# Batches 06b to 06e builder report: T044 to T053

**From**: builder A (Sonnet 5.5) | **Date**: 2026-12-04

No commit. OpenAI was not called and no real question was asked. `npm run eval` was not run by
builder A. The key's value was never read or printed. Every test, lint and build run had
`OPENAI_API_KEY=` (empty) in the shell. No database script was run.

Final state, run by me after batch 06e:

```
npm test       Test Files  62 passed | 1 skipped (63)
               Tests  2531 passed | 1 skipped (2532)
npm run lint   no findings
npm run build  ✓ Compiled successfully; ✓ Generating static pages (17/17)
```

## 1. Tasks done

| Batch | Tasks | Ran in | State |
|---|---|---|---|
| 06b | T044, T045, T046 `[Rule]` | one fresh Opus subagent | done, ticked |
| 06c | T047, T048 `[Rule]` | one fresh Opus subagent | done, ticked |
| 06d | T049, T050 `[Rule]` | one fresh Opus subagent | done, ticked |
| 06e | T051, T052, T053 `[Rule]` | one fresh Opus subagent | done, ticked |

After each batch I read the diff of the app code (for 06b, 06c, 06d, 06e) and ran the tests
again myself. The failing runs below are pasted from the subagents' reports; I did not repeat
them.

## 2. Files changed (`git status --short`)

Changed by batches 06b to 06e:

```
 M README.md                           (06b: one sentence, the model's name; the other lines are 06f's)
 M app/(app)/assistant/actions.test.ts
 M app/(app)/assistant/actions.ts
 M lib/assistant/client.test.ts
 M lib/assistant/client.ts
 M lib/assistant/prompt.ts             (T017a and T048)
 M lib/assistant/run.test.ts
 M lib/assistant/run.ts
 M lib/assistant/tools.test.ts
 M lib/assistant/tools.ts
 M lib/data/assistant.test.ts
 M lib/data/assistant.ts
 M lib/domain/assistant.test.ts
 M lib/domain/assistant.ts
 M specs/005-assistant/delivery/parking-lot.md   (five lines added at the end)
 M specs/005-assistant/tasks.md                  (ticks T044 to T053; T054 to T057 are not mine)
 M tests/assistant-surface.test.ts
 M tests/target-source.test.ts
?? lib/assistant/prompt.test.ts        (T017a, changed by T048)
?? lib/assistant/tool-core.test.ts
?? lib/assistant/tool-core.ts
?? lib/domain/assistant-dates.test.ts
?? lib/domain/assistant-dates.ts
?? specs/005-assistant/delivery/batch-06b-builder.md
```

Not mine, and not touched: `evals/`, `vitest.eval.config.ts`, `package.json`,
`lib/seed/generate.ts`, `delivery/batch-06f-builder.md`, `delivery/log.md`, `.delivery/briefs/`,
`delivery/batch-06a-builder.md`.

T047's two temporary files (`lib/assistant/zz-bad.ts`, `evals/zz-bad.ts`) were created, seen to
fail checks 9 and 11, and deleted. `evals/zz-bad.ts` was the only thing made in the other
builder's folder.

## 3. Test output

Baseline before 06b: one failure, `prompt.test.ts` "word for word", because the contract already
held the D4 prompt. T048 fixed it. While 06f was being built, `tsc` (so `npm test` and
`npm run build`) failed at times on `evals/` files only; those errors ended with T052.

### T044: failing before the code

```
 ❯ lib/assistant/run.test.ts (38 tests | 1 failed)
     × sends exactly the seven fields, no banned field, and one system and one user message
AssertionError: expected 'gpt-4.1-mini' to be 'gpt-4.1'
```

Why: `MODEL` was the old value. After: `grep -rn "gpt-4.1-mini" app components lib tests
README.md` finds nothing.

### T045: failing before the code

```
 ❯ lib/domain/assistant.test.ts (68 tests | 25 failed)
   ❯ cleanQuestion (D4) (22)   × all 22   TypeError: cleanQuestion is not a function
   ❯ checkQuestion with cleaning (D4)
     × a string of only zero-width and control characters → empty
     × "  \u200Bhi\u200B  " → ok with "hi"
     × 500 letters with 20 zero-width spaces between them → ok, and the question is 500 characters
```

Why: no `cleanQuestion`; `checkQuestion` only trimmed. Four "501 letters → too_long" cases
passed before the code: they guard against cleaning letting 501 letters through.

### T046: failing before the code

```
 FAIL  lib/domain/assistant-dates.test.ts
Error: Cannot find package '@/lib/domain/assistant-dates'
      Tests  no tests
```

Why: the module did not exist. After: 48 passed, the 22 rows of §10 among them.

### T047: failing before the code

```
 ❯ lib/assistant/tool-core.test.ts (0 test)   Cannot find package '@/lib/assistant/tool-core'
 ❯ lib/assistant/tools.test.ts (43 tests | 7 failed)
     × has year, month and day as the only inputs of any tool, and get_holidays requires all three
     × the get_holidays cases (old content, old error message)
 ❯ tests/target-source.test.ts      × lib/assistant/tool-core.ts exists
 ❯ tests/assistant-surface.test.ts (21 tests | 4 failed)   × checks 1, 2, 9 (both)
 Test Files  4 failed (4)    Tests  12 failed | 89 passed (101)
```

Why: no tool core; the old `get_holidays` took only `year`; `run.ts` imported `tools`.

The two proofs with a temporary bad file:

```
check 9:  These files name runToolsOn: lib/assistant/zz-bad.ts          Tests 1 failed | 20 passed (21)
check 11: These eval files reach what they may not: evals/zz-bad.ts imports lib/data/leave
                                                                        Tests 1 failed | 20 passed (21)
```

The grant checks in `makeToolRunner` are unchanged in the diff (the two `assertGrant` calls,
`grantedEmployeeId`, both `throw` blocks), and their tests are unchanged and green.

### T048: failing before the code

```
     × systemPrompt({ today: '2026-12-04' }) equals the text block of contracts/assistant.md §5
     × '2026-12-04': sends every date to get_holidays, which chooses the year ...
      Tests  2 failed | 9 passed (11)
```

Why: the prompt still had D2's date sentence.

### T049: failing before the code

```
 ❯ lib/assistant/client.test.ts (19 tests | 11 failed)
   ❯ retryAfterMs (D4) (9)             TypeError: retryAfterMs is not a function
   ❯ the wait the service asks for (2) AssertionError: expected undefined to be 2000 / null
```

Why: no `retryAfterMs`, and `AssistantHttpError` had no such field.

### T050: failing before the code

```
      Tests  58 failed | 9 passed (67)
 FAIL > errors that are tried again (D4) > AssistantHttpError(503), then a good reply → final, retries 1 ...
 FAIL > broken replies > ... comes back twice: after exactly one more call
 FAIL > the log line > after three (503) is the reason and the retry count, and not the question
```

Why: no `results` or `retries`, nothing was tried again, and the log line had no count. The 9
that passed before the code check things that did not change (the request body, the timeouts,
the question as its own message, a final writing no log line).

### T051: failing before the code

```
 ❯ lib/data/assistant.test.ts   Tests  10 failed | 13 passed (23)
TypeError: listEmployeeNames is not a function   (each)
```

Why: the read did not exist. Grants are real ones from `authorize()`; the only cast grant and
copy are in the two tests that prove they are refused.

### T052: failing before the code

```
 ❯ lib/domain/assistant.test.ts   Tests  44 failed | 68 passed (112)
TypeError: checkAnswer is not a function / decideReply is not a function
```

Why: neither existed. The 68 that passed are the earlier tests, unchanged.

### T053: failing before the code

```
 ❯ app/(app)/assistant/actions.test.ts   Tests  8 failed | 42 passed (50)
     × an answer with read ["balances"] → listEmployeeNames is called once, with the assistant.ask grant
     × an answer that names someone else → fixed other_people; one line with name
     × a number no tool gave → fixed not_in_sources, and one line with number
     × a made-up status → fixed own_requests
     × listEmployeeNames rejects → unavailable, and the answer's text is in no result
```

Why: the action still used `buildReply` and never read the names. Seven new tests passed before
the code: cleaning (T045) and `sleep`/`random` (T050) were already there, and the "names not
read" and "own name passes" cases could not fail before anything read names.

### For the reviewer: where other people's names go (06e)

The names are read only for an answer with a source, after the AI's last message. The asker's
own name is removed, and the rest goes to `decideReply` and nowhere else. The log line names the
rule only. If the read fails, the person sees "unavailable", never the unchecked answer. No
guard call is inside the try. Tests check the call order, the log calls and the result, and
surface check 10 keeps the name of the read out of every other file.

## 4. Questions (parked; none stopped a task)

For the planner:

1. **U+FEFF, §1 `cleanQuestion` (the contract disagrees with itself).** Step 2 turns every `\s`
   character into a space, and in JavaScript that includes U+FEFF. Step 3 and a required test say
   U+FEFF is removed. The code leaves it out of step 2 (see Deviations). §1 should say so, or the
   test should change.
2. **§3, "nothing given" list.** The contract does not name the fields of each holiday. The code
   gives `date`, `name`, `weekday`, as in the month and year lists. Please confirm.
3. **§3, `list_has_year`** is read as "that year's list has at least one row".
4. **§8, checks 9 to 11** read code files only, not Markdown or JSON. Check 11 also reads test
   files under `evals/`.
5. **§5's summary** says three lines about dates changed. The text block differs from D2 in more
   places. The code equals the block.
6. **§6, `Retry-After`.** Only seconds and the standard HTTP date form are read; anything else is
   treated as no header.
7. **§1, the number and request rules** run on the answer as written; only the name rule uses
   NFKC. So full-width digits are not checked. Should they be?
8. **§1, readings chosen.** A list marker counts only at the very start of a line (an indented one
   holds the answer back). "A whole number" means no decimal part. "No tool result holds the
   name" is a plain substring test.
9. **§9, a test choice.** `actions.test.ts` wraps the real `decideReply` in a spy, to show which
   names it receives. §9 does not list that module mock. Its default test results now hold the
   number 7, so the older answer tests still mean what they meant.

## 5. Deviations from the task text

Two:

1. **T045.** Step 2 of `cleanQuestion` leaves U+FEFF out of `\s`, so that step 3 removes it, as
   the required test says. Without this, a U+FEFF inside a word becomes a space (question 1).
2. **T050.** Three lines of `app/(app)/assistant/actions.test.ts`, a file T050 does not name,
   changed: the two mocked run results got `results` and `retries`, and the list of
   `runAssistant`'s inputs got `sleep` and `random`. Without them `npm test` fails. No case added.

A note, not counted: for T047 the whole `get_holidays` block of `tools.test.ts` was updated. The
two old rows that refused `{}` and `null` were dropped, because both now mean "nothing given";
`tool-core.test.ts` covers that.

## 6. Parking-lot ideas added

Five lines in `delivery/parking-lot.md`: a guard against invisible characters in source files;
the two obsolete date forms in `retryAfterMs`; the time-limit check after a wait; NFKC for the
number and request rules; indented list numbers.

## Next

Coordinator: review of 06b to 06e (and 06f), then T058, the full eval run. Batch 07 starts on
`PASS`.
