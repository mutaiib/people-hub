# Batches 01 and 02: builder report

**Who**: builder (Sonnet 5.5; `[Rule]` tasks on Opus subagents) | **Date**: 2026-12-04 | **Branch**: `feature/005-assistant` | Nothing committed.

## 1. Tasks

| Task | State | Ran on |
|---|---|---|
| T001 | **Open, not ticked.** Every check passed; `npm run db:seed` not run (question Q1) | builder |
| T002, T003 | done | builder |
| T006, T007 `[Rule]` | done | fresh Opus subagent 1 |
| T008, T009 `[Rule]` | done | fresh Opus subagent 2 (beside subagent 1) |
| T011, T012 `[Rule]` | done | fresh Opus subagent 3 |
| T010, T005 | done, tests first | builder |

Checklist `requirements.md`: 16 of 16. After each subagent I re-ran `npm test` and read the results.

### T001 checks
- 001 to 004 ticked over the ranges T001 names. Still open, all outside them or excepted: 001 T008 and T054, 002 T072, 004 T044 and T045.
- Every named file exists, `.env.local` included.
- Before T006: `ACTIONS` had 24 names with `home.view_company` right before `activity_log.view`. `lib/data/db.ts` has `query_timeout: 10`, `max_pipeline: 1`. `ADDRESSES` in `scripts/measure.ts` is built from `SECTIONS`. The card shape and `holiday_date::text` are as described. `CLAUDE.md` points at the 005 plan.
- Before any change: `npm test` 47 files passed, 1 skipped; 1931 tests passed, 1 skipped. `npm run lint` and `npm run build` passed. `npm run db:check`: PASS on all 17 lines, function lockdown included (it runs in a transaction it rolls back).
- The name `OPENAI_API_KEY` is set to something in `.env.local` (checked with a silent `grep -q`; no value read or printed).

### T002 results
- `package.json` lists none of `openai`, `@anthropic-ai/sdk`, `ai`, `@ai-sdk/*`, `@langchain/*`, `zod`.
- `node --version`: v22.23.1.
- `typeof fetch, typeof AbortSignal.timeout`: `function function`.

No call was made to OpenAI.

## 2. Files changed (`git status --short`)

```text
 M .env.example
 M lib/config.ts
 M lib/domain/permissions.test.ts
 M lib/domain/permissions.ts
 M lib/types.ts
 M render.yaml
 M specs/005-assistant/delivery/log.md
 M specs/005-assistant/delivery/parking-lot.md
 M specs/005-assistant/tasks.md
 M tests/target-source.test.ts
?? components/assistant/
?? lib/assistant/
?? lib/data/assistant.test.ts
?? lib/data/assistant.ts
?? lib/domain/assistant.test.ts
?? lib/domain/assistant.ts
```

