VERDICT: PASS

# Batch 02r: reviewer report (002-people), fix round 1

Scope: only the fix. The auditor's item 1 asked for the `fake-tx` helper call to be removed
(builder question B2-9). Reviewer: Opus 5.5.

**Where the builder report is.** The brief names two places. `batch-02r-builder.md` doesn't exist.
The fix is written up in `specs/002-people/delivery/batch-02-builder.md` section 7, and that's
the only part of that folder I opened.

## 1. What I checked

- **Which file changed.** `tests/helpers/fake-tx.ts` is untracked, so `git diff` can't show this
  round's change. I compared it with the version I read in full for batch 02. I also checked the
  file times: `fake-tx.ts` (04:59:27) is the only batch-02 code or test file changed after my
  batch-02 review was written (04:59:01). Every other batch-02 file dates from 04:50–04:55. This
  matches the builder's "the only file changed in this round".
- **What changed in `fake-tx.ts`:**
  - The second call signature on `FakeHandle` (`(...args: unknown[]): FakeHelper`) and its comment
    are gone.
  - The `FakeHelper` type is gone.
  - The helper branch in `makeHandle()` and the `isTemplate()` function it used are gone.
  - The handle's first parameter is now typed `TemplateStringsArray`.
  - Nothing else differs. The header comment, `FakeJson`, `FakeQuery`, `FakeTransaction`,
    `FakePostgresError`, query recording, `queueRows`, `failOn`, `queriesWith`, `reset` and
    `begin` with its commit/rollback state are unchanged.
- **What T009 needs still works.** The fake still records each query's text and values in order,
  returns rows queued by fragment, fails on a fragment with `code`/`constraint_name`, and records
  committed or rolled back. It still imports neither `@/lib/data/db` nor `postgres`.
- **Nothing left behind.** A search for `FakeHelper`, `helper` and `isTemplate` under `tests/`,
  `lib/` and `app/` finds nothing.
- **Fix done on Opus.** The builder says a fresh Opus subagent made the fix, because the file
  belongs to T009, which is a [Rule] task. That's correct under AGENTS.md "Models".
- `npm test` (`tsc --noEmit`, then vitest): **24 files, 797 passed, 2 skipped, exit 0.** This is
  the same as before the fix, so nothing relied on the removed helper.
- `npm run lint`: **exit 0.**

## 2. Findings

None.

## 3. Notes (not findings)

- If T033 or T042 needs a postgres.js helper call such as `tx(rows, …)` for the task rows, the
  fake no longer supports one. The type check will refuse such a call, so it can't fail silently.
  Adding it back needs a task line from the planner.
- `git status` also shows changes to `specs/002-people/contracts/changes.md` and `tasks.md`, plus
  new planner and auditor reports. The builder says they aren't from this round. I didn't review
  them, as the brief says to check only the fix.
