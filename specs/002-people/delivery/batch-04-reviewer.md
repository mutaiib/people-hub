VERDICT: CHANGES

TEST-FIRST: FAILS FOR THE RIGHT REASON (catch-up B2/B3/B4 on T009/T012/T014/T018/T066, and T030, T032; I re-ran them myself, see section 4)

# Batch 04: reviewer report (002-people): catch-up, then US3 add employee

Tasks: the B2/B3/B4 catch-up on T009/T010, T012/T013, T014/T015, T018/T019, T026 and T066, then
T030–T038. Reviewer: Opus 5.5.

**Why CHANGES.** There's one major finding (5.1): when something unexpected goes wrong on the new
add page, it shows the directory's error text, not "Something went wrong". This is a gap in the
plan, not a builder mistake: no task names the file that would fix it. The planner needs to add a
task line first. Everything else passes.

## 1. What I checked

- Uncommitted changes only. I read every changed and new code file in full: the catch-up diffs,
  `people-decisions.ts`, `people-changes.ts`, `actions.ts`, `new/page.tsx`, `employee-form.tsx`,
  and the `people/page.tsx`, `text.ts`, `fake-tx.ts` and `target-source.test.ts` diffs. I read the
  add tests by name, and the one-transaction test line by line. From `specs/002-people/delivery/`
  I opened only the builder report.
- Compared against:
  - tasks.md (the B2/B3/B4 lines and T030–T038)
  - `contracts/changes.md` §1–§5 and `contracts/routes.md` (Add employee, Forms, Messages, Actions)
  - data-model.md ("Field rules", "Who counts as a direct report", "activity_log", the manager
    list)
  - the foundation migration (`onboarding_tasks`)
  - the constitution (II–V, VIII) and AGENTS.md
- `npm test`: **27 files, 866 passed, nothing skipped, exit 0.** `npm run lint`: **exit 0.** I
  didn't run the build; the builder reports it passed.
- [Rule] on Opus: the builder report says every [Rule] item ran in a fresh Opus subagent. That's
  each catch-up item, T030/T031, T032/T033 and T036. The builder (Sonnet) did T034, T035, T037
  and T038, which are not [Rule] tasks. That matches AGENTS.md.

## 2. Catch-up: the open phase findings are closed

| Item | Code | Tests | Result |
|---|---|---|---|
| B2 `addDays` refuses a date that isn't real (phase finding 1) | `dates.ts:47`: `!match \|\| !isCalendarDate(date)` → throws | `'tomorrow'`, `'2026-02-30'` | OK. `'tomorrow'` already threw, so its test only records the rule, which T012 allows. |
| B4 `addDays` result must be a real date (phase finding 4) | `dates.ts:51–54`: the result is checked with `isCalendarDate`. `isCalendarDate` is unchanged. | `addDays('9999-12-20', 30)` throws | OK |
| B4 join year 1900–2100 | `employee-input.ts:88–93, 174`: `isJoinYear`, key `join_date_invalid`. The limit lives here, not in `isCalendarDate`. | the four edge dates | OK |
| B2 destructured ids (phase finding 2) | `target-source.test.ts`: `boundNames` walks object and array patterns at any depth, using the bound name | 5 scanner self-tests, including nested ones and `[, managerId]` | OK. My batch 03 probe, `leak(grant, { employeeId })`, would now be caught. Builder question 1 (`{ employeeId: id }` passes) matches the contract wording, which counts the bound name. |
| B2 `checkExit("exited", 2)` (phase finding 3) | no change needed | 1 test | OK |
| B3 `countDirectReports` | `reporting.ts:71`: `managerId === personId && status !== 'exited'`. `checkRoleChange` and `checkExit` are unchanged. | the 5 cases in §3 | OK |
| B3 query filters | `people.ts:122` and `:155`: `status <> 'exited'` in `getProfile`'s reports and in `listReportsOnLeave` | browser check (Amar/Aditi) | OK. The task gives no unit test. |
| B4 `saveChange` checks the grant (phase finding 5) | `write.ts:60`: `assertGrant(grant, grant.action)` before `sql.begin`, with nothing else changed | a forged grant and a copied grant → throws; `begin` is never called; `work` never runs; 0 queries | OK |
| B2 one `MessageKey` | `text.ts` imports it from `employee-input`, and its own copy is gone | `text.test.ts` green | OK (done in T035, as B2 says) |
| B2 `people-changes.ts` is always checked | the `skipIf` is gone from `target-source.test.ts`; both files are always checked | — | OK (T033) |

