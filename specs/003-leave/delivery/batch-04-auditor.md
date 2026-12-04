VERDICT: IN SCOPE

# Audit: 003 batch 04, tasks T019-T022

Uncommitted changes only, on `feature/003-leave`. `.delivery/` and `.env*.local` not opened.
I read the builder report named for this audit and no other file's contents in
`specs/003-leave/delivery/`. I ran `npm test` (35 files, 1184 passed) and `npm run lint` (clean).
I did not re-run the build. Nothing was run against a database.

## Scope

| File | Task | Result |
|---|---|---|
| `lib/domain/leave-decisions.test.ts` (new) | T019 | OK |
| `lib/domain/leave-decisions.ts` (new) | T020 | OK. The types and `decideApply` only |
| `lib/data/leave-changes.test.ts` (new) | T021 | OK |
| `lib/data/leave-changes.ts` (new) | T022 | OK. `applyForLeave` only |
| `tests/target-source.test.ts` | T022 | OK. Adds the two leave files to the list |
| `specs/003-leave/tasks.md` | ticks | Only the four boxes changed |

No screen, action, read function, migration or dependency was added. T023 onward is untouched.

## What you asked me to check

| Check | Result |
|---|---|
| Real grants in tests | Pass. Valid grants come from `authorize()`, the employee ones through `employeeTarget()`. The only cast and copy are the cases that must be refused. The wrong-target case wraps `can` in a mock once, so the grant is still made by `authorize()` |
| Every `tx` query awaited one at a time | Pass. Lock, four reads, insert in `applyForLeave`; the log insert in `saveChange`. No `Promise.all`. One test counts waiting queries and expects at most 1 |
| One transaction with its log row | Pass. One `saveChange` call; the insert uses `tx`; `saved` carries the log. A refusal returns `refused` and rolls back. Tests check one handle, one insert, one log row, and none on refusal |
| Contract §2, `applyForLeave` | Pass. Grant first, no id parameter, `grantedEmployeeId(grant, 'leave.apply')` before any query, lock 7003, snapshot through `tx`, `decideApply` with a new UUID, insert, `saved`. Required apply and "each function" cases are present |
| Contract §1, `decideApply` | Pass. Six steps in order; types as written; `thisYear` and `nextYear` on every refusal; log as in `data-model.md` (`before` null, no day count). The required `decideApply` cases are present |
| SQL against the schema | Table and column names match the migrations (read by eye only) |

## Deviations (both reported by the builder, both acceptable)

1. `loadSnapshot(tx, employeeId, thisYear)` has one more parameter than T022 names. The holiday
   years need it, and it comes from the caller's `today`. It is private.
2. One test beyond the contract's list (one query at a time). It tests a rule in contract §2.

## Notes (none changes the verdict)

1. `applyForLeave` has only run against the fake transaction. The SQL, including the holiday-year
   `in` list, is unproven until a real run (T025, or batch 07 as the builder says). Do not treat
   the story as working before then.
2. Test-first and "on Opus" rest on the builder report, which shows failing runs against stubs.
   Uncommitted files cannot prove the order or the model.
3. The report's Q1 (which holiday years approve loads) is open. Answer it before T029.
4. `specs/002-people/delivery/log.md` is also modified. It is a log of other work, not part of
   this batch. Keep it out of the batch 04 commit unless meant.
5. The AGENTS.md code review on Opus or Fable is separate from this audit.
