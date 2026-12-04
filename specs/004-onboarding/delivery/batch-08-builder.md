# Batch 08: builder report (004-onboarding)

**Who**: builder (Sonnet); T042a on a fresh Opus subagent | **When**: 2026-12-04

## Result: green. Every walkthrough box passes

No product code changed after T042a. Nothing committed. The database was reloaded first and last.

## 1. Tasks

| Task | State | Ran on |
|---|---|---|
| T042a Exited new hire's task target has no manager | Done, ticked | Opus subagent, test first |
| T043 Four commands and the walkthrough | Done, ticked | builder |
| T013, T019, T028, T036 Story browser checks | Done, ticked (in the same sitting) | builder |
| T039 UI review, the browser proofs | Done, ticked. Limits in section 5 | builder |
| T042 SC-006 log count | Done, ticked | builder (a count in the browser and database; no code) |

## 2. Files changed (`git status --short`)

```
 M lib/auth/guard.test.ts                          (T042a)
 M lib/auth/guard.ts                               (T042a)
 M lib/data/employees.ts                           (T042a, one comment)
 M lib/data/onboarding-facts.ts                    (T042a)
 M specs/004-onboarding/delivery/log.md            (the coordinator's, not mine)
 M specs/004-onboarding/delivery/parking-lot.md
 M specs/004-onboarding/tasks.md                   (ticks)
?? specs/004-onboarding/delivery/batch-08-builder.md
```

Temporary changes for proofs, all put back (none shows in `git status`): a `throw` in
`_home/headcount-part.tsx`, `app/(app)/actions.ts`, and the Onboarding, checklist and Activity log
pages; `PAGE_SIZE` 3 in `lib/data/activity.ts`.

## 3. Test output

### T042a, before the code (from the Opus subagent)

```
 ❯ lib/auth/guard.test.ts (129 tests | 3 failed)
     × returns managerId null for a task of an Exited new hire who still has a manager
     × refuses Arjun onboarding.complete_task of his Exited former report's task
     × allows Priya onboarding.complete_task of the Exited new hire's manager task (the rule refuses it later, not the guard)

AssertionError: expected { kind: 'onboarding_task', …(4) } to strictly equal { kind: 'onboarding_task', …(4) }
  -   "managerId": null,
  +   "managerId": "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22",
AssertionError: expected true to be false     (refuses Arjun)
AssertionError: expected false to be true     (Priya, manager task)

 Test Files  1 failed | 46 passed | 1 skipped (48)
      Tests  3 failed | 1928 passed | 1 skipped (1932)
```

These are the three the task names: `managerId` was still Arjun's id. The other six new cases
passed already.

### The four commands (after T042a, and test, lint and build again at the end)

```
npm test          Test Files  47 passed | 1 skipped (48)
                  Tests  1931 passed | 1 skipped (1932)
npm run lint      eslint, no output
npm run build     exit 0
npm run db:check  exit 0, 17 lines PASS
```

## 4. Walkthrough: quickstart sections 3 and 4, on `npm run dev`

| Part | Boxes | Result |
|---|---|---|
| Kabir | Home three parts; balances same as My leave; requests empty text; own overdue task; checklist 63%, 5 of 8, 1 overdue; done-by lines; mark done → 75%; two refusals | Pass |
| Sara | Three parts, "You have no tasks."; menu; three typed refusals; 1 day of Annual leave on 4 December | Pass |
| Arjun | Five parts; 3 waiting; approve from Home (about 8 s, tool time included, SC-002); reject page and back; off this week before and after; own task; Onboarding (Kabir only, 75%, no Manager column); mark done; profile link on Kabir, not on Sara; two typed refusals | Pass |
| Priya | Seven parts; headcount 147: 39, 33, 29, 21, 19, 6, same as People; 5 onboarding; company-wide approvals (6, "See all 6", own not listed) and off this week; tasks by due date; mark the last task → "All tasks are done. Kabir is now Active."; gone from Onboarding; profile Active, no link; two adds (count query: 8); "No manager" checklist has Manager buttons, one marked; both exited, no buttons | Pass |
| Kabir again | No Onboarding in menu; "You have no tasks." | Pass |
| Arjun again | Exited former report: "You don't have access to this" | Pass |
| Meera | "Nobody on your team is onboarding right now." | Pass |
| Activity log | Ten entries in the expected order; Active only on Priya's task entry; adds show new values; job title edit; no ids or code names; filters by who (about 8 s, SC-007), kind, today, yesterday, who and kind; nonsense address shows the full list; no change or remove control | Pass |
| Tab titles | The three sections, "<name>'s checklist", "My checklist", "Page not found" | Pass |
| Typed requests | Two tabs → "This task is already done." in an alert; Arjun on Kabir's finished checklist: no buttons | Pass |
| Paging, empty log | Empty text after both the first and the last reload; page size 3: "Older", "Page 2", "Newer", filter kept in the address; put back to 50 | Pass |
| Section 3 | Both data queries: 0. New person's task count: 8 | Pass |
| Database (T019, T028) | One `onboarding.complete_task` row per task marked (4); only the last of Kabir's holds `employee_status`; none for the refused click; one `leave.approve` | Pass |

