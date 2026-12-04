# Quickstart: Leave (Phase 3)

How to check every acceptance scenario in the spec. Scenario numbers such as "US3-2" mean User
Story 3, scenario 2. Setup is the same as `specs/001-foundation/quickstart.md` sections 1 and 3.

## 1. Before you start

1. Phases 1 and 2 are built and their checks pass.
2. `npm run db:seed` gives a clean sample company. Run it again whenever a step says "reload".
   It takes under 2 minutes. If it runs longer than 3, stop it with Ctrl+C: it is waiting behind
   an open query, and the live site waits too (002 quickstart, section 1).
3. There is one database. It also serves the live site. Everything you do here shows there until
   you reload. "The database" below always means this one.
4. From the laptop every query takes about 240 to 400 ms, so a page can take a few seconds. If a
   page does not finish in 30 seconds, stop and report; change no code. A query that hangs shows
   the error screen after 10 seconds (002 T069).

## 2. Check the rules (no browser needed)

| Command | It passes when | Covers |
|---|---|---|
| `npm test` | Type checking passes and every test is green | FR-042, FR-043, FR-048, SC-005, SC-006, US2-5 to US2-10, US3-9 to US3-12, US4-3, US4-4 |
| `npm run lint` | No errors | Only `lib/data/` reaches the database (the race test is in `lib/data/` for this reason) |
| `npm run build` | The build succeeds | No server-only code in the browser bundle |
| `npm run db:check` | Every line says PASS, including the three "made later" lines | Nine tables, no balance column (FR-004). No Data API role, and not PUBLIC, can run a function in `public`, now or later (`contracts/database.md`) |

## 3. Two approvals at once (real database)

`npm run test:race` runs `lib/data/approval-race.db.test.ts` against the database, then reloads
the sample data. It runs only when someone asks for it. `npm test` skips the file. From the
laptop it takes about 10 to 15 minutes, so the test sets its own time limit (30 minutes); Vitest's
usual 5 seconds would stop it. If a round fails with a query time-out, stop and report; do not
raise the 10-second limit. The test:

1. stops with "Run npm run db:seed first" if a leave type named "ZZ race test" already exists;
2. picks one Active person who is not a sign-in user and one HR Admin from the sample data
   (amendment C2: the HR Admin is the first one on the sign-in list; the person is any Active
   person who is not on that list);
3. adds one leave type "ZZ race test", switched off, with no days per year, and gives that person
   an allocation of 1 day for this year (amendment C2: the type's code comes from `makeCode`,
   so `zz_race_test`; it is unpaid; its sort order is the highest existing + 1);
4. inserts two Pending one-day requests of that type for that person, on two different working
   days this year;
5. calls `approveLeave` for both at the same moment (`Promise.all` of the two calls: two
   transactions on two connections), with real grants for the HR Admin, made once before the
   rounds by `leaveRequestTarget()` and `authorize('leave.approve', target)` with only the
   session mocked (`contracts/changes.md` §2, "Race test");
6. checks that exactly one is Approved and the other was refused with `approve_over_balance`;
7. sets both requests back to Pending and repeats, 100 times in all.

It passes when all 100 rounds give exactly one approval (SC-007, US3-11).

The test deletes nothing. It never deletes or changes an `activity_log` row: the 100 rows that
`approveLeave` wrote stay, as do the test's leave type, allocation and two requests. The command
then runs `npm run db:seed`, whether the test passed or failed, and that reload puts the sample
company back.

## 4. Walkthrough

Run `npm run dev` and open http://localhost:3000. Tick each line. Dates below assume the sample
data was loaded today.

### Sara, Employee

- [ ] Sign in as Sara. Open My leave. You see one card each for Annual, Sick, Casual and Unpaid,
      with Allocated, Used, Pending and Available. Unpaid says "No limit". (US1-1, US1-3)
- [ ] The Annual card shows Allocated 18, and Pending equals the working days of her sample
      request. Available equals Allocated minus Used minus Pending on every card. (US1-2)
