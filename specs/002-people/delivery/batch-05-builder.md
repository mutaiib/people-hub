# Batch 05: builder report (002-people)

Asked for: T039 to T045 (US4, HR edits an employee). All done and ticked. Stopped there. Builder:
Sonnet 5.5. Nothing committed. Data changed during T045; `npm run db:seed` was run after.

**Read first:** question 1 is a wrong message on screen. It needs a ruling.

## 1. Tasks done

| Tasks | Who |
|---|---|
| T039, T040 `decideEdit` `[Rule]` | fresh Opus subagent |
| T041, T042 `editEmployee` `[Rule]` | fresh Opus subagent |
| T043 `getEmployeeForEdit` and `editEmployeeAction` `[Rule]` | fresh Opus subagent |
| T044 edit page and "Edit" button, T045 browser check | builder (Sonnet) |

I read the `[Rule]` diffs and ran `npm test` after each subagent. I did not edit their code.

The `speckit-git-commit` hooks were not run (only the coordinator commits).

## 2. Files changed (`git status --short`)

```text
 M app/(app)/people/[id]/page.tsx          T044
 M app/(app)/people/actions.ts             T043
 M lib/data/people-changes.test.ts         T041
 M lib/data/people-changes.ts              T042
 M lib/data/people.ts                      T043
 M lib/domain/people-decisions.test.ts     T039
 M lib/domain/people-decisions.ts          T040
 M specs/002-people/delivery/log.md        not mine: coordinator
 M specs/002-people/tasks.md               ticks only
?? app/(app)/people/[id]/edit/page.tsx     T044
```

Plus this report.

## 3. Test output

### Final

```text
npm test       Test Files  27 passed (27)
                    Tests  900 passed (900)
npm run lint   exit 0
npm run build  exit 0   (routes now include /people/[id]/edit)
```

Before this batch: 868 passed.

### Failing first

**T039 → T040:**

```text
lib/domain/people-decisions.test.ts(2,21): error TS2305: Module '"@/lib/domain/people-decisions"' has no exported member 'decideEdit'.

 FAIL  lib/domain/people-decisions.test.ts > decideEdit > lists every field error it finds, not only the first
TypeError: decideEdit is not a function
      Tests  18 failed | 9 passed (27)
```

After: 886 of 886.

**T041 → T042:**

```text
lib/data/people-changes.test.ts(3,23): error TS2305: Module '"@/lib/data/people-changes"' has no exported member 'editEmployee'.

 FAIL  lib/data/people-changes.test.ts > editEmployee > a grant for another action throws before any query
 FAIL  ... > a real change: one update employees that sets only the changed columns and updated_at, then one log insert, through one handle
 FAIL  ... > error 23505 on employees_work_email_lower_key returns email_taken, and nothing is kept
TypeError: editEmployee is not a function
      Tests  14 failed | 8 passed (22)
```

After: 900 of 900.

**T043** has no unit test in the task. The subagent checked it with a throwaway test in the
scratchpad, not in the repo: 18 of 18.

## 4. Browser checks (T045)

Local app only (`npm run dev`, now stopped), `CHROME_DEVTOOLS_AXI_SESSION=builder`, auto-connect
off. Scripted. The log was read from the database between steps.

