# Batch 06a builder report: T017a, the new assistant prompt

**From**: builder (Sonnet 5.5) | **Date**: 2026-12-04

No commit. OpenAI was not called and no real question was asked. The key's value was never read
or printed. Test, lint and build runs had `OPENAI_API_KEY=` (empty) in the shell.

## 1. Tasks done

| Task | Ran in | State |
|---|---|---|
| T017a `[Rule]` | a fresh Opus subagent | done, ticked in `tasks.md` |

## 2. Files changed (`git status --short`)

```
 M lib/assistant/prompt.ts
 M specs/005-assistant/tasks.md
?? lib/assistant/prompt.test.ts
```

This report is also new. `tasks.md`: only the T017a tick.

- `lib/assistant/prompt.ts`: the changes are inside `systemPrompt` (one new `nextYear` value and
  the new text). `FINAL_SCHEMA` and `longDate` are unchanged.
- `lib/assistant/run.test.ts` and `tests/assistant-surface.test.ts`: unchanged.

**Word for word**: besides the new test, I compared the template in `prompt.ts` (placeholders put
back) with the text block of `contracts/assistant.md` §5: identical, 4265 characters each.

## 3. Test output

### Failing run: new tests, old prompt (`OPENAI_API_KEY= npm test`)

Pasted from the Opus subagent's report. I did not repeat this run. `tsc` passed and vitest ran.

```
 ❯ lib/assistant/prompt.test.ts (11 tests | 9 failed) 163ms
   ❯ word for word (1)
     × systemPrompt({ today: '2026-12-04' }) equals the text block of contracts/assistant.md §5, line breaks included 114ms
   ❯ the dates (3)
     × '2026-12-04': today with its weekday, this year 2026, next year 2027, and no placeholder left 18ms
     × '2026-12-31': next year is still 2027, and no placeholder left 11ms
     × '2027-01-01': Friday 1 January 2027, this year 2027, next year 2028, and no placeholder left 5ms
   ❯ the kind comes first (1)
     × says to decide the kind before any tool, ahead of the look-up paragraph for kind 7 1ms
   ❯ the list (2)
     × numbers the seven kinds in the contract's order, each once 2ms
     × has every name in REPLY_KINDS as a numbered item of the list 2ms
   ❯ no tool for a fixed kind (1)
     × holds "For kinds 1 to 6, call no tool." 2ms
   ❯ a date with no year (1)
     × '2026-12-04': names both years, and says to write the year in the answer 5ms
...
 Test Files  1 failed | 56 passed | 1 skipped (58)
      Tests  9 failed | 2239 passed | 1 skipped (2249)
```

| Failing test | Why |
|---|---|
| word for word | The old text differs from §5. First difference: no `"Next year" means 2027.` |
| the three date cases | The old text has no "Next year" sentence |
| the kind comes first | `First decide the kind, before you call any tool.` is missing |
| the list, order | `1. "whole_question" should appear exactly once`: the old list uses bullets |
| the list, every name | No numbered item in the old text, so `"answer"` is not found |
| no tool for a fixed kind | `For kinds 1 to 6, call no tool.` is missing |
| a date with no year | `in 2026 if it is today or still to come, otherwise in 2027` is missing |

Two new tests passed against the old text, as expected: "no person" (the old text had no role
value or sample name) and "the reply shape" (`FINAL_SCHEMA` was already right and does not change).

The subagent's first run had 8 failures. Its first "every name in `REPLY_KINDS`" test did not
read the prompt, so it passed and proved nothing. It fixed that test before touching
`prompt.ts`; the output above is the run after the fix.

### After the change (run again by me)

```
npm test       Test Files  57 passed | 1 skipped (58)
               Tests  2248 passed | 1 skipped (2249)
npm run lint   no findings
npm run build  ✓ Compiled successfully; ✓ Generating static pages (17/17)
```

## 4. Questions

None that stopped the task. Two wording concerns from the Opus subagent, for the planner. Nothing
was changed for them.

1. Kind 3, "Never give their own numbers in place of someone else's": "their own" means the asker,
   but could be read as the other person.
2. The date rule is clear for a single day. For a month already under way ("in December" on
   4 December) it does not say which year counts.

`d2-planner.md` also names quick-check question 2 ("Is 26 January a holiday?") as the least
certain. Only the coordinator's quick check can show how the real AI reads the text.

## 5. Deviations from the task text

None. (The `2026-12-31` test checks the whole "Today is …" sentence, which includes the
"Next year" part the contract asks for.)

## 6. Parking-lot ideas added

None.

## Next

Coordinator: the eight questions of `quickstart.md` section 4, "Quick check after a prompt
change". All eight must pass before batch 07.