## 3. T030–T038: the add flow

**One transaction: the employee, the checklist rows and the log row.**
- `addEmployee` checks `assertGrant(grant, 'employee.create')`. Then, inside one `saveChange`, it
  locks first (`pg_advisory_xact_lock(7002)`) and loads the snapshot through `tx`, Exited people
  included. `decideAdd` decides. The employee insert, the one-statement checklist insert (each row
  with its own `crypto.randomUUID()`) and the log row all go through the same `tx`.
- If `decideAdd` refuses, the result is `refused` and everything rolls back. A `23505` on
  `employees_work_email_lower_key` becomes `email_taken`, and the transaction rolls back. Any
  other error is passed on and rolls back.
- The test (`people-changes.test.ts:175`) checks: one employee insert with the exact values; one
  checklist insert with the column list and a distinct id per row; one log insert (actor Priya,
  `before` null, `after` with `id`, `status`, `checklist_tasks`); every query on the one
  transaction's handle; committed.
- In the browser, the builder saw 8 rows with the template's titles, owners and due dates, and
  exactly one log row.
- The rows meet the migration's `onboarding_tasks_template_or_checklist` check: `employee_id` and
  `due_date` are set, and `due_offset_days` is left null.

**`decideAdd`** follows §2 and §3:
- status `onboarding`
- tasks from `buildChecklist`
- log `employee.create` with `before` null and `after` = the fields set plus `checklist_tasks`
  (data-model "activity_log")
- refusals list every error found, including a taken email in any letter case or held by an
  Exited person, an unknown department, and the manager's rules via `checkManager(null, …)`

All nine §3 cases are tested.

**`addEmployeeAction`:**
- It calls `authorize('employee.create', none)` first. If refused, it returns the `no_access`
  form error.
- It reads only the seven add fields, each once and as text. A repeated field, a file or a
  non-`FormData` post counts as missing.
- Who is acting comes only from the grant. Nothing is taken from hidden fields or from the
  previous state.
- On success it calls `revalidatePath('/people', 'layout')`, then redirects to
  `/people/<id>?notice=added`. `redirect` is outside any `try`.

**Pages:**
- `/people/new` calls `authorize('employee.create')`, showing `<NoAccess />` if refused. Its two
  lists use that grant. It sets the `metadata` title "Add employee".
- The directory's "Add employee" button shows only when `authorize('employee.create')` allows it.
  The page and the action check again.
- `listManagerChoices` checks `assertGrant(create, edit)` and returns people who are not Exited
  with role `manager` or `hr_admin`, by name (data-model "Manager list").

**Screen text against `routes.md`:** all of it comes from `text.ts`. Checked:
- the add page: "Back to People", "Add employee", "New employees start as Onboarding."
- the seven labels in order, and the selects' first options: "Choose a department", "Choose a
  manager", "No manager" (value `none`), "<full name>, <job title>", "Choose a role", then
  Employee, Manager, HR Admin
- the help text under Manager
- the "Add employee" submit button and "Cancel" → `/people`
- the edit-only "Phone (optional)" and "Emergency contact (optional)" with their help text
- "Check the fields below and try again." above the form, plus any form error in the same place;
  focus moves there
- each field's message, from `messageText`

I checked that Astryx adds no words of its own: `FormLayout defaultOptionality="required"` shows
an indicator only on a field marked `isOptional`, and none is. It sets only `aria-required`
(`FormLayout.d.ts`, `defaultOptionality`). The builder removed the DateInput's "Select a date"
placeholder in T038.

