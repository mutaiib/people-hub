VERDICT: IN SCOPE

TEST-FIRST: PASS (from the builder report's evidence; tests not re-run by me).
EXIT REFUSES WITH REPORTS (not Exited ones): PASS. CONTACT EDIT IS SELF ONLY: PASS. ONE TRANSACTION WITH LOG ROW: PASS. SCREEN TEXT: PASS, with one state to rule on (note 1).

Batch 06 (002-people): B6 catch-up, T046 to T056. Uncommitted changes only.

## Items with no task behind them (blocking)

None.

## Test-first

| Work | Evidence | Result |
|---|---|---|
| B6 T039→T040 | 7 fail in the decision tests, 1 in the change tests | pass |
| B6 T002 `messageText` | 2 fail first | pass |
| T046→T047 `decideExit` | 8 fail first | pass |
| T048→T049 `exitEmployee` | 13 fail first | pass |
| T053→T054 `decideOwnContact`, `editOwnContact` | 25 fail first, two files | pass |
| `exitEmployeeAction` (T050), `editOwnContactAction` (T054) | no unit test in the tasks. The T050 throwaway test is not in the repo, so I did not see it | not required |
| B6 T043 two new fields | no unit test in the task; browser check reported | not required |

The totals add up: 900 + 5 (B6) + 8 + 13 + 25 = 951.

## The checks you asked for

**Exit and reports**
- `exitEmployee` loads everyone whose manager is the person, with no status filter, and `countDirectReports` leaves out Exited people. `decideExit` refuses when the count is above 0.
- The exit page counts `getProfile`'s direct reports, which already leave out Exited people.
- Tests cover: only an Exited report → saved; one Active and one Exited → `exit_has_reports`, count 1; already Exited → refused.

**Contact details**
- Own page and action: `employee.edit_own_contact`, which `can()` allows only on yourself. `editOwnContact` takes the person from that grant; HR's `employee.edit` grant for the same person is refused by test.
- Only `phone`, `emergency_contact` and `updated_at` can be written; every other posted key is ignored.
- HR changes other people's contact details only through "Edit" (`employee.edit`). The profile shows "Edit my contact details" only when the guard allows it.

**One transaction**
- Exit and own contact each run one `saveChange`: lock, reads, one `update employees`, then the log row, all on `tx`. Tests show one handle, exactly one log insert, no other table, and nothing written on a refusal or no change. Evidence is against the fake, not a real database.

## Scope

| File | Task |
|---|---|
| `components/people/text.ts`, `text.test.ts` | T002 (B6) |
| `components/people/employee-form.tsx` (per-key `names`) | T035 (B6) |
| `components/people/employee-form.tsx` (`ErrorSummary`, `useAttempt` moved out and exported) | T051, T055 (note 2) |
| `app/(app)/people/actions.ts` | T036 (B6), T050, T054 |
| `lib/domain/people-decisions.ts`, `.test.ts` | T039, T040 (B6), T046, T047, T053, T054 |
| `lib/data/people-changes.ts`, `.test.ts` | T048, T049, T053, T054 |
| `lib/data/people.ts`, `[id]/edit/page.tsx` | T043, T044 (B6); the extra manager read I noted in batch 05 is gone |
| `[id]/exit/page.tsx`, `components/people/exit-confirm.tsx` | T051, both in plan.md |
| `[id]/contact/page.tsx`, `components/people/contact-form.tsx` | T055, both in plan.md |
| `[id]/page.tsx` (two buttons) | T051, T055 |
| `specs/002-people/tasks.md` (ticks T046 to T056) | the batch |

`package.json` and the lock file are unchanged. No migration, table or column. Both new pages are the routes the contract names.

## Screen text (against `contracts/routes.md`)

- Exit page: back link, "Exit <full name>?", the explanation, "Exit employee", "Cancel", the two refusal messages with no button, and the "exited" notice match. All come from `text.ts`.
- Contact page: "Back to my profile", "Edit my contact details", the two fields and help text, "Save changes", "Cancel", the "contact saved" notice and tab titles match.
- No hand-written text found in the new pages or components.

## Notes (not counted in the verdict)

1. Builder question 4: when the exit action refuses (a report came back while the page was open), the message shows but the confirm text and "Exit employee" stay. `contracts/routes.md` says "When people report to them: no button." The page's own load follows that; the state after a refused post does not until reload. Needs the planner's ruling (B7).
2. `ErrorSummary` and `useAttempt` are new exports from `employee-form.tsx` that no task names (declared, Deviations 2). I counted them in scope: the three forms need the same "how errors show" behaviour and this moves it without adding any. plan.md could name it.
3. `specs/002-people/contracts/changes.md:238` still says `names.already_exited.first` holds the first name; B6 and the code say full name (builder question 1). A spec line to fix.
4. Builder questions 2 and 3 (no status check in `editOwnContact`; a field left out of a crafted post is cleared): no task or contract asks either way. Behaviour for the planner, not scope.
5. Batch 05 note 1 (date format on the edit form): `routes.md:69` now allows it and points to T059.
6. T052 and T056 are ticked; `quickstart.md` is still not (builder's role forbids it).
7. Browser checks changed data, exited Sara, Amar, Ananya and one added person, and ran one SQL change, with `npm run db:seed` between groups and at the end. `plan.md` says the live site shares this database, so it showed these until each reload. Sara is a sign-in account.
8. Declared extras on behaviour this batch builds: narrower `ExitSet` and contact types, a fixed contact column list, one `eslint-disable-next-line` (`actions.ts:131`).

## Process

- `tasks.md`: ticks only. No spec edit by the builder. No commit seen. No `NEXT_PUBLIC_*` in `app/`, `components/`, `lib/` or `tests/`.

## Not checked

- Code quality. `npm test`, `lint`, `build` and the browser checks not re-run.
- `.env*` files and `.delivery/` not opened. In `specs/002-people/delivery/` I read only the batch 06 builder report.
