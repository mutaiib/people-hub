# T045 builder report: 004-onboarding, live checks

**Who**: builder (Sonnet 5.5) | **When**: 2026-12-04, about 20:50 to 21:05 IST | **Not committed.**

**Live**: https://peoplehub-w1m5.onrender.com, version a749042. Worktree `people-hub-rel` on `develop`.

**Result**: every line of quickstart section 6 passes. T045 is ticked in `tasks.md`.

Chrome through `chrome-devtools-axi`, one session, switching user. Forms were filled and clicked by
script, not by hand, so the times below are tool times. The sample data (150) was reloaded before
the walkthrough, so the numbers in section 4 apply. No page took 30 seconds. No seed took more than
10 seconds. Database reads were read-only queries.

## Quickstart section 6, line by line

| Line | Result |
|---|---|
| `/api/status` shows the new version (`a749042`, healthy) | **Pass** |
| Employee walkthrough, Kabir (SC-001) | **Pass** |
| Manager walkthrough, Arjun, with the timer (SC-001, SC-002) | **Pass** |
| HR Admin walkthrough, Priya, then the activity log (SC-001, SC-006, SC-007) | **Pass** |
| Sara's refusals and Arjun's refusals (SC-010) | **Pass** |
| The two queries in section 3 return 0 (SC-005) | **Pass** |
| Size 500, then `measure` on the live URL, warm (SC-012) | **Pass** on run 1 |
| End with `npm run db:seed` | **Pass** |
| Clock ruling: a log row's "When" and "Done at" match to the minute | **Pass** |

## Walkthrough (section 4 lines, on live)

| Line | Seen | Result |
|---|---|---|
| Kabir: Home | Three parts only; balances the same as My leave; "You have no leave requests yet.", "See all my leave"; own overdue task, linked to his checklist | Pass |
| Kabir: checklist | "63%, 5 of 8 done, 1 overdue"; done-by lines; one "Mark as done", on his own open task | Pass |
| Kabir: mark as done | "Task marked as done.", "Done by Kabir Das on 4 December 2026", "75%, 6 of 8 done" | Pass |
| Kabir: refusals | `/activity-log` and Bhavna Gupta's checklist: "You don't have access to this" | Pass |
| Sara: Home and menu | Three parts, "You have no tasks."; no Onboarding, no Activity log | Pass |
| Sara: refusals | `/onboarding`, Kabir's checklist, `/activity-log`: refused | Pass |
| Sara: apply | 1 day of Annual leave, 4 December 2026: "Request sent." | Pass |
| Arjun: Home | Five parts; "3 requests are waiting for you"; own task for Kabir Das | Pass |
| Arjun: approve from Home (SC-002) | "Request approved.", still on Home, row gone. Click to result 3.6 s; with the page load about 7 s | Pass |
| Arjun: reject | Reject page asks for a comment; went back without rejecting | Pass |
| Arjun: Off this week | Before: "Nobody on your team is off this week." After: Sara Khan, 4 December 2026; 30 November to 6 December | Pass |
| Arjun: Onboarding | Kabir only, "75%", "6 of 8 done", "None", next task, no "Manager" column | Pass |
| Arjun: checklist | One button, on the "Manager" task; marked: "Done by Arjun Mehta on 4 December 2026" | Pass |
| Arjun: profiles | "View onboarding checklist" after "View leave" on Kabir; not on Sara | Pass |
| Arjun: refusals | Bhavna Gupta's checklist and `/activity-log`: refused | Pass |
| Priya: Home | Seven parts; "6 requests are waiting for you", 5 shown, "See all 6 in Approvals"; company-wide off this week; tasks by due date; 5 onboarding | Pass |
| Priya: headcount (SC-011) | 147: Engineering 39, Sales 33, Product 29, Operations 21, Finance 19, People 6; People gives the same | Pass |
| Priya: Onboarding | Five new hires, earliest join date first, "Manager" column | Pass |
| Priya: last task | "All tasks are done. Kabir is now Active.", "Kabir has finished onboarding.", 100% | Pass |
| Priya: same task in a stale tab | "This task is already done." under the button; no log row | Pass |
| Priya: after Active | Kabir gone from Onboarding; profile Active, no checklist link | Pass |
| Priya: add under Arjun and with "No manager" | Both in Onboarding at 0%; 8 tasks each (count query); on the second, "Manager" tasks have buttons, one marked | Pass |
| Priya: exit both | "Test has left the company. Their checklist can't change.", no buttons; neither in Onboarding | Pass |
| Kabir again | No Onboarding in the menu; "You have no tasks." | Pass |
| Arjun again | Exited former report's checklist: refused. Kabir's finished checklist: no buttons | Pass |
| Meera | "Nobody on your team is onboarding right now."; `/activity-log` refused | Pass |
| Tab titles | Home, Onboarding, Activity log, "<name>'s checklist", "My checklist", "Page not found" (`/onboarding/abc`) | Pass |

