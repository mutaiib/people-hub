# QA pass, module 006 (T081, with T050, T055, T065, T076)

**Date**: 5 December 2026, 12:33–13:20 IST · **Who**: QA agent (Opus) · **Build**: production
(`npm run build`, `npm start -p 3000`), rebuilt after each batch of fixes · **Browser**: Chrome via
Playwright, 1440 × 900 and 390 × 844 · **Data**: the shared demo data (owner approved; not reset,
the coordinator resets it after QA).

Screenshots are in `shots/qa/`, named `<role>-<what>-<width>.png`. Roles: `hr` (Priya Nair),
`manager` (Arjun Mehta), `employee` (Sara Khan), `newhire` (Kabir Das, and Rohan Pillai and
Neha Joshi, added by Priya during QA), `anyone` (signed out).

## Findings fixed

| # | What I saw | Fix | Check |
|---|---|---|---|
| 1 | **Apply for leave and Record leave crashed** on the production build ("Something went wrong"). The server pages called `availableByYear` from the client form file. | Moved it to `components/leave/available-by-year.ts` | Both pages open and send |
| 2 | **Every date field sent the date as words** ("29 December 2026"). The server refused it, and the form then crashed on the returned value. Every form with a date was affected: apply, record leave, add and edit employee, holidays, the Activity log filter. | `components/ui/date-field.tsx` posts `YYYY-MM-DD` from its own hidden input and ignores a value that is not a date. Test: `components/ui/date-field.test.ts` | Apply across New Year, half day, add employee, record leave, holiday add all saved |
| 3 | **Removing a holiday offered no Undo** (R-2, Story 2 check 3). T023 to T025 were never built. | [Rule] tests first (`app/(app)/leave-settings/actions.test.ts`, 5 failing, then passing). The remove lands with the name and date. The settings page uses the shared `Notice` with Undo, which posts to `undoRemoveHolidayAction`: the guard (`leave.configure`), then the existing `addHoliday` and its log row | `hr-holiday-removed-undo-offer-1440`, `hr-holiday-undone-1440` ("Holiday put back.") |
| 4 | Home's **What's changed** showed an undone approval and an undone task as done, and did not list recorded leave or leave ended early (the two known follow-ups) | [Rule] tests first (7 failing), in `lib/domain/whats-changed.ts`, `lib/data/home.ts`, `components/home/text.ts`. An undo hides the earlier line. Recorded leave shows as approved. Leave someone else ended early shows as "ended early", or as "cancelled" when it was cancelled | Arjun has no "Rohan is Active" line after the undo. Sara sees 29 to 31 Dec approved once, after an approve, an undo and a second approve. Rohan sees his recorded leave and then its cancellation |
| 5 | **Ending leave on its first day** cancels the request, but the notice said "Leave ended early". | The action reads the rule's outcome and lands with "Request cancelled."; test updated | `employee-end-early-first-day-cancelled-390` |
| 6 | **Saving contact details with nothing changed** showed no message at all (Story 2 check 1) | The page now shows "Nothing changed, so there was nothing to save." | `newhire-my-profile-nothing-changed-390` |

Each fix has one line in `log.md`.

## Story 8: controls (T050)

| Check | Role, width | Result | Screenshots |
|---|---|---|---|
| 1 My team: direct reports, working or on leave today, next leave; hidden from people with no reports | manager 1440, 390; employee | Pass. Arjun sees 10 people after QA (Rohan, the long name and Sara included; the exited Neha is not listed). Sara has no My team link, and opening `/my-team` shows "No access" | `manager-my-team-*`, `manager-my-team-after-qa-1440` |
| 2 Person fields search by part of a name | hr 390 | Pass. Typing "meer" finds Meera Iyer (and the Sameers) | `hr-person-picker-search-390` |
| 3 The app's own calendar opens; days the form refuses can't be picked | employee 1440, 390 | Pass. A calendar dialog opens (a bottom sheet on a phone). Days before the start date are disabled for the end date | `employee-calendar-open-1440`, `-390` |
| 4 Half day only when start = end; cleared otherwise | employee 1440, 390 | Pass. Offered on the same day and gone when the dates differ. A half day on 15 Dec sent by keyboard is saved as 0.5 days | `employee-apply-keyboard-before-send-1440` |
| 5 Linked controls | hr, employee | Pass. A start date after the end moves the end. "New hire or already working" appears only for a join date over 30 days ago. Picking an Employee as manager says "Neha Joshi will also become a Manager." | `hr-add-form-*` |
| 6 HR's default list holds only no-manager and own-team requests; "See all waiting requests" shows every one | hr 1440, 390; manager | Pass. Priya's default list is empty; `?show=all` shows Sara's request. Arjun's list is unchanged | `hr-approvals-*`, `hr-approvals-see-all-*`, `manager-approvals-*` |
| 7 A new hire joins the sign-in list | anyone 1440 | Pass. Rohan, the long name, Neha and Aryan appear under "People added by HR", newest first. Neha drops off after her exit | `anyone-sign-in-added-1440` |

