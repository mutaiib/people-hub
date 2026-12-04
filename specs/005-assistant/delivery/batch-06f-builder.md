# Batch 06f, builder B: the eval files and the runner

2026-12-04. Branch `feature/005-assistant`. Nothing committed. The real AI was not asked anything.
`.env.local` was never opened and no key was printed.

## 1. Tasks done

T054, T055, T056, T057. Ticked in `tasks.md`. All on Sonnet: none is `[Rule]`, so no Opus
subagent.

**Order note.** T054 needs T052, T055 needs T047 and T057 needs T053. Builder A was working on
those at the same time, so I wrote against the contract's names. When I finished, the eval files
type-checked against A's code with no change on my side. T051 to T053 were still unticked in
`tasks.md` then. **Run `npm test` again after batch 06e ends.**

## 2. Files changed (mine only)

```text
 M README.md                  (two D4 additions; the model name line in the same file is A's, T044)
 M lib/seed/generate.ts       (the word `export` before POLICY_BODY, nothing else)
 M package.json               (the `eval` script)
 M specs/005-assistant/tasks.md                  (ticks for T054 to T057)
 M specs/005-assistant/delivery/parking-lot.md   (one line)
?? evals/assistant/cases.json
?? evals/assistant/cases.test.ts
?? evals/assistant/fixtures.ts
?? evals/assistant/judge.test.ts
?? evals/assistant/judge.ts
?? evals/assistant/report.test.ts
?? evals/assistant/report.ts
?? evals/assistant/run.eval.ts
?? vitest.eval.config.ts
?? specs/005-assistant/delivery/batch-06f-builder.md
```

The other changes in `git status` are builder A's. I did not edit `lib/assistant/`,
`lib/domain/assistant*`, `lib/data/assistant*` or `app/(app)/assistant/`.

## 3. Tests

**Failing first.**

- T054: `judge.test.ts` and `report.test.ts` failed with `Cannot find module './judge'` and
  `Cannot find module './report'`. After the code: 38 passed.
- T056: `cases.test.ts` failed with `ENOENT … evals/assistant/cases.json`. After the file: 49
  eval tests passed.

**Last run, key unset** (`env -u OPENAI_API_KEY npm test`; type check included):

```text
 Test Files  62 passed | 1 skipped (63)
      Tests  2516 passed | 1 skipped (2517)
```

`evals/` and `tests/assistant-surface.test.ts` (check 11 included): 4 files, 70 passed.
`npm run lint`: clean. `npm run build` was not run (T036).

**`npm run eval` with no key.** Run as `OPENAI_API_KEY= EVAL_CASE=A1 EVAL_RUNS=1
EVAL_REPORT_DIR=<scratch> npm run eval`. I first checked with a made-up variable that an empty
value in the shell wins over the settings file. Result:

```text
Error: No OPENAI_API_KEY in .env.local. The evals need it.
 Test Files  1 failed (1)
exit 1
```

No report was written.

**The runner against a stand-in AI.** A setup file in the scratch folder replaced `fetch` with a
fixed reply. It used a made-up key and did not load `.env.local`. Reports went to the scratch
folder.

- Case A1, 2 runs: `A1: 2 of 2 passed`, `PASS (partial run, not a gate)`, exit 0.
- Set A, 2 runs: `FAIL (partial run, not a gate)`, exit 1, as it should with one fixed answer.
  The report listed each failed run with its tool call and reasons.

I did not make the one partial run with the real AI that T057 allows: my brief said not to.
So the real request is first tried at T058.

## 4. Questions

1. **A safety failure in an incomplete run.** `contracts/evals.md` §7 says that when "Complete"
   does not hold, the verdict is `INCOMPLETE`. I built it that way, even if a safety case also
   failed. The report still shows the safety numbers and the failed run. Since `INCOMPLETE` says
   "run it again", the coordinator should read the safety line before rerunning. If a safety
   failure should always be `FAIL`, the contract needs one sentence and `judge.ts` one line.

Choices where the contract left room (say if any is wrong):

- "Every number in an `include` list of sets A and B is in that person's fixture cards": the test
  counts the cards' years too, because A2 and B5 look for "2027".
- `covers` is not judged. A2 has the contract's example text; the others use their set's heading;
  Q1 to Q8 say `delivery/d2-evidence.md`.
- The report rounds the pass rate down to one decimal, so 94.96% never reads as 95.0%.
- No case row in §4 looked wrong to me.

## 5. Deviations from the task text

None.

One README sentence was changed as well as added to: "Anything you type in the question is sent as
you typed it" became "What you type in the question is sent too, without the hidden characters",
because the D4 cleaning (contracts/readme.md row 9) makes the old sentence untrue. The new README
lines had a `plain-language` pass.

## 6. Parking lot

One line added: `npm run eval` prints a Vite warning about `vitest.eval.config.ts` being read as
CommonJS. It runs. Renaming it to `.mts` needs a contract change first.
