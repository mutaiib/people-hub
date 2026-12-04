VERDICT: PASS

TEST-FIRST: FAILS FOR THE RIGHT REASON (T039→T040, T041→T042; I re-ran both myself, see section 4)

# Batch 05: reviewer report (002-people): US4 edit employee

Tasks: T039–T045. Reviewer: Opus 5.5. Question 1 (the wrong name in `role_has_reports` when a loop
also fires) is known and with the planner (B6). I haven't judged it again here.

## 1. What I checked

- Uncommitted changes only. I read every diff and the new `app/(app)/people/[id]/edit/page.tsx`
  in full. I read the tests by name, and the `can()` wrapper in `people-changes.test.ts` line by
  line. From `specs/002-people/delivery/` I opened only the builder report.
- Compared against:
  - tasks.md T039–T045
  - `contracts/changes.md` §2 ("editEmployee"), §3 (`decideEdit`, the `names` table), §4
    (`getEmployeeForEdit`) and §5
  - `contracts/routes.md` ("Edit employee", "Browser tab titles", "Actions", "Messages")
  - data-model.md ("Who counts as a direct report", "activity_log")
  - the constitution (II–V, VIII) and AGENTS.md
- `npm test`: **27 files, 900 passed, exit 0.** `npm run lint`: **exit 0.** I didn't run the
  build; the builder reports it passed.
- [Rule] on Opus: the builder report says T039/T040, T041/T042 and T043 each ran in a fresh Opus
  subagent. The builder (Sonnet) did T044 and T045, which are not [Rule] tasks. That matches
  AGENTS.md.

## 2. Per task