- [ ] "My requests" lists her sample request with its dates, days and the status Pending. (US1-5)
- [ ] Choose next year. The heading says "Balances for <next year>" and the cards show next year's
      numbers. (US1-6)
- [ ] The menu has no Approvals and no Leave settings. Type `/approvals`, `/leave-settings`,
      `/leave-settings/types/new` and `/leave-settings/allocations`. Each shows "You don't have
      access to this". (US3-13, US6-8, SC-010)
- [ ] Choose "Apply for leave". Pick Annual, a Thursday and the next Monday. You see "This
      request uses 3 working days" before you send it. (US2-1, SC-004)
- [ ] Pick dates across a holiday on a weekday (Leave settings lists them; ask Priya's screen).
      The count leaves that day out. (US2-2)
- [ ] Pick one working day and tick "Half day". The count is 0.5. (US2-3)
- [ ] Pick a Saturday and the Sunday after it. You see "These dates have no working days. Choose
      other dates." Send it anyway: nothing is saved and the message shows by the field. (US2-7)
- [ ] Tick "Half day" with two different dates and send. You see "A half day must start and end
      on the same day." The other fields keep what you chose. (US2-9, FR-055)
- [ ] Put the end date before the start date and send. You see "The end date can't be before the
      start date." (US2-10)
- [ ] Pick 30 December this year to 4 January next year and send. You see "Leave can't cross into
      a new year. Make one request for each year." (Edge: across New Year)
- [ ] Apply for dates that share a day with her sample request. You see "You already have leave
      on <dates>. Choose other dates." (US2-5)
- [ ] Apply for more Casual days than she has available (7 working days). You see "You have 6
      Casual days available. This request needs 7." (US2-6)
- [ ] Apply for 2 working Annual days that are free, at least a week away. Time it: under 1
      minute. You see "Request sent.", the request as Pending, and the Annual card with Pending up
      by 2 and Available down by 2. (US2-4, FR-015, SC-004)
- [ ] Apply for one working day in January next year. You land on next year's cards, and Pending
      there is up by 1. This year's cards did not change. (Edge: which year a request uses)
- [ ] Apply for 2 Sick days last week. It is saved as Pending. (Clarifications, Q3)
- [ ] Choose "Cancel request" beside the January request, then "Cancel request" again. You see
      "Request cancelled.", the status Cancelled, and the days back in Available. (US4-1)
- [ ] A Rejected or Cancelled request has no "Cancel request" link. (US4-4)
- [ ] Open Arjun's profile. There is no "View leave" link. Type `/people/<Arjun's id>/leave`. You
      see "You don't have access to this". (US5-4)
- [ ] Open your own profile. "View leave" opens My leave. (US5-1)
- [ ] Type `/approvals/<any request id>/reject` and `/my-leave/requests/<a request id of someone
      else>/cancel`. Each shows "You don't have access to this". Type
      `/my-leave/requests/not-an-id/cancel`. You see "Page not found". (US4-5, SC-010, SC-012)

### Arjun, Manager

- [ ] Sign in as Arjun. Open Approvals. You see Sara's requests and those of his other direct
      reports, oldest first, each with Employee, Leave type, Dates, Days, Available and Reason.
      There is no Manager column. His own sample request is not in the list. (US3-1, US3-7)
- [ ] Time this: from Approvals, choose "Approve" beside Sara's 2-day Annual request. Under 30
      seconds, with no second step. You see "Request approved." and the row is gone. (US3-3,
      SC-003)
- [ ] Choose "Reject" beside another of Sara's requests. Send with no comment. You see "Enter a
      comment to say why you are rejecting this request." (US3-5)
- [ ] Type a comment and choose "Reject request". You see "Request rejected." (US3-6)
- [ ] Open your own profile. Choose Sara, then "View leave". You see her cards and requests, with
      no "Apply for leave" and no "Cancel request". Her approved request shows "Approved by Arjun
      Mehta"; the rejected one shows your comment. (US5-1, US5-5, US3-4)
- [ ] Open the profile of someone outside your team. There is no "View leave" link, and
      `/people/<their id>/leave` shows "You don't have access to this". Do the same for a person
      who reports to one of your reports, if there is one. (US5-2)
- [ ] The menu has no Leave settings. `/leave-settings` shows "You don't have access to this".
      (US6-8)
- [ ] Apply for one day of leave for yourself. Open Approvals: it is not there. (US3-7)
- [ ] Find an Exited person whose manager was Arjun (People, status Exited; or as Priya, exit one
      of his reports who has no reports, and reload afterwards). As Arjun, their profile has no
      "View leave" link and `/people/<their id>/leave` shows "You don't have access to this". As
      Priya, the link is there and opens. (US5-2, US5-3; 002 amendment B3)

### Sara again

- [ ] Sign in as Sara. Her approved request shows Approved, "Approved by Arjun Mehta", and its
      days are in Used, not Pending. The rejected request shows the comment, and its days are back
      in Available. (US3-4, US3-6)
- [ ] Cancel the approved request (it starts later than today). The days go from Used back to
      Available. (US4-2)

### Priya, HR Admin

- [ ] Sign in as Priya. Open Approvals. You see every Pending request in the company except your
      own, with a Manager column. Vikram's row, if he has one, says "No manager". (US3-2, US3-8)
- [ ] Sign in as Vikram and apply for one day. Sign in as Meera: Approvals does not show it. Sign
      in as Priya: it is there. Approve it. (US3-8)
- [ ] As Priya, apply for one day for yourself. It is not in your Approvals. The other HR Admin
      is not on the sign-in list, so `npm test` proves the rest: nobody approves their own
      request, and another HR Admin can. (US3-9)
- [ ] Open anyone's profile, an Exited person's too. "View leave" opens their leave. (US5-3)
- [ ] Open Leave settings. You see four leave types with Name, Days per year, Paid and Status,
      and this year's holidays in date order. Switch to next year. (US6-1, US7-1)
- [ ] Choose "Add leave type". Send the empty form: "Enter a name" and "Choose paid or unpaid"
      show. Enter "Annual": "There is already a leave type with this name." (US6-4)
- [ ] Add "Study leave", 5 days, Paid. You see "Leave type added." Sign in as Sara: a Study leave
      card shows Allocated 5. (US6-2)
- [ ] Add "Volunteer day" with days per year empty. Its row says "No limit". (US6-3)
- [ ] Edit Study leave: untick "Active" and save. As Sara, the apply form no longer lists it.
      (US6-5)
- [ ] Choose "Set days for everyone": Annual, next year, 20. You see "Days set for everyone." As
      Sara, next year's Annual card shows Allocated 20. (US6-6)
- [ ] Set Casual for this year to 0. As a person who has used Casual days this year, the Casual
      card shows Available below zero, and applying for Casual is refused. Set it back to 6.
      (US6-7, Clarifications Q4)
- [ ] Add a person in People. Sign in is not possible for them, so open their profile as Priya
      and choose "View leave": each card shows the leave type's days per year. (US1-7)
- [ ] Add a holiday on a weekday next month, "Founders' day". You see "Holiday added." Add another
      on the same date: "There is already a holiday on this date." (US7-2, US7-3)
- [ ] As Sara, open the apply form for dates across that day. The count leaves it out. (US7-5)
- [ ] Give Sara an approved request across that weekday first (apply as Sara, approve as Arjun),
      then add the holiday. Her request counts one day fewer and Used drops by 1. (US7-6)
- [ ] Edit the holiday's name, then remove it. You see "Changes saved.", then "Holiday removed."
      (US7-4)

### Leave that has started (the database)

- [ ] Give Sara approved leave that starts today:
      `insert into leave_requests (id, employee_id, leave_type_id, start_date, end_date, status,
      decided_by, decided_at) select gen_random_uuid(), '<Sara's id>', id,
      (now() at time zone 'Asia/Kolkata')::date, (now() at time zone 'Asia/Kolkata')::date,
      'approved', '<Arjun's id>', now() from leave_types where code = 'casual';`
      (Use the value of `COMPANY_TIME_ZONE` if it is not `Asia/Kolkata`. The app's "today" is
      the company's date, not the database's; 002 amendment B3, Q2.)
      As Sara, that request has no "Cancel request" link. Type its cancel address: you see "You
      can't cancel leave that has already started." and no button. (US4-3)
- [ ] As Arjun, open your own profile. Sara shows "On leave". (SC-001)

### A decision that comes too late

- [ ] As Sara, apply for one day. As Arjun, open the reject page for it in one tab. As Sara, cancel
      it. In Arjun's tab, send the rejection. You see "This request is no longer pending."
      (US3-12)
- [ ] As Sara, apply for 2 Casual days. As Priya, set Casual for this year to 1. As Arjun, choose
      "Approve". The row shows "Sara has … of Casual left for <year>. This request needs 2 days."
      Set Casual back to 6. (US3-10)

### The log (the database)

- [ ] Note `select count(*) from activity_log`. Make: one apply, one refused apply, one approval,
      one rejection, one cancel, one new leave type, one leave type edit, one edit that changes
      nothing, one "set days for everyone", one new holiday, one holiday edit and one holiday
      removal. The count rises by exactly 10. (SC-008, FR-049, FR-051)
- [ ] `select action, entity_type, before, after from activity_log order by id desc limit 10`.
      The apply row has no `before`. The approval row holds `status`, `decided_by` and
      `decided_at`. The rejection row also holds `decision_comment`. The "set days" row is one
      row with `people_changed`. No row holds a day count or a balance. Every `actor_id` is the
      person who was signed in. (US2-11, US3-15, US4-6, US6-9, FR-052)
- [ ] Reload the sample data: `npm run db:seed`.

### An Exited requester (amendment C3)

Do this last: Sara can't sign in after it, until the sample data is reloaded.

- [ ] As Sara, apply for one day. As Arjun, open Approvals and choose "Reject" beside it. Keep
      that address (`/approvals/<id>/reject`). Leave Approvals open in a second tab. As Priya,
      exit Sara. As Arjun, reload the reject address. You see "You don't have access to this"
      and nothing about the request. In the second tab, choose "Approve" beside her row. You see
      "You don't have access to this" and the request stays Pending.
- [ ] As Priya, open the same reject address. The page opens. Send a comment. You see "Sara has
      exited. This request can't be decided." (spec edge case "Requester has exited")
- [ ] Reload the sample data again: `npm run db:seed`.

## 5. Speed

SC-011 is judged on the live URL (section 6), as 002 did (002 amendment B9): the laptop's link to
the database adds 240 to 400 ms to every query, and the live server sits beside the database. A
local run only shows that the script reaches every new address.

1. `npm run build && npm start`, then open the app once, then `npm run measure` in a second
   terminal.
2. Every new leave address is in the output for the users who may open it, and none ends on the
   error screen. Report the times; they are not judged here.

## 6. On the live URL, after the release deploy

- [ ] `/api/status` shows the shipped version.
- [ ] The full flow: Sara applies for 2 days; Arjun approves from Approvals; Sara's card shows the
      days as Used; Sara cancels a later request and gets the days back. (SC-001)
- [ ] As Priya: change a leave type's days, set next year's days for everyone, and add a holiday.
      Each shows on Sara's screen at her next page load, with no new release. (SC-009)
- [ ] As Arjun and as Sara: the buttons and typed addresses in section 4 are refused. (SC-010)
- [ ] `npm run db:seed -- --size 500`, then `npm run measure -- --url <live URL>` on a warm app
      (open it once first). Every address, the new leave addresses included, is under 2 seconds.
      (SC-011)
- [ ] End with `npm run db:seed`: there is one database, so this is also the live sample data.
      Stop it if it runs longer than 3 minutes.
