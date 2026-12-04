VERDICT: IN SCOPE

TEST-FIRST: PASS (from the builder report's evidence; tests not re-run by me).
SCREEN TEXT: all text in this diff matches. One date on the edit form does not (note 1).

Batch 05 (002-people): T039 to T045, US4 edit employee. Uncommitted changes only.

## Items with no task behind them (blocking)

None.

## Test-first

| Pair | Evidence | Result |
|---|---|---|
| T039→T040 `decideEdit` | 18 fail (`decideEdit is not a function`), 9 old pass; then 886 of 886 | pass |
| T041→T042 `editEmployee` | 14 fail (`editEmployee is not a function`), 8 old pass; then 900 of 900 | pass |
| T043 `getEmployeeForEdit`, `editEmployeeAction` | no unit test in the task. The builder's throwaway test is not in the repo, so I did not see it | not required |

The counts fit the tests in the diff (868 + 18 + 14 = 900). Every `decideEdit` case in `contracts/changes.md` §3, both B3 cases and every case T041 lists are there.

## Scope

| File | Task |
|---|---|
| `lib/domain/people-decisions.ts`, `.test.ts` | T039, T040. The count comes from `countDirectReports`; `status`, `exit_date` and `demo_login` columns can't be set |
| `lib/data/people-changes.ts`, `.test.ts` | T041, T042. No id parameter; lock first; update built from the keys of `set` |
| `lib/data/people.ts` (`getEmployeeForEdit`) | T043 |
| `app/(app)/people/actions.ts` (`editEmployeeAction`) | T043 |
| `app/(app)/people/[id]/edit/page.tsx` | T044, named in plan.md |
| `app/(app)/people/[id]/page.tsx` ("Edit" button only) | T044 |
| `specs/002-people/tasks.md` (seven ticks) | the batch |

`package.json`, the lock file, contracts, plan, research and quickstart are unchanged. No route, table, column or migration beyond the edit page.

## Guards

- Edit page: `employeeTarget` → `notFound`; `employee.edit` before any read; `NoAccess` if refused (`edit/page.tsx:42-47`). Tab title through `employee.view` and `getProfile`, as the contract says.
- `editEmployeeAction`: `employeeTarget` (null → `not_found`), `employee.edit` (refused → `no_access`), `editEmployee` with no id, revalidate, then redirect with or without the notice. Matches `contracts/routes.md` "Actions".
- The profile shows "Edit" only when the guard allows and the person is not Exited.

## Screen text (against `contracts/routes.md`)

- "Edit", "Back to <first name>'s profile", "Edit <full name>", the Exited message with the full name, and the "saved" redirect all use `components/people/text.ts`. The form's labels and buttons come from `employee-form.tsx`, unchanged in this batch.

## Notes (not counted in the verdict)

1. **Date format on the edit form** (builder question 7). A filled "Join date" shows "January 15, 2024". `contracts/routes.md:69` says dates the app shows read "3 December 2026", and that the form field is the browser's own, "so the browser chooses how it looks". The design system's `DateInput` has its own long format as default (`DateInput.tsx:626`, `format = 'date_long'`), so here the app chooses, not the browser. The component was written in batch 04, so no changed line causes it, but this batch is the first where a filled date shows. It also corrects batch 04: my verdict there did not catch it. It needs the planner's ruling (B6) before the feature merges.
2. Builder questions 2 to 6, as scope: none adds anything without a task.
   - Q2: `checkRoleChange` on every edit follows `contracts/changes.md` §2 step 3, which limits only `checkManager` to a changed manager.
   - Q3: the stored name in `role_has_reports` and `exited_read_only` fits the `names` table.
   - Q4: the second first-name helper is private; declared.
   - Q5: reading the current manager through `employeeTarget`, `employee.view` and `getProfile` (`edit/page.tsx:32-39`) serves T044's "keep their current manager". It also loads that manager's direct reports, which the page does not use.
   - Q6: the heading on the Exited edit page is the page's own heading; the contract's Exited line names only the message and link. The planner should say.
3. `lib/data/people-changes.test.ts:49-54` wraps `can()` so one test can get an `employee.edit` grant with a non-employee target. T041 asks for that case and the real `can()` can't make it. No grant is cast. `contracts/changes.md` §5 ("Grants in tests") does not list this mock (declared, Deviations 4).
4. Declared extras on behaviour this batch builds: one more `decideEdit` test, an "other database error" test, the `EditSet` type, and a flag so an edit does not load the template.
5. T045 says to tick `quickstart.md`. It is still not ticked (builder's role forbids it).
6. T045 data: four edits, one unintended but valid edit, and one SQL change, followed by `npm run db:seed`. `plan.md` says the live site shares this database, so it showed these until the reload.
7. Question 1 (wrong name in `role_has_reports` when a loop also fires) is known; not judged.

## Process

- `tasks.md`: ticks only. No spec edit by the builder. No commit seen. No `NEXT_PUBLIC_*` in `app/`, `components/`, `lib/` or `tests/`.

## Not checked

- Code quality. `npm test`, `lint`, `build` and the browser checks not re-run.
- `.env*` files and `.delivery/` not opened. In `specs/002-people/delivery/` I read only the batch 05 builder report.
