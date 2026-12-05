# Workflow review: gaps by role and screen

Date: 5 December 2026. Reviewer: read-only agent (Opus). Nothing in the code, spec or plan was changed.

**How I checked.** I read the routes in `app/(app)/`, the parts in `components/`, and the rules and
data in `lib/domain/` and `lib/data/`. I looked at every screenshot in `shots/before/` and `shots/pilot/`.
I checked each point against PRD §2 (personas, goals), §4, §5, §6 and the §9 five-minute demo.

**Left out on purpose** (already decided or being fixed): My team, person pickers, the app's own
calendar, half day tied to the dates, HR and manager both approving, added people on the sign-in
list, per-person days, late-joiner days, and all of spec Story 9 (reset, sign-in guide, What's
changed, card breakdown, exit-screen explanation, CSV).

**Ranking.** First by harm to the five-minute demo, then by harm to someone's first use.

**PRD fit labels.**
- *Fits as is*: the PRD line is already there and no rule changes. A 006 spec line may be needed
  because what users see changes.
- *Spec change*: fits the PRD, but changes a rule a past module set, so 006's R-1 must allow it.
- *PRD change*: new scope. Add a red line first.

## Summary

| # | What goes wrong | Who | PRD fit |
|---|---|---|---|
| 1 | After approving, Arjun can't see Sara "on leave" unless the dates are this week | Manager | Fits (§9, LV-5, §5); one part needs a DA-1 change |
| 2 | Assistant answers end in plain text: no link to apply, no named HR person | Employee | Fits (AI-3, §2) |
| 3 | New hire's "Add your phone number" task has no link; nobody has a "My profile" | New hire, everyone | Fits (ER-3, OB-3) |
| 4 | New hire's "Read the leave policy" task: nowhere to read it; staff can't see holidays | New hire, employee | Link fits (OB-1); a page is a PRD change |
| 5 | Sara isn't told who will decide her request | Employee | Fits (LV-5, §2) |
| 6 | Apply form shows this year's balance for next year's dates, and warns only after Send | Employee | Fits (LV-2, LV-4) |
| 7 | Approver can't see who else on the team is off on those dates | Manager | Fits (LV-5, §2 persona, §5) |
| 8 | A pending request on a person's leave page has no Approve or Reject | Manager, HR | Fits (LV-5) |
| 9 | Activity log can't show "everything that happened to Sara" | HR | Fits (DA-2) |
| 10 | Onboarding can stall forever; "overdue" shows but nobody can act | HR, manager | PRD change (§5) |
| 11 | Every person HR adds becomes a new hire with a checklist, even long-time staff | HR | PRD change (OB-1) |
| 12 | Exit blocked by direct reports, with no way to move them from there | HR | List fits (ER-4); bulk move is a spec change |
| 13 | The manager picker hides the person HR wants; HR loses the form to fix it | HR | Spec change (ER-1) |
| 14 | HR can't record or correct anyone else's leave | HR | PRD change (§5) |
| 15 | An approval can't be taken back | Manager, HR | PRD change (LV-5) |

## Findings

### 1. Demo step 2 can't show "Sara on leave"

- **What the user hits.** Arjun approves Sara's 2 days. The notice says only "Request approved."
  Nothing then shows Sara as off. "Off this week" covers only Monday to Sunday of the current week.
  My team shows only today. Sara's sample request is for 23–24 December, and today is Saturday
  5 December, so this week is almost over.
- **Where.** `/` Home: `app/(app)/_home/off-week-part.tsx`, `lib/data/home.ts` (`listOffThisWeek`).
  `/my-team`: `components/people/team-list.tsx`. The notice: `app/(app)/actions.ts` redirect, and
  `APPROVALS_NOTICES` in `components/leave/text.ts`.
- **Why it matters.** The last beat of demo step 2 fails on most days. A manager's real question is
  "who is off soon", not "who is off in the four days left this week".
- **Fix.** (a) The notice names the person and dates: "Approved. Sara Khan is off 23–24 December."
  (b) My team gets a "Next leave" column (approved leave of direct reports). (c) The demo script has
  Sara apply for days inside the demo week. (d) Optional: "Off this week" also shows next week, or
  rolls forward from Friday.