## 4. Test-first, re-run by me

These ran in a scratch copy from `git archive HEAD` with this batch's test files and `fake-tx.ts`
added. The code under test was as at HEAD. I made no change to the working tree, and I deleted
the copy afterwards.

- **12 failures, each for the right reason:**
  - `addDays`: 30 February and past 9999. "Expected to throw." `'tomorrow'` passes, as the builder
    says.
  - `countDirectReports`: all 5 fail with "is not a function".
  - `saveChange`: forged grant and copied grant. "Resolved instead of rejecting."
  - Join year: 1899 and 2101. "Expected {} to equal { joinDate: … }."
  - `people-changes.ts is missing`, the B2 always-check.
- **`people-decisions` and `people-changes`:** both fail to load with `Cannot find package` on
  the paths T031 and T033 name. With stub modules that export the names and throw, **17 of 17
  fail**, so no test passes without real code behind it.
- **Scanner self-tests (B2):** the scanner code is in the test file itself, so swapping the file
  can't reproduce the old state. I accept the builder's run (3 failures, "expected [] to deeply
  equal ['a({ employeeId })']"). The old filter (`ts.isIdentifier(parameter.name)`) gives `[]` for
  any destructured parameter, so that's the right reason.
- T036 (the action) has no unit test in its task. The builder says the subagent checked it with a
  throwaway test outside the repo. I reviewed its code instead (section 3).

## 5. Findings

1. **major, T037/T036 (a plan gap)**: `app/(app)/people/new/` has no `error.tsx`, so the nearest
   error boundary is `app/(app)/people/error.tsx`. That boundary wraps the `new` segment. So
   anything unexpected while the add page loads, or thrown by `addEmployeeAction` (for example a
   lost database connection, or any error other than 23505), shows **"We can't load the
   directory."**
   - **Rule broken:** `contracts/routes.md` line 265, "Something unexpected → the phase 1 error
     screen, 'Something went wrong' and 'Try again'", and constitution VIII (every screen has a
     correct error state).
   - **Why it's not the builder's fault:** neither plan.md (lines 172–178 list only the
     directory's and the profile's `error.tsx`) nor any task names a file for `/people/new`, and
     the builder may not add an unnamed file.
   - **Fix:** the planner adds a task line, for example `app/(app)/people/new/error.tsx` showing
     "Something went wrong" and "Try again", as `app/(app)/error.tsx` does. The planner should
     also rule now on the coming edit, exit and contact pages and their actions. They sit under
     `[id]/`, so today they would show "We can't load this profile." on an unexpected error. The
     same fix applies there.
2. **minor, T035**, `components/people/employee-form.tsx:4`. The client form imports the
   `FormState` type from `app/(app)/people/actions.ts`, a `"use server"` file. It's type-only, so
   it's erased and no server code reaches the browser. T036 asks for this ("Export the
   `FormState` type the forms use"), but research.md §7 says a component declares its own props
   shape. This is builder question 5. It's for the planner. No change is needed for safety.

## 6. Notes (not findings)

- **Live database again.** T038 added a real employee and then ran `npm run db:seed` on the
  single shared database (research §10, A5). The task tells them to. This is the same open point
  as batch-03-reviewer §6.3, for the coordinator.
- **Builder question 8.** `next dev` prints server action arguments, including typed form values,
  in the local terminal. Once the edit and contact forms exist, that will include phone and
  emergency contact. It's dev only, and it's not in production logs. Worth a line for T060
  (security review) to confirm production doesn't do this.
- Builder questions 2, 3, 4, 6 and 7 are with the planner (B5). On question 3: the log's `after`
  holding `id` and `status` matches data-model ("every field set on add"). Running the email,
  department and manager checks alongside other field errors matches §3 ("lists every field error
  it finds").
- Not checked in the browser: "Cancel", keyboard-only use, narrow screens, and `no_access` inside
  the form. The `better-interface` review (T061) should cover them.