| Check | Result | Seen |
|---|---|---|
| Sara line 11, Edit only (US4-6) | pass | no "Edit" button on her own or another profile |
| Priya line 8 (US4-1) | pass | new job title and "Changes saved."; log row holds only `job_title`, before and after, actor Priya Nair |
| Priya line 9 (US4-2) | pass | Meera lists Sara, Arjun does not; log row holds only `manager_id` |
| Priya line 10 (US4-3) | pass | Arjun is not in his own manager list |
| Priya line 11 (changing a manager's role) | pass | "8 people report to Arjun. Give them a new manager first." Nothing saved |
| Loop (US4-4) | pass | Vikram under Arjun: "This would create a reporting loop: Arjun Mehta already reports up to Vikram Rao". Nothing saved |
| Taken email (US4-5) | pass | Arjun's email in capitals on Sara: "Someone already has this work email"; typed values kept. Nothing saved |
| One log row per real edit (US4-7) | pass | each save added exactly one row with only the changed fields |
| Save with no change (US4-8) | pass | back on the profile, no notice, no log row. The form opens filled in |
| Arjun and Sara type an edit address (US4-6) | pass | "You don't have access to this", for their own and another record |
| Exited person | pass | no "Edit" button; edit address shows "Aditi Reddy has exited. Their record can't be changed.", "Back to Aditi's profile", no form |
| Unknown and badly formed id | pass | "Page not found", tab "Page not found · PeopleHub" |
| Manager no longer a valid choice | pass | see below: listed and selected; unchanged save adds no row; a title edit saves and logs only `job_title` |

Also seen: tab title "Edit Sara Khan · PeopleHub"; "Cancel" goes to the profile; each refusal puts
"Check the fields below and try again." above the form with focus.

**Data changes.**

- The four saves above.
- One edit I did not intend: my first loop test moved Sameer Pandey under Arjun. I had assumed
  Arjun reported to Sameer. That is wrong (the database shows both lines), so the move was
  valid and the app was right to save it. I redid the loop check with a real loop.
- For "manager no longer a valid choice", the app can't create that state, so I set Aditi Kumar's
  manager to Sara (an Employee) with SQL.

`npm run db:seed` after the first set, and again at the end (activity log 0).

**Not checked in the browser:** the `no_access` and `not_found` messages inside the form, the
`23505` race, the error screen on this page, keyboard-only use, narrow screens.

## 5. Questions (for the planner)

1. **Wrong name in a message.** Edit Vikram, choose Arjun as manager and the role Employee, save.
   The Role field says "7 people report to **Arjun Mehta**. Give them a new manager first." The
   seven report to Vikram. `manager_loop` and `role_has_reports` share one `names.first`, and the
   loop's value wins. The contract has no rule for both at once. Seen in the browser. Options: a
   `names` object per field, or run the role check only when there is no manager error.
2. `decideEdit` runs `checkRoleChange` on every edit, not only when the role changes. With bad
   data (an Employee who has reports), HR could not edit any of that person's fields. Keep?
3. `role_has_reports` and `exited_read_only` use the stored name, not one typed in the same save.
   Right?
4. "First name is the first word" is now written twice: `components/people/text.ts` and
   `lib/domain/people-decisions.ts`.
5. `getEmployeeForEdit` returns no name or job title for the current manager, and
   `listManagerChoices` leaves out one who is no longer valid. The edit page reads that manager
   with `employeeTarget`, `authorize('employee.view')` and `getProfile`. It stays inside the
   contract, but also reads the manager's direct reports. Add the two fields to
   `getEmployeeForEdit` instead?
6. Exited person's edit page: I show the back link, the heading "Edit <full name>" and the
   message. The contract names the message and link only. Keep the heading?
7. **A correction to batch 04, question 6.** Only the empty "Join date" field follows the browser
   ("mm/dd/yyyy"). A filled one shows Astryx's own format, "January 15, 2024", while the profile
   shows "15 January 2024". Is that still fine?

## 6. Deviations from the task text

1. **T045: I did not tick `quickstart.md`.** My role file says never to edit it.
2. **T040:** `set` has a narrower type (`EditSet`) than `Partial<EmployeeRow>`; one private
   first-name helper (question 4).
3. **T039:** one test beyond the listed cases (every field error listed).
4. **T041:** to get a real grant with a target that is not an employee, the test wraps `can()` so
   it says yes once. The real `can()` never allows that.
5. **T042:** `loadSnapshot` takes a flag so an edit does not load the template.
6. **T043:** `revalidatePath` also runs before the redirect when nothing changed
   (`contracts/routes.md`: each action calls it before it redirects).
7. **T045:** one SQL data change and one unintended valid edit, both reloaded (section 4).

## 7. Parking-lot ideas added

None.