## Activity log

| Check | Seen | Result |
|---|---|---|
| Order (SC-001) | Ten entries, newest first, in the order section 4 gives | Pass |
| Priya's task for Kabir | "Status: Onboarding → Active"; Kabir's own task has no "Status" line | Pass |
| Adds and edit | Adds show new values, "Manager: …", "Checklist tasks: 8"; edit: "Job title: Software Engineer → Software Engineer II" | Pass |
| No ids or code names | None found in the page text | Pass |
| Filter by Arjun (SC-007) | His two changes only; about 7 s to find the approval | Pass |
| Kind, dates, both together | "Approved leave": 1; today: all 10; yesterday: "No activity matches these filters", "Clear filters"; Arjun and task: 1 | Pass |
| Nonsense address | Full list (10 rows), no error | Pass |
| No change or remove control | Only the filter controls and "Switch user" | Pass |
| Count (SC-006) | 10 rows after the walkthrough, 11 after the job title edit: one per change saved. None for the refused click | Pass |
| Empty log | After the last reload: "No activity yet. Changes will show here as people make them." | Pass |

## Clock: "When" against "Done at"

The four "Completed an onboarding task" rows, read from the database (IST) and matching the screen:

| "When" (database clock) | "Done at" (app clock) | On screen |
|---|---|---|
| 20:50:32.543 | 20:50:32.540 | 20:50 and 20:50 |
| 20:53:10.860 | 20:53:10.859 | 20:53 and 20:53 |
| 20:54:26.524 | 20:54:26.523 | 20:54 and 20:54 |
| 20:56:20.976 | 20:56:20.975 | 20:56 and 20:56 |

## Section 3 data queries (before the reload)

Both returned 0. Each new person's task count: 8.

## Speed (SC-012)

`npm run db:seed -- --size 500`: 500 employees, 7.6 s, checksum `51bd2d5f…`. App opened once, then
`npm run measure -- --url https://peoplehub-w1m5.onrender.com` (21:00 to 21:03). No load was 2 s or
more, so there was no second run.

```
Measuring https://peoplehub-w1m5.onrender.com: 20 addresses, 6 users, 5 loads each.
Address                                                     Median   Slowest
/sign-in                                                    145 ms    603 ms
/api/status                                                 126 ms    312 ms
/                                                           293 ms    803 ms
/people                                                     202 ms    613 ms
/my-leave                                                   203 ms    598 ms
/approvals                                                  187 ms    312 ms
/leave-settings                                             138 ms    306 ms
/onboarding                                                 195 ms    736 ms
/activity-log                                               140 ms    683 ms
/assistant                                                  143 ms    615 ms
/people?q=an                                                302 ms    654 ms
/people?status=exited                                       197 ms    256 ms
/no-such-page                                               144 ms    904 ms
/people?department=a0f6259a-559a-40c0-805b-634006a1508a     411 ms    891 ms
/people/9ab8e365-b0cb-488e-a862-15b36fb46f8e                231 ms    799 ms
/my-leave?year=2027                                         203 ms    491 ms
/my-leave/apply                                             202 ms    251 ms
/people/<own id>                                            211 ms    622 ms
/people/<Sara's id>/leave                                   286 ms    345 ms
/onboarding/<Kabir's id>                                    277 ms    791 ms
PASS: every load took less than 2 seconds.
```

## Sample data put back

`npm run db:seed`: 150 employees, 20 leave requests, 0 log rows, 7.6 s, checksum `d3f20e36…`. After
it, Home shows 147 people and 5 onboarding, Kabir back at 63%. Version still `a749042`, healthy.

## Notes

- Paging (US4-10) is not a section 6 line and was not run on live.
- The empty "From" and "To" fields show the browser's `mm/dd/yyyy` hint, as already ruled.

## Screenshots

Eight, 1440x810, in `/home/joj/work/apply/fde/people-hub-media/phase-4/live/`:
`02-kabir-checklist`, `05-arjun-home`, `06-arjun-approved`, `10-priya-home`,
`13-priya-kabir-now-active`, `14-priya-already-done`, `17-priya-exited-checklist`,
`19-priya-activity-log`.