| Task | Result | Notes |
|---|---|---|
| T039 | OK | Every `decideEdit` case in §3 is there: `not_found`; Exited → `exited_read_only` with the full name in `names.first` (B2); no change; one field; own email kept, also in another letter case; another person's email (Exited people count) → `email_taken`; own manager → `manager_self`; a loop → `manager_loop` with both full names; manager unchanged but no longer allowed + title change → ok; a changed manager not allowed → refused; role to Employee with reports → `role_has_reports` with the count; status, exit date and the demo-login fields in `raw` are ignored. Both B3 cases are there: only Exited reports → ok; 2 Active + 1 Exited → count 2. |
| T040 | OK | `checkEmployeeInput`, then the snapshot checks. The email check skips the person's own row. `checkManager(ownId, …)` runs only when the manager changed. `checkRoleChange` gets its count from `countDirectReports`; this file does no counting of its own (B3). `diffFields(current, wanted)` runs over the nine editable columns only, so `status`, `exit_date` and `demo_login_*` can never be in `set`. The log is `employee.edit` with the changed fields' `before` and `after` (data-model). The `EditSet` type is narrower than `Partial<EmployeeRow>` (builder deviation 2). That's fine. |
| T041 | OK | Every listed case is there: a wrong action throws before any query; a target that isn't an employee throws before any query; the lock is first (on save, no-change and refusal); the row loaded and updated is the grant's target whatever ids the form holds (two people); refusal, `not_found`, Exited and no-change all run no `update` and no log insert; a real change runs one `update employees` with only the changed columns and `updated_at`, then one log insert on the same handle; 23505 → `email_taken`; any other error is passed on. Grants come from `authorize()`. The test that needs a target that isn't an employee wraps the real `can()` with `mockReturnValueOnce(true)` for that one call (builder deviation 4). It casts no grant, so I accept it. |
| T042 | OK | `grantedEmployeeId(grant, 'employee.edit')` runs before `saveChange`, and the function has no id parameter. The row is loaded through `tx` after the lock, with `join_date::text` and `exit_date::text`, so `diffFields` compares text with text. This settles my batch 02 note about dates. The update is `set ${tx(set, Object.keys(set))}, updated_at = now()`. The column names come only from `set`'s keys, which `decideEdit` builds from a fixed list, so form input can't name a column. A 23505 on the email index → `email_taken`, rolled back. `loadSnapshot(tx, false)` skips the template (builder deviation 5). |
| T043 | OK | `getEmployeeForEdit` uses `grantedEmployeeId(grant, 'employee.edit')` and returns the editable fields plus `status`, dates as text (§4). `editEmployeeAction(employeeId, prev, formData)`: `employeeTarget` first (a value that isn't text → `""` → null → `not_found`); then `authorize('employee.edit', target)` (refused → `no_access`); then `editEmployee(gate.grant, values)` with no id; the nine fields are read once each, as text. The redirect uses `target.employeeId`, the stored id, not the posted text. `revalidatePath` runs before both redirects. No unit test is required for the action. I reviewed it as code. |
| T044 | OK | The edit page: `employeeTarget` → `notFound()`; `authorize('employee.edit')` → `<NoAccess />`; the data comes from that grant. An Exited person gets the `exited_read_only` text and "Back to <first name>'s profile", with no form. Otherwise the form is filled in, the manager list leaves out the person, and an invalid current manager is kept. That manager is read through `employeeTarget` + `authorize('employee.view')` + `getProfile`, with no hand-made target. `generateMetadata` gives "Edit <full name>" or "Page not found". The profile's "Edit" button shows only when `authorize('employee.edit', target)` allows and the person isn't Exited. Its link uses `target.employeeId`. |
| T045 | OK | Every quickstart line passed in the browser. The builder checked in the database that each real edit wrote one log row with only the changed fields, and a no-change save wrote none. Arjun and Sara were refused the edit address. |

**Screen text against `routes.md`.** It all comes from `text.ts`:
- "Back to <first name>'s profile"
- "Edit <full name>"
- the same seven fields as Add, plus "Phone (optional)" and "Emergency contact (optional)" with
  their help text (from batch 04's form)
- "Save changes"
- "Cancel" → the profile
- the Exited text "<full name> has exited. Their record can't be changed."
- "Edit" on the profile

The builder's browser run shows the messages with the right names, apart from question 1. Builder
question 6 (the edit heading also shows for an Exited person) is with the planner.

## 3. Grants and guards

- Each page and action asks the guard itself. The id in the address, or the one bound to the
  action, is used only to ask `employeeTarget`.
- Each data function takes only its grant: `getEmployeeForEdit`, `listDepartments`,
  `listManagerChoices` and `editEmployee` with the `employee.edit` grant; `getProfile` with its
  own `employee.view` grant.
- No file writes an employee target by hand. `tests/target-source.test.ts` is green, and its
  `people-changes.ts` check now covers `editEmployee`, which has no id parameter.
- Builder question 5: `readCurrentManager` also reads the manager's direct reports. Anyone signed
  in may already see those (`employee.view`), so this leaks nothing. It's a question of tidiness,
  for the planner.

## 4. Test-first, re-run by me

These ran in a scratch copy from `git archive HEAD` with this batch's two test files added. I made
no change to the working tree, and I deleted the copy afterwards.

- **With the code at HEAD:** 32 failed and 17 passed. The 32 are the 18 `decideEdit` tests
  (`TypeError: decideEdit is not a function`) and the 14 `editEmployee` tests (`editEmployee is
  not a function`, or the same error inside a `rejects` check). The 17 that pass are the
  existing add tests. Right reason: the functions are missing.
- **With stubs that export `decideEdit` and `editEmployee` and throw:** the same 32 fail and 17
  pass. So no edit test passes without real code behind it.

## 5. Findings

None, apart from the known question 1.

## 6. Notes (not findings)

- **Live database again.** T045 made four edits, one unintended but valid move (Sameer Pandey),
  and one SQL change (Aditi Kumar's manager set to an Employee). Then it reseeded twice. The task
  tells them to check against the database, and this is the single shared database (research
  §10, A5). Same open point as batch-03-reviewer §6.3 and batch-04-reviewer §6.
- Builder question 2 (`checkRoleChange` runs on every edit, not only when the role changes)
  matches the contract as written: §2 step 3 lists `checkRoleChange` without "only when changed".
  The effect the builder describes needs bad data, an Employee who already has reports, which the
  app can't create.
- Builder questions 3, 4 and 7 are with the planner (B6). On question 4: `firstName` is now written
  in `text.ts` and `people-decisions.ts`. That's a small duplicate, like the `MessageKey` one that
  B2 removed, and the planner may want the same fix here.
- Not checked in the browser: `no_access` and `not_found` inside the form, the 23505 race, this
  page's error screen, keyboard use and narrow screens. These are for T061 (`better-interface`)
  and T063.
