VERDICT: IN SCOPE

TEST-FIRST: PASS (from the builder report's evidence; tests not re-run by me). Details below.
ONE-TRANSACTION ADD: PASS. SCREEN TEXT: PASS.

Batch 04 (002-people): catch-up on amended tasks (B2, B3, B4), then T030 to T038. Uncommitted changes only.

## Items with no task behind them (blocking)

None.

## Test-first, item by item

| Item | Evidence | Result |
|---|---|---|
| T012/T013 B2 `addDays` bad text | 30 February fails first. `'tomorrow'` passed at once, which the task allows | pass |
| T012/T013 B4 `addDays` past 9999 | 1 fails first | pass |
| T066 B2 destructured ids | 3 fail first | pass |
| T014 B2 Exited with 2 reports | passed at once; the task says it only records the rule | pass |
| T014/T015 B3 `countDirectReports` | 5 fail first | pass |
| T009/T010 B4 grant check in `saveChange` | 2 fail first | pass |
| T018/T019 B4 join year | 2 fail first | pass |
| T030→T031 `decideAdd` | fails only because the file did not exist; no test body ran. Then 9 of 9 | pass |
| T032→T033 `addEmployee` | missing file, plus the "must exist" check failing. Then green | pass |
| T036 `addEmployeeAction` | no unit test in the task. The builder's throwaway test is not in the repo, so I could not see it | not required |
| T026 B3 query filters | no unit test in the task; it asks for a browser check, reported as pass | not required |

The totals add up: 829 before (1 skipped), 866 after with none skipped, 37 new.

## One-transaction add

- `lib/data/people-changes.ts:72-127`: one `saveChange` call. The lock, the three reads, the employee insert, the checklist insert and the log row (written by `saveChange`) all use `tx`.
- The checklist is one insert with one row per template row, each with its own id (`:111-123`). The number comes from the template; 8 is not written into the code.
- `lib/data/people-changes.test.ts:175-235` shows one handle, one commit and exactly one log insert, with a 3-row template. `people-decisions.test.ts` covers 8 rows. The builder's T038 check shows 8 rows and the log going from 0 to 1 in the database.
- A failed employee insert rolls back in the tests; a failed log insert is covered by `write.test.ts`. All rollback evidence is against the fake, not a real database.
- With an empty template the checklist insert is skipped (`:111`; declared, question 2).

## Screen text and guards

- `/people/new`: tab title and heading "Add employee", "Back to People", "New employees start as Onboarding.", the seven labels in order, first options, "No manager", "<full name>, <job title>", role order, manager help text, "Add employee", "Cancel", the summary line and the messages all come from `components/people/text.ts` and match `contracts/routes.md`.
- `text.ts` changed only by dropping its copy of `MessageKey` (T035, B2).
- No extra design-system wording: with `defaultOptionality="required"` only fields marked optional get a marker, and none is. The empty date placeholder removes "Select a date" (builder, T038).
- `new/page.tsx:16-22`: `employee.create` before any read. `page.tsx` shows the button only when the guard allows. `actions.ts:66-68` asks the guard again and returns `no_access`. Success revalidates `/people` and goes to the profile with `?notice=added`.

## Scope

| File | Task |
|---|---|
| `lib/domain/dates.ts`, `.test.ts` | T012, T013 (B2, B4) |
| `lib/domain/reporting.ts`, `.test.ts` | T014, T015 (B2, B3) |
| `lib/domain/employee-input.ts`, `.test.ts` | T018, T019 (B4) |
| `lib/data/write.ts`, `write.test.ts` | T009, T010 (B4) |
| `tests/target-source.test.ts` | T066 (B2), T033 (B2) |
| `lib/data/people.ts` (not-Exited filters) | T026 (B3) |
| `lib/data/people.ts` (`listManagerChoices`) | T034 |
| `lib/domain/people-decisions.ts`, `.test.ts` | T030, T031 |
| `lib/data/people-changes.ts`, `.test.ts`; `tests/helpers/fake-tx.ts` (helper call) | T032, T033. The helper call I flagged in batch 02 is now used by the checklist insert and its test |
| `components/people/employee-form.tsx`, `text.ts` | T035 (the edit mode is in the task) |
| `app/(app)/people/actions.ts` | T036 |
| `app/(app)/people/new/page.tsx`, `page.tsx` | T037 |
| `specs/002-people/tasks.md` (ticks T030 to T038) | the batch |

All new files are named in plan.md. `package.json`, the lock file, contracts and the quickstart are unchanged. No migration.

## Process

- `tasks.md`: ticks only. No spec, plan or contract edit.
- No commit by the builder seen. No `NEXT_PUBLIC_*` in `app/`, `components/`, `lib/` or `tests/`.

## Notes for the coordinator (not counted in the verdict)

1. Your message lists T022 in the catch-up. The B3 filter amendment is on T026; that is what I traced it to.
2. T038 says to tick `quickstart.md`. It is ticked in `tasks.md`, but the quickstart is not, because the builder's role forbids editing it (declared). Same as batch 03.
3. T038 added a person, then `npm run db:seed`. `plan.md` says the live site shares that database.
4. Two layering points the builder raised (B5), not judged here: `components/people/employee-form.tsx:4` takes its `FormState` type from `actions.ts` as T036 says, while `research.md` 7 says a component declares its own props; `lib/domain/people-decisions.ts:11` imports the `LogEntry` type from `lib/data/write`.
5. Declared extras, all on behaviour this batch builds: extra tests (Deviations 7), the extra guard and new message text inside `addDays` (Deviations 6; developer error, not screen text).

## Not checked

- Code quality. `npm test`, `lint`, `build` and the browser checks not re-run.
- `.env*` files and `.delivery/` not opened. In `specs/002-people/delivery/` I read only the batch 04 builder report.