- **PRD fit.** (a) fits §2 ("says what happened") and LV-5. (b) fits §5 (managers see direct
  reports' leave history). (c) is the script. (d) changes DA-1's "this week": PRD change.

### 2. Assistant answers dead-end

- **What the user hits.** Sara asks how many annual days she has and gets the number. There is no
  "Apply for leave" next to it, so she goes back to the menu. Other answers say "use My leave",
  "use Approvals" or "Please ask the HR team" as plain text. No link, and no name for HR.
- **Where.** `/assistant`: `components/assistant/ask-panel.tsx`, fixed replies in
  `components/assistant/text.ts`.
- **Why it matters.** Demo step 1 is "ask, then apply". The hand-off is the weakest moment.
  AI-3 says the assistant points to HR, but the person can't tell who HR is.
- **Fix.** Put next-step links below the answer, not inside it: after a balance answer, "Apply for
  leave"; after "can't change anything", a link to My leave or Approvals; after "ask HR", "Ask HR:
  Priya Nair" linking to her profile (or to People filtered to the People department).
- **PRD fit.** Fits AI-3 and §2. Keep the links outside the model's answer: the 006 spec leaves the
  assistant's answers, tools and prompt alone, so no eval run is needed.

### 3. The new hire can't reach their own contact form

- **What the user hits.** Kabir's first task is "Add your phone number and emergency contact". The
  checklist offers only "Mark as done", with no link to the form. The menu has no "My profile".
  The only way in is People, search your own name, open your profile, then "Edit my contact
  details". So he is likely to mark it done without adding anything. Sara has the same problem when
  her phone number changes.
- **Where.** `/onboarding` and `/onboarding/[id]`: `app/(app)/onboarding/page.tsx`,
  `components/onboarding/checklist.tsx`. Menu: `lib/domain/sections.ts`,
  `components/shell/person-badge.tsx`. Form: `/people/[id]/contact`.
- **Why it matters.** The new hire's first day is now a demo beat (§5 red line of 5 December). This
  is the task he sees as "Overdue" on Home.
- **Fix.** Link that task's title to `/people/{me}/contact`. Make the name and role at the foot of
  the menu a link to the person's own profile ("My profile").
- **PRD fit.** Fits ER-3 and OB-3. Links only. Ticking the task when the contact is saved would be
  a rule change, so leave it out.

### 4. "Read the leave policy", with nowhere to read it

- **What the user hits.** The new hire's checklist says "Read the leave policy". No screen shows the
  policy; only the assistant can quote it, one question at a time. Employees also can't see the
  year's holidays. Only HR sees them, in Leave settings. So Sara plans leave without knowing that
  26 January is a holiday.
- **Where.** Template: `lib/seed/generate.ts` line 190. The policy is read only in
  `lib/data/assistant.ts`. Holidays are listed only at `/leave-settings`.
- **Why it matters.** The task can be ticked but not done. Planning leave without the holiday list
  means guessing.
- **Fix.** Quick: link the task to `/assistant`, with a policy example question ready to ask.
  Full: a read-only "Leave policy and holidays" section on My leave, showing the policy text and
  this year's holidays.
- **PRD fit.** The link fits OB-1 and AI-1. A policy and holiday page is a new screen: small PRD
  change. The data already exists (`policy_documents`, `holidays`).

### 5. Sara isn't told who will decide her request

- **What the user hits.** After "Send request", the notice says "Request sent." While the request
  waits, its Decision cell is blank. Nothing says it went to Arjun, or to HR if she has no manager.
- **Where.** `/my-leave` and Home: `components/leave/request-table.tsx` (`decisionText`),
  `MY_LEAVE_NOTICES` in `components/leave/text.ts`, `app/(app)/my-leave/actions.ts`.
- **Why it matters.** The MVP has no notifications, so the employee has to know whom to chase. §2
  says every action says what happened.
- **Fix.** Notice: "Request sent to Arjun Mehta." Waiting rows: "Waiting for Arjun Mehta" (or
  "Waiting for HR"). On the apply form, under the button: "Arjun Mehta will decide."
- **PRD fit.** Fits LV-5 and §2. Add a spec line, because what users see changes.

### 6. The apply form shows the wrong year's balance, and warns too late

- **What the user hits.** The leave type list reads "Annual (16 days available)" for this year, even
  when the dates picked are next year. It is December, so most leave asked for now falls in January.
  The count says "uses 2 working days" but not what will be left. Not enough days and an overlap
  show up only after Send. The count doesn't say which holiday it skipped.
- **Where.** `/my-leave/apply`: `app/(app)/my-leave/apply/page.tsx` (calls
  `getApplyChoices(grant, yearOf(today))`), `components/leave/apply-form.tsx`, `typeOption` in
  `components/leave/text.ts`.
- **Why it matters.** Sara's first request can show a number from the wrong year, and then be
  refused with a number she never saw.
- **Fix.** Load both years' balances and show the one for the start date's year. Under the count,
  say "You'll have 14 Annual days left in 2027", or "You have 1 day left" before Send. Name skipped
  holidays: "26 January (Republic Day) is not counted."
- **PRD fit.** Fits LV-2, LV-3 and LV-4. The server still makes the final check.

### 7. The approver can't see who else is off

- **What the user hits.** Arjun sees name, type, dates, days, available and reason. He can't see
  that someone else on his team is off on the same days. My team shows only today.
- **Where.** `/approvals` and Home: `components/leave/approvals-table.tsx`,
  `app/(app)/_home/approvals-part.tsx`, `lib/data/leave.ts` (`listPendingForApprover`).
- **Why it matters.** "Will my team be covered?" is the question behind every approval. Arjun's
  need in §2 is "approve leave fast, see who is off".
- **Fix.** One line under each row: "Also off then: Isha Pillai (23 Dec)". Use the approved and
  waiting leave of the same manager's reports.
- **PRD fit.** Fits LV-5 and the §2 persona. It uses only leave the manager may already see (§5,
  direct reports). It is a line, not the team calendar left for after the MVP.

### 8. A waiting request on a person's leave page has no Approve or Reject

- **What the user hits.** Arjun opens Sara's profile, then "View leave". Her request shows
  "Pending", with nothing to press. He has to go back to Approvals and find it again.
- **Where.** `/people/[id]/leave`: `app/(app)/people/[id]/leave/page.tsx` (`RequestTable` with no
  actions).
- **Why it matters.** The screen shows the fact without the next step. Managers often reach a request
  from the person, not from the list.
- **Fix.** When the viewer may approve that request, show Approve and Reject on waiting rows, as on
  Approvals. The profile can say "1 request is waiting for you".
- **PRD fit.** Fits LV-5. Same permission check as Approvals.

### 9. The Activity log can't answer "what happened to Sara?"

- **What the user hits.** The filters are who did it, kind of change, and dates. There is no filter
  for who the change is about. The About column is not a link. A profile has no link to its history.
- **Where.** `/activity-log`: `components/activity/log-filters.tsx`,
  `components/activity/log-table.tsx`, `lib/data/activity.ts`.
- **Why it matters.** "Audit changes" is Priya's need in §2. Her usual question is about one person
  or one request, not about one actor. Demo step 3 also says the log "shows every step above". The
  assistant question is not a change and won't be there, so the script should say "every change".
- **Fix.** Add an "About" person filter. Link About to the profile. On HR's view of a profile, add
  "See history", which opens the log filtered to that person.
- **PRD fit.** Fits DA-2 ("HR can filter the log").

### 10. Onboarding can stall forever

- **What the user hits.** Only the new hire can mark a new-hire task done. If Kabir never adds his
  phone, his checklist stays at 7 of 8 and he stays "Onboarding" for good. HR and Arjun see
  "1 overdue", with no action on the row.
- **Where.** `lib/domain/permissions.ts` (`canCompleteTask`). `/onboarding`:
  `components/onboarding/new-hires-table.tsx`. `/onboarding/[id]`.
- **Why it matters.** OB-2 shows overdue tasks so that someone acts. Today nobody can. The status
  also feeds the directory filter and headcount.
- **Fix.** Now, in scope: the overdue row says who must act: "Waiting for Kabir to add his phone
  number." Later: HR may mark any task done "for" the owner, with a required note, logged.
- **PRD fit.** The wording fits OB-2. Marking done for someone else changes the §5 table: PRD change.

### 11. Everyone HR adds becomes a new hire

- **What the user hits.** Add employee always sets the status to Onboarding and makes the 8-task
  checklist, with due dates counted from the join date. Add someone who joined in 2022 (for example,
  while moving the spreadsheet in) and they get 8 overdue tasks. They stay Onboarding until their
  own tasks are done (see 10).
- **Where.** `/people/new`: `components/people/employee-form.tsx` ("New employees start as
  Onboarding."), `lib/data/people-changes.ts`.
- **Why it matters.** Loading current staff is HR's first real job (§2, "Records"). Anyone trying
  the MVP with a past join date sees the overdue list fill up at once.
- **Fix.** When the join date is more than 30 days ago, ask: "New hire, or already working here?"
  "Already working here" adds the person as Active with no checklist. The simplest alternative is to
  refuse old join dates with a clear message.
- **PRD fit.** OB-1 says every add creates a checklist, so this is a PRD change.

### 12. Exit is blocked by direct reports, with no way forward

- **What the user hits.** Exit Arjun: "8 people report to Arjun. Give them a new manager first." The
  message names nobody and links nowhere. HR has to open each report's Edit, one at a time, and then
  come back.
- **Where.** `/people/[id]/exit`: `app/(app)/people/[id]/exit/page.tsx`, `hasReports` in
  `components/people/text.ts`.
- **Why it matters.** It is a dead end on a sensitive task. Story 9 check 7 covers what happens to
  leave and tasks on exit, not this.
- **Fix.** List the reports, each with a link to its Edit page. Better: "Move all 8 to
  [person picker]", one logged change per person, then go on to the exit.
- **PRD fit.** The list fits ER-4. The move-all is a new write (one transaction, logged): spec
  change, and a [Rule] task.

### 13. The manager picker hides the person HR wants

- **What the user hits.** Only managers and HR admins are listed. The hint says "change their role
  first". To make Sara the lead of a new hire, Priya must leave a half-filled Add form, edit Sara's
  role, and start the form again.
- **Where.** `/people/new` and `/people/[id]/edit`: `components/people/employee-form.tsx`. The rule
  is `manager_not_allowed` in `lib/domain/reporting.ts`.
- **Why it matters.** Making a new team lead while adding their first report is common. What she
  typed is lost.
- **Fix.** Search all active people. If an Employee is picked, say "Sara Khan will also become a
  Manager", and save both changes in one transaction, each logged.
- **PRD fit.** Fits ER-1. It changes a rule from module 002, so it needs a spec change and a
  [Rule] task. No PRD change.

### 14. HR can't record or correct anyone else's leave

- **What the user hits.** Only the person can apply for or cancel their own leave. If Sara calls in
  sick and can't sign in, nobody can record it. If she comes back a day early, nobody can shorten
  her approved leave, so the days stay used. HR's only lever is to change her days (Story 9).
- **Where.** `lib/domain/permissions.ts` (`leave.apply` and `leave.cancel` are self only), and the
  §5 table.
- **Why it matters.** §2 names "errors reach payroll" as a core problem. Without this, HR keeps a
  side spreadsheet again.
- **Fix.** On a person's leave page, HR gets "Record leave for Sara" (approved at once, reason
  required, logged), and "Cancel" or "Shorten" on any request, logged.
- **PRD fit.** PRD change to §5 ("Apply for and cancel own leave" becomes "all" for HR).

### 15. An approval can't be taken back

- **What the user hits.** Approve is one click on Home, by design, on rows that sit close together
  (and closer on a phone). There is no undo. A wrong click can be fixed only by the employee
  cancelling and applying again.
- **Where.** `components/leave/approve-button.tsx`, `app/(app)/actions.ts`,
  `app/(app)/approvals/actions.ts`.
- **Why it matters.** §6 says a reversible action can be undone. One click with no way back is the
  riskiest control on the manager's main screen.
- **Fix.** "Undo" on the "Request approved" notice. It puts the request back to waiting, while the
  leave has not started, and logs both steps.
- **PRD fit.** PRD change to LV-5 (an approver may undo an approval). It is a new status change, so
  it needs a [Rule] task.
