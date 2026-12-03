VERDICT: OUT OF SCOPE

TEST-FIRST: PASS (from the builder report's evidence; tests not re-run by me). B1 and T012→T013 show failing assertions before the code. T007→T008, T009→T010, T014→T015, T016→T017 and T018→T019 fail only because the file under test did not exist yet, so no test body ran; the report says so. T011 passes on the current tree, as expected, and its temporary-file proof shows one named failure, then green. The totals add up (641 before, 799 after, 158 new).

Batch 02 (002-people): T007 to T019 and amendment B1. Uncommitted changes only.

## Out of scope (one small item)

1. `tests/helpers/fake-tx.ts:17-18`, `:25-26`, `:62`: the fake also answers a non-template "helper" call such as `tx(rows, "id")`, and exports the type `FakeHelper`.
   - No task covers it. T009 lists what the fake does: run a tagged template, record text and values, return queued rows, throw on request, record commit or rollback. A helper call is not on the list. No contract names it and no test or source file uses it.
   - The builder says it was added because T033 and T042 are expected to need it (report, question 9). That is work ahead of a later task.
   - Fix: remove the second call signature, `FakeHelper` and the helper branch (line 62 then needs no replacement), or have the planner add it to T009 or T033.

Everything else traces to a task.

## Scope

| File | Task |
|---|---|
| `lib/auth/guard.ts`, `guard.test.ts` (stored id, upper-case test) | B1 (T005, T006) |
| `lib/domain/change-log.ts`, `.test.ts` | T007, T008 |
| `tests/helpers/fake-tx.ts` (except item 1), `lib/data/write.test.ts`, `lib/data/write.ts` | T009, T010 |
| `tests/write-coverage.test.ts` | T011 |
| `lib/domain/dates.ts`, `dates.test.ts` (`todayInZone` unchanged) | T012, T013 |
| `lib/domain/reporting.ts`, `.test.ts` | T014, T015 |
| `lib/domain/onboarding-copy.ts`, `.test.ts` | T016, T017 |
| `lib/domain/employee-input.ts`, `.test.ts` | T018, T019 |
| `specs/002-people/tasks.md` (13 ticks) | the batch |

- All new files are named in plan.md.
- Dependencies: `package.json` and the lock file are unchanged.
- No screen text, route, table, column or migration. No `lib/data/people.ts` or `people-changes.ts`.
- No `lib/data/zz-bad.ts` left behind.

## Process

- `tasks.md`: T007 to T019 ticked, nothing else changed. T005 and T006 stay ticked, and their B1 text is now built.
- No spec, plan or contract edit in the uncommitted changes outside the ticks.
- No commit by the builder seen. No `NEXT_PUBLIC_*` in `app/`, `components/`, `lib/` or `tests/`.

## Notes (not counted against scope)

- Tests beyond the contract lists, all on behaviour this batch builds: `lib/data/write.test.ts:129` (before and after sent as json); extra cases in `reporting.test.ts` and `employee-input.test.ts`; the scanner's own checks in `tests/write-coverage.test.ts:92-129`. The builder declares them (Deviations 3).
- `tests/write-coverage.test.ts:19-20`, `:42-48` match a few more spellings than the contract's wording (`update only`, an alias, `something.sql`).
- Choices the documents don't settle, which the builder raised for the planner (not judged here): `addDays` throws on bad text (`lib/domain/dates.ts:42-47`); the order of checks in `checkExit` (`lib/domain/reporting.ts:75-83`); the form field names (`lib/domain/employee-input.ts:37-46`).
- `lib/data/write.ts:75-76` passes plain null where T010 says `tx.json` (declared, Deviations 2).
- Extra exported types (declared, Deviations 4).

## Not checked

- Code quality. `npm test`, `lint` and `build` not re-run.
- `.env*` files and `.delivery/` not opened. In `specs/002-people/delivery/` I read only the batch 02 builder report.