### SC-006 (T042)

After the walkthrough I made the other kinds: own contact details, cancel, reject, add and edit a
leave type, set days for everyone, add, change and remove a holiday.

**20 changes saved, 20 log rows, all 15 kinds.** The refused second click added none.

| Kind | Rows | Kind | Rows |
|---|---|---|---|
| `employee.create` | 2 | `leave_type.create` | 1 |
| `employee.edit` | 1 | `leave_type.edit` | 1 |
| `employee.exit` | 2 | `leave_allocation.set` | 1 |
| `employee.edit_own_contact` | 1 | `holiday.create` | 1 |
| `leave.apply` | 1 | `holiday.edit` | 1 |
| `leave.approve` | 1 | `holiday.delete` | 1 |
| `leave.reject` | 1 | `onboarding.complete_task` | 4 |
| `leave.cancel` | 1 | | |

## 5. T039: the browser proofs

| Proof | Result |
|---|---|
| One Home part fails | "Headcount by department" shows "Something went wrong" and "Try again"; the other six stay. "Try again" recovers |
| Unexpected error from "Approve" (E2) | Shows inside "Waiting for your approval"; other parts stay |
| The three "We can't load …" screens | Pass; "Try again" checked on Onboarding |
| Loading | Skeletons seen on Home, Onboarding, a checklist, Activity log |
| Keyboard and focus order | Home, a checklist and Activity log follow reading order with a visible focus ring. "Mark as done" works with Enter |
| Refusals announced | "This task is already done." and "This request is no longer pending." are in `role="alert"`; "Task marked as done." in `role="status"` |
| 320 px | No sideways page scroll; wide tables scroll inside their own box. Checked in a 320 px frame |
| Contrast, rendered | Lowest text 8.2:1 light, 5.6:1 dark. Bar and meter fill 17.2:1 light, 13.4:1 dark. The grey meter track is below 3:1 (1.5 and 1.9); the value is always text beside it |
| Headcount and meters (dataviz) | Largest first, one colour, every value as text, bars `aria-hidden` |

**Not checked**: no screen reader was used (roles and names only). The browser tool's automated
accessibility audit failed with a protocol error, so no automated WCAG audit ran. I installed
nothing in its place.

## 6. Screenshots

67 files, 1440x810, dev badge hidden, in
`/home/joj/work/apply/fde/people-hub-media/phase-4/walkthrough/`, `01-…` to `66-…` (two are `35a`
and `35b`). 57 to 64 are proof screens made with the temporary changes or a second session.

## 7. Questions

None.

## 8. Deviations from the task text

1. One sitting (as T043 says): the data was not reloaded between stories. US4-12 was checked after
   the first reload and again after the last.
2. US2-7 (two tabs) was done on Kabir's last task as Priya marked it, not after the log checks.
   Kabir's checklist has no open task later.
3. Extra reloads and changes for proofs: the "Approve" refusal was run twice (the first screenshot
   failed). The last action on the database was `npm run db:seed`: log 0, 150 employees, 5
   onboarding, 6 pending requests.
4. T039: the 320 px check used a frame, because the tool's viewport emulation did not apply.

## 9. Parking-lot ideas

Three lines added: narrow "Progress" and "Overdue" columns; focus after "Mark as done"; no
automated accessibility audit.