`delivery/log.md` was already modified when I started (the coordinator's line). `components/assistant/` holds `text.ts` and `text.test.ts`. `lib/assistant/` holds `limit.ts` and `limit.test.ts`.

## 3. Test output

### Final run (`OPENAI_API_KEY` set empty, so `.env.local` can't fill it in)

```text
> people-hub@0.1.0 test
> tsc --noEmit && vitest run
 Test Files  51 passed | 1 skipped (52)
      Tests  2091 passed | 1 skipped (2092)
> people-hub@0.1.0 lint
> eslint
> people-hub@0.1.0 build
> next build
✓ Compiled successfully in 1118ms
  Generating static pages using 15 workers (0/17) ...
  Generating static pages using 15 workers (4/17) 
  Generating static pages using 15 workers (8/17) 
  Generating static pages using 15 workers (12/17) 
✓ Generating static pages using 15 workers (17/17) in 265ms
```

`npm test`, `npm run lint` and `npm run build` all pass. 1931 tests before, 2091 now.

### Failing first: T006
27 "yes" rows for the three new actions fail with "expected false to be true": `can()` had no rule yet. 001's completeness test passes.

```text
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.ask, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.ask, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.ask, active employee, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.ask, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.ask, active employee, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.read_policy, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.ask, active employee, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.read_policy, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.read_policy, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.read_policy, active hr_admin, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.read_policy, active manager, none → yes
 FAIL  lib/domain/permissions.test.ts > can: the Actions table > assistant.read_policy, active employee, none → yes
...
 Test Files  1 failed | 46 passed | 1 skipped (48)
      Tests  27 failed | 1976 passed | 1 skipped (2004)
```

### Failing first: T008
38 tests fail with `Error: not built` from the stubs. The constants test passes because the constants are real.

```text
 FAIL  lib/domain/assistant.test.ts > checkQuestion > undefined → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > a number → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > an empty string → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > a number → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > an empty string → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > only spaces → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > an empty string → empty
 FAIL  lib/domain/assistant.test.ts > checkQuestion > only spaces → empty
Error: not built
 FAIL  lib/domain/assistant.test.ts > checkQuestion > only spaces → empty
Error: not built
 ❯ checkQuestion lib/domain/assistant.ts:39:9
...
 Test Files  1 failed | 47 passed | 1 skipped (49)
      Tests  38 failed | 2004 passed | 1 skipped (2043)
```

### Failing first: T011, scanner self-tests for `userId` and `email`
4 fail because `ID_PARAMETERS` did not hold the two names yet.

```text
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches a plain parameter named userId (005)
AssertionError: expected [] to deeply equal [ 'a(userId)' ]
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches ({ userId }), ({ id: userId }) and ({ userId: id }), destructured (005)
AssertionError: expected [] to deeply equal [ 'a({ userId })' ]
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches a plain parameter named email (005)
AssertionError: expected [] to deeply equal [ 'a(email)' ]
 FAIL  tests/target-source.test.ts > the id-parameter scanner > catches ({ email }), ({ address: email }) and ({ email: e }), destructured (005)
AssertionError: expected [] to deeply equal [ 'a({ email })' ]
...
 Test Files  1 failed (1)
      Tests  4 failed | 25 passed (29)
```

### T011, proof of the new `lib/assistant/` block
With the temporary `lib/assistant/zz-bad.ts`. The second failure, "lib/data/assistant.ts is missing", is there because the stub did not exist yet. The temporary file and its folder were deleted.

```text
AssertionError: These functions take a person: lib/assistant/zz-bad.ts: bad(employeeId): expected [ Array(1) ] to deeply equal []
AssertionError: lib/data/assistant.ts is missing: expected false to be true
 Test Files  1 failed (1)
      Tests  2 failed | 29 passed (31)
```

### Failing first: T011, the reads
13 fail against the "not built" stubs. The refusal tests expect the guard's own error, so the stub can't pass them.

```text
 FAIL  lib/data/assistant.test.ts > listPolicyDocuments > throws before any query on a grant for assistant.read_holidays
AssertionError: expected [Function] to throw error matching /grant/ but got 'not built'
 FAIL  lib/data/assistant.test.ts > listPolicyDocuments > throws before any query on a grant for leave.view
AssertionError: expected [Function] to throw error matching /grant/ but got 'not built'
 FAIL  lib/data/assistant.test.ts > listPolicyDocuments > throws before any query on a grant for section.view
AssertionError: expected [Function] to throw error matching /grant/ but got 'not built'
 FAIL  lib/data/assistant.test.ts > listPolicyDocuments > runs one query on policy_documents, ordered by title
Error: not built
 ❯ Module.listPolicyDocuments lib/data/assistant.ts:10:9
...
 Test Files  1 failed | 48 passed | 1 skipped (50)
      Tests  13 failed | 2048 passed | 1 skipped (2062)
```

### Failing first: T005 and T010
30 fail: the functions throw "not built", and the stub `unavailableText` is empty.

```text
 FAIL  components/assistant/text.test.ts > sourceLine > names one source
Error: not built
 ❯ sourceLine components/assistant/text.ts:9:9
 FAIL  components/assistant/text.test.ts > sourceLine > names two sources
Error: not built
 ❯ sourceLine components/assistant/text.ts:9:9
 FAIL  components/assistant/text.test.ts > sourceLine > names three sources
Error: not built
 ❯ sourceLine components/assistant/text.ts:9:9
 FAIL  components/assistant/text.test.ts > fixedReplyText > not_in_sources for employee
 FAIL  components/assistant/text.test.ts > fixedReplyText > not_in_sources for manager
 FAIL  components/assistant/text.test.ts > fixedReplyText > not_in_sources for hr_admin
 FAIL  components/assistant/text.test.ts > fixedReplyText > not_in_sources for manager
 FAIL  components/assistant/text.test.ts > fixedReplyText > not_in_sources for hr_admin
 FAIL  components/assistant/text.test.ts > fixedReplyText > other_people for employee
...
 Test Files  2 failed | 49 passed | 1 skipped (52)
      Tests  30 failed | 2061 passed | 1 skipped (2092)
```

Full outputs are in `/tmp/claude-1000/s/616074156010/scratchpad/` (`t006-red.txt`, `t007-green.txt`, `t008-red.txt`, `t009-green.txt`, `t011-*.txt`, `t012-green.txt`, `t005-t010-red.txt`, `final.txt`). That folder is temporary.

Grants in `lib/data/assistant.test.ts` are real ones from `authorize()`. A cast grant and a copy appear only in the two tests that prove they are refused.

## 4. Questions

- **Q1 (blocks ticking T001 only).** May I, or will you, run `npm run db:seed`? It reloads the data the live site shows. T001 says to ask first, and the batch 01+02 instruction did not say yes. Nothing in these batches depends on it: the new tests use no database.
- **Q2 (parked, does not block).** `contracts/assistant.md` §1, `parseFinal`: a reply needs "a `text` that is a string", and for kinds other than `answer` "`text` may be anything". Built as: any string, empty included; a non-string gives null for every kind. If a number should be allowed for the fixed kinds, one condition and one assertion change (on Opus).

## 5. Deviations from the task text

- T001: `npm run db:seed` not run (Q1). The task stays open.
- Nothing else. Extra assertions in `lib/data/assistant.test.ts` (query ordering, `holiday_date::text`) and three `TARGET_KIND` entries in `permissions.test.ts` (needed to compile) stay within the tasks' files and contracts.

## 6. Parking lot

One line added: the old test name in `tests/target-source.test.ts`.