## Story 9 (T065)

| Check | Result | Screenshots |
|---|---|---|
| 1 Reset demo data | **Not tried**: the coordinator presses it after QA, as the owner asked | none |
| 2 Sign-in says what each person can try, in the demo's order | Pass | `anyone-sign-in-added-1440` |
| 3 What's changed: last 7 days, only what the person may see | Pass after fix 4 | `*-home-whats-changed-*` |
| 4 Late joiner's days | Pass. Rohan (joined 26 Oct) gets Annual 18 × 3/12 = 4.5 and Sick 2.5. Neha (5 Dec) gets Annual 1.5 | `newhire-rohan-home-1440` |
| 6 The balance card explains its number | Pass ("Company days for the year.", the late-joiner sum, "N requests use days") | `employee-my-leave-*` |
| 7 The exit screen says first what happens | Pass | `hr-exit-after-move-1440` |
| 8 CSV of the list HR sees | Pass. `people.csv` columns are Name, Job title, Department, Manager, Status. Arjun, Sara and Rohan get 403 on `/people/export` | none |

## Story 10 (T076)

| Check | Result | Screenshots |
|---|---|---|
| 1 Approve names the dates and offers Undo, which puts the request back to waiting. My team shows each report's next leave | Pass. "Approved. Sara Khan is off 29 December 2026 to 31 December 2026." Undo gives "Approval undone. The request is waiting again." | `manager-approve-notice-undo-1440`, `manager-approve-undone-1440` |
| 2 The notice and the list say who decides | Pass ("Request sent to Arjun Mehta."; Priya's own request goes to "Vikram Rao") | `employee-apply-sent-1440` |
| 3 Balance of the dates' year; warns about short days and overlaps; names skipped holidays | Pass. "Not counted: 25 December 2026 (Christmas Day)." "You already have leave on 23 to 24 December." "Not enough days: Sara has 6 days of Casual left" | `employee-apply-overlap-holiday-390` |
| 4 The approval row says who else on the team is off | Pass. Sara's request for 14 Dec shows "Also off then: Isha Pillai (14 December 2026)" at both widths | `manager-approvals-also-off-1440`, `-390` |
| 5 Approve or reject on a person's leave page | Pass | none |
| 6 HR records leave (reason required, approved at once) or cancels; both logged | Pass. A Casual request over the balance is refused. Both rows show in the Activity log | `hr-record-leave-*`, `hr-activity-about-sara-390` |
| 7 Move all reports, then exit | Pass. "Neha's team has a new manager. You can now exit Neha." Then she exits | `hr-exit-with-reports-1440`, `hr-exit-after-move-1440`, `hr-exited-profile-1440` |
| 8 A join date over 30 days ago asks new hire or already working | Pass, both ways. Sending without a choice says "Choose new hire or already working here." Already working → Active, lands on the profile. New hire → checklist with every task overdue | `hr-add-no-start-choice-390`, `hr-add-landed-rohan-390` |
| 9 The manager field searches all active people; an Employee becomes a manager | Pass | `hr-add-form-anantharamakrishnan-1440` |
| 10 Contact task → My profile; policy task → assistant; My profile for everyone; a stalled checklist says who must act | Pass ("Waiting for Arjun Mehta" on Onboarding) | `newhire-checklist-1440`, `hr-onboarding-stalled-390` |
| 11 Activity log filter by person; the profile links to its history | Pass ("See history" → `?about=`) | `hr-activity-about-sara-390` |
| 12 Assistant links under the answer | Pass. "You have 9 days of annual leave left for 2026." is followed by the links Apply for leave and My leave | `employee-assistant-links-390` |
| 13 End early: from today on back, taken days stay; on the first day the request is cancelled; fully ended leave can't change | Pass (after fix 5). Leave from 1 to 10 Dec becomes 1 to 4 Dec (4 days). Leave starting today is cancelled and gives back 3 days. Ended leave says "This leave has already ended, so it can't change." Leave that has not started says "Cancel it instead." | `employee-end-early-*` |
| 14 Optional approval note, which Sara sees | Pass ("Approved by Arjun Mehta: Enjoy the half day.") | `manager-approve-with-note-1440`, `employee-my-leave-approval-note-390` |
| 15 The contact task has no tick and is done by saving the contact form | Pass. Rohan has one tick only (the policy task). Saving his phone and emergency contact gives "Contact details saved. Your onboarding task for them is done." | `newhire-my-profile-contact-saved-390` |
| 16 Undo on a task marked done; Active goes back to Onboarding | Pass for the new hire, HR and the manager. The last of 8 tasks gives "All tasks are done. Rohan is now Active." Undo gives "Task reopened. Rohan is Onboarding again." | `*-task-done-undo-offer-1440`, `*-task-undone-1440` |
| 17 My profile: own details, phone and emergency contact edited there | Pass | `*-my-profile-*` |
| 18 29 Dec to 2 Jan is saved as two requests, one per year | Pass. The form says "This will be sent as 2 requests, one for each year: 3 days in 2026 and 1 day in 2027." Two rows wait for Arjun | `employee-apply-new-year-*`, `manager-approvals-waiting-1440` |

## Edge cases tried

| Case | Result |
|---|---|
| Two people act on one request: Arjun approves while Priya's "see all" page is open, then Priya approves | Pass. Priya sees "This request is no longer pending." (`hr-approve-same-request-twice-1440`) |
| Double submit (double click on Send or Mark as done) | Pass. The button is disabled while it sends, and only one request is saved |
| Browser back after a submit | Pass. Back from My leave after applying goes to Home, not to a resent form. Back after approving shows Approvals with no notice. Back to an end-early page that already ran says the leave can't change |
| Each page opened by URL as the wrong role (21 as Sara, 11 as Arjun, 8 as the new hire, 5 as Priya) | Pass. Every one shows "You don't have access to this" or "Page not found", or 403 for the CSV. None shows data |
| HR acting on herself | Pass. Record leave for herself: no access. Approving her own request: it is not on her list. Her own request goes to her manager. Exiting herself: see owner question 1 |
| Exited person | Pass. Off the sign-in list. Her old manager can't open her checklist. HR's exit screen says what happens |
| Weekends only (12–13 Dec) | Pass. "These dates have no working days. Choose other dates." |
| Past date, today, next-year dates | Past dates in this year can be picked and sent (the rule allows it). Today works (recorded leave). 30 Dec 2027 can be picked (next year). Dates in the year after next can't be picked |
| Leave across New Year; 1 Jan 2027 is not a holiday in the data | Pass (Story 10 check 18) |
| Onboarding: all 8 tasks to Active, then undo the last | Pass (Story 10 check 16) |
| Add someone who joined 40 days ago, both ways | Pass (Story 10 check 8) |
| Long name (52 letters) | Pass. Nothing scrolls sideways at 390 on the sign-in list, the profile, People, My team or Home (`newhire-long-name-*`) |
| Keyboard only: apply for leave | Pass. Focus order is skip link, menu, Back, Leave type, calendar button, Start date, calendar button, End date, Half day, Reason, Send. Sent with Enter |
| Nothing scrolls sideways at 390 | Pass on all 31 pages toured, for every role |
| Empty states | Pass. "No requests are waiting for you…", "You have no tasks…", "Nothing new in the last 7 days…" |

## Owner questions (rule changes, not built)

1. **Can HR exit herself?** `can()` lets an HR Admin exit anyone, herself included, once her reports
   have moved. If Priya is the only HR Admin, the company then has no HR Admin. Should the rule
   refuse exiting yourself?
2. **Can a new hire be made someone's manager?** Picking Neha, who joined today and is still
   onboarding, as a manager made her a Manager. Her Home then put "Waiting for your approval"
   first, not "Open my first task". The rule allows this today. Should a person who is Onboarding
   be refused as a manager?
3. **Leave in the past.** Sara can apply for leave earlier this year (for example 2 November). The
   rule allows it, and the form follows the rule. Is that wanted for employees, or only for HR's
   "Record leave"?

## Not tried

- Reset demo data (Story 9 check 1): left for the coordinator.
- Undo an approval after the leave has started (refused by the rule): there was no such leave.
- A full keyboard-only pass of every main flow. Only apply for leave was tried by keyboard;
  approve, add employee and mark as done were tried with the mouse.
- A WCAG contrast audit: the look is being redone in `../people-hub-look`.

## Note for the look branch

`components/ui/date-field.tsx` now renders one native `<input type="hidden">`, the only way the
date posts as `YYYY-MM-DD`. If the look branch bans native elements, allow this one when it merges.

## Scope freeze (coordinator, about 13:16 IST)

The owner froze scope for the 3 PM submission. Fixes 1, 2, 4 and 5 repair broken behaviour. Fix 3
(holiday Undo) builds a check the spec already had (R-2, T023 to T025), which was missing. Fix 6 adds
one notice line. Both were done before the freeze. The coordinator may keep them or revert them:
fix 3 is the files `app/(app)/leave-settings/{actions.ts,actions.test.ts,page.tsx}` and the
`SETTINGS_NOTICES` and `SETTINGS_TEXT.undo` lines. Fix 6 is `contact_unchanged` in
`components/people/text.ts`, `app/(app)/people/actions.ts` and `app/(app)/my-profile/page.tsx`.

## Final checks (13:20 IST)

`npx vitest run`: 3129 passed, 1 skipped. `npm run lint`, `npx tsc --noEmit` and `npm run build`
are clean. The server on port 3000 is stopped.
