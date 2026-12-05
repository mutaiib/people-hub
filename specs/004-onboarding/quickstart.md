# Quickstart: Onboarding and oversight (Phase 4)

How to check every acceptance scenario in the spec. Scenario numbers such as "US2-5" mean User
Story 2, scenario 5. Setup is the same as `specs/001-foundation/quickstart.md` sections 1 and 3.

## 1. Before you start

1. Phases 1, 2 and 3 are built and their checks pass. 003's migration file
   (`function_lockdown`) is on the branch; without it `npm run db:seed` stops with exit code 2.
2. `npm run db:seed` gives a clean sample company and an empty log. Run it again whenever a step
   says "reload". It takes under 2 minutes. If it runs longer than 3, stop it with Ctrl+C: it is
   waiting behind an open query, and the live site waits too (002 quickstart, section 1).
3. There is one database. It also serves the live site. Everything you do here shows there until
   you reload. "The database" below always means this one.
4. From the laptop every query takes about 240 to 400 ms, so a page can take a few seconds. If a
   page does not finish in 30 seconds, stop and report; change no code. A query that hangs shows
   the error screen after 10 seconds.
5. The numbers below assume the sample data was loaded today, at the default size.
6. People opens with no list of people (002 amendment B12). To reach a profile, search for the
   name there, or follow a name link from Home or Onboarding. (Amended 2026-12-05: since 006,
   People lists everyone A to Z; 006 spec, Story 11 check 1.)

## 2. Check the rules (no browser needed)

| Command | It passes when | Covers |
|---|---|---|
| `npm test` | Type checking passes and every test is green | FR-034, FR-044, FR-045, SC-008, SC-009, US2-7 to US2-11, US2-14 |
| `npm run lint` | No errors | Only `lib/data/` reaches the database |
| `npm run build` | The build succeeds | No server-only code in the browser bundle |
| `npm run db:check` | Every line says PASS, including the three "made later" lines | Nine tables, no balance column. No Data API role, and not PUBLIC, can run a function in `public` (003 `contracts/database.md`). Phase 4 adds no function |

## 3. Check the data (read-only)

Run these two queries on the database at the end of the walkthrough, before the reload. Both
must return 0 (SC-005).

```sql
-- Nobody is Onboarding with a checklist that is all done.
select count(*) from employees e
where e.status = 'onboarding'
  and exists (select 1 from onboarding_tasks t where t.employee_id = e.id)
  and not exists (select 1 from onboarding_tasks t where t.employee_id = e.id and t.done_by is null);

-- Nobody who finished onboarding in the app has an open task.
select count(*) from employees e
where e.status = 'active'
  and exists (select 1 from onboarding_tasks t where t.employee_id = e.id and t.done_by is null);
```

And one for the copy rule (SC-003): after you add an employee in section 4, this returns 8 for
that person and never 16.

```sql
select count(*) from onboarding_tasks where employee_id = '<the new person''s id>';
```

## 4. Walkthrough

Run `npm run dev` and open http://localhost:3000. Tick each line.

### Kabir, new hire (Employee, Onboarding)

- [ ] Sign in as Kabir. Home shows three parts: "My tasks", "My leave balances" and "My leave
      requests". There is no "Waiting for your approval", "Off this week", "Headcount by
      department" or "Onboarding in progress". (US3-1)
- [ ] "My leave balances" shows one card per leave type with Allocated, Used, Pending and
      Available. Open My leave: the numbers are the same. (US3-2, SC-011)
- [ ] "My leave requests" shows up to 5 requests, or "You have no leave requests yet.", and the
      link "See all my leave". (US3-3)
- [ ] "My tasks" lists his open task "Add your phone number and emergency contact" with "You",
      its due date and "Overdue". It links to his checklist. (US3-4)
- [ ] The menu has Onboarding. Open it. You see "My checklist" with 8 tasks, "63%, 5 of 8 done, 1
      overdue". Only tasks whose owner is "New hire" and which are open have "Mark as done".
      (US2-1, FR-009)
- [ ] Done tasks say "Done by <name> on <date>". (US1-7)
- [ ] Choose "Mark as done" on his task. You see "Task marked as done.", the task says "Done by
      Kabir Das on <today>", and the line says "75%, 6 of 8 done". (US2-2)
- [ ] Type `/activity-log`. You see "You don't have access to this". Type `/onboarding/<another
      new hire's id>` (copy one from Priya's screen later, or use any other employee's id). You
      see "You don't have access to this". (US4-11, SC-010)

### Sara, Employee (Active)

- [ ] Sign in as Sara. Home shows the same three parts. "My tasks" says "You have no tasks."
      (US3-1, US3-5)
- [ ] The menu has no Onboarding and no Activity log. Type `/onboarding`, `/onboarding/<Kabir's
      id>` and `/activity-log`. Each shows "You don't have access to this". (US4-11, US3-17,
      SC-010)
- [ ] Apply for 1 day of Annual leave on a working day of **this** week: today, or the last
      working day if today is a weekend or a holiday (phase 3 allows a date that has passed).
      This is for Arjun's part below: with the sample data nobody is off this week yet. Sara
      also has a Pending request for 22 to 24 December from the sample data.

### Arjun, Manager

- [ ] Sign in as Arjun. Home shows five parts: the three above, plus "Waiting for your approval"
      and "Off this week". There is no "Headcount by department" or "Onboarding in progress".
      (US3-7)
- [ ] "Waiting for your approval" says "3 requests are waiting for you" and lists them oldest
      first: the two from the sample data (Sara's 22 to 24 December and Isha Pillai's), then
      Sara's one day. Start a timer. Choose
      "Approve" on Sara's one day. You are still on Home, you see "Request approved.", and the
      request has left the list. Stop the timer: under 30 seconds from the moment Home loaded.
      (US3-8, SC-002)
- [ ] With another pending request in the list, choose "Reject". You are on 003's reject page,
      which asks for a comment. Go back without rejecting. (US3-9)
- [ ] "Off this week" shows the week's dates (Monday to Sunday) and Sara Khan with the day just
      approved. Nobody outside his team is listed. Before the approval it said "Nobody on your
      team is off this week." (US3-11, US3-12)
- [ ] "My tasks" lists "Agree goals for the first 90 days" for Kabir Das. (US3-6)
- [ ] Open Onboarding. You see Kabir, and only new hires whose manager is Arjun. Kabir's row
      shows "75%", "6 of 8 done", "None" overdue and a next task. There is no "Manager" column.
      (US1-2, US1-3, US1-5, SC-004)
- [ ] Open Kabir's checklist. Only open tasks whose owner is "Manager" have "Mark as done".
      (US2-3, US1-6)
- [ ] Mark "Agree goals for the first 90 days" as done. It says "Done by Arjun Mehta on <today>".
      (US2-2)
- [ ] Open People, search for "kabir" and open Kabir's profile. You see "View onboarding
      checklist", after "View leave". Search for "sara" and open Sara's profile: the link is not
      there. (US1-9)
- [ ] Type `/onboarding/<the id of a new hire who is not his report>`. You see "You don't have
      access to this". Type `/activity-log`: the same. (US1-11, US4-11, SC-010)

### Priya, HR Admin

- [ ] Sign in as Priya. Home shows seven parts. (US3-13)
- [ ] "Headcount by department" shows the total ("147 people" with the default sample data: 142
      Active and 5 Onboarding) and six departments, largest first, each with a bar and a number.
      The numbers add up to the total: Engineering 39, Sales 33, Product 29, Operations 21,
      Finance 19, People 6. Open People: its opening view says "147 people work here" and gives
      the same six numbers. (US3-14, SC-011)
- [ ] "Onboarding in progress" says how many people are onboarding and shows one row each with
      progress, overdue and next task. Each name opens that person's checklist. (US3-15)
- [ ] "Waiting for your approval" shows requests from the whole company, at most 5, with "See all
      <n> in Approvals" when there are more. Her own request is not there. "Off this week" covers
      the whole company: Sara Khan is listed, with the day Arjun approved. (US3-10, US3-16)
- [ ] "My tasks" lists open HR and IT tasks of every new hire, earliest due date first. (US3-6)
- [ ] Open Onboarding. You see every person whose status is Onboarding, earliest join date first,
      with a "Manager" column. A row with two overdue tasks would say "2 overdue". (US1-1, US1-4)
- [ ] Open Kabir's checklist. Open tasks owned by "HR" and "IT" have "Mark as done". Tasks owned
      by "New hire" and "Manager" don't. (US2-4)
- [ ] Mark "First month check-in with HR" as done. It is Kabir's last task. You see "All tasks
      are done. Kabir is now Active.", and the page says "Kabir has finished onboarding."
      (US2-5)
- [ ] Open Onboarding: Kabir is gone from the list. Open People and search for "kabir": his
      status is Active and his profile has no "View onboarding checklist". (US2-6)
- [ ] Open People and add an employee with Arjun Mehta as manager. Open Onboarding: the new
      person is in the list with "0%" and "0 of 8 done". Run the count query in section 3: it
      returns 8. (US1-8, SC-003)
- [ ] Add another employee with "No manager". Open their checklist. Open tasks owned by "Manager"
      also have "Mark as done". Mark one. (US2-11)
- [ ] Exit that second new employee in People. Open `/onboarding/<their id>`: you see "<first
      name> has left the company. Their checklist can't change." and no buttons. They are not in
      the Onboarding list.
- [ ] Exit the first new employee too (the one whose manager is Arjun). Keep their id for
      "Arjun again" below.

### Kabir again

- [ ] Sign in as Kabir. The menu has no Onboarding. Home's "My tasks" says "You have no tasks."
      (US2-6)

### Arjun again: an Exited former report

- [ ] Sign in as Arjun. Type `/onboarding/<the id of the new employee Priya exited>`. You see
      "You don't have access to this": an Exited person is no one's direct report. (Edge case "A
      new hire is exited")

### Meera, Manager with no new hires

- [ ] Sign in as Meera. Open Onboarding. If none of her 12 direct reports is onboarding, you see
      "Nobody on your team is onboarding right now." If one is, check the HR Admin text instead
      by reading `components/onboarding/text.ts`: "Nobody is onboarding right now." (US1-10)

### Priya: the activity log

- [ ] Sign in as Priya and open Activity log. The newest entry is first. You see, newest first:
      the two exits, the task for the person with no manager, the two adds, Priya's task for
      Kabir, Arjun's task, Arjun's approval, Sara's request and Kabir's task: ten entries. Each
      shows when, who, what and about. (US4-1, SC-001)
- [ ] The entry for Priya's task for Kabir reads "Completed an onboarding task", "First month
      check-in with HR, for Kabir Das", and its changes include "Status: Onboarding → Active".
      The entry for Kabir's own task has no "Status" line. (US2-12, US2-13)
- [ ] The add entries show the new values with no "before": "Full name: …", "Manager: <a name>"
      or "Manager: No manager", "Checklist tasks: 8". (US4-3)
- [ ] Edit an employee's job title in People, then come back. The newest entry reads "Job title:
      <old> → <new>". (US4-2)
- [ ] No entry shows an id or a code name such as `manager_id`. (US4-4)
- [ ] Choose Arjun under "Who did it" and "Apply filters". Only Arjun's two changes show. Start a
      timer before you choose: under 30 seconds to find his approval. (US4-5, SC-007)
- [ ] Choose "Approved leave" under "Kind of change". Only approvals show. (US4-6)
- [ ] Set "From" and "To" to today. Every entry shows. Set both to yesterday: "No activity
      matches these filters" and "Clear filters". (US4-7, US4-9)
- [ ] Choose Arjun and "Completed an onboarding task" together. One entry shows. (US4-8)
- [ ] Type `/activity-log?actor=abc&kind=nonsense&from=2026-02-30&page=-4`. The full list shows,
      with no error. (FR-047, SC-013)
- [ ] There is no button or link that changes or removes an entry. (US4-13)
- [ ] Count the entries: one per change saved above, and none for a refused one. (SC-006)

### Browser tab titles

- [ ] The tab says "Home · PeopleHub", "Onboarding · PeopleHub" and "Activity log · PeopleHub" on
      the three sections. As Priya on a new hire's checklist it says "<full name>'s checklist ·
      PeopleHub". As a new hire on their own it says "My checklist · PeopleHub". As Priya, type
      `/onboarding/abc`: "Page not found · PeopleHub". (FR-052)

### Refusals by typed request

These are covered by `npm test` (the permission table and the change function). In the browser,
check only the two that a person can reach:

- [ ] As Priya, with Kabir's checklist open in one tab, mark a task done in a second tab, then
      choose "Mark as done" for the same task in the first tab. You see "This task is already
      done." under the button, and nothing else changes. (US2-7)
- [ ] As Arjun, open Kabir's finished checklist by its address. There are no buttons.

### Paging and the empty log

- [ ] Reload the sample data. As Priya, open Activity log: "No activity yet. Changes will show
      here as people make them." (US4-12)
- [ ] Paging (US4-10) needs more than 50 entries. It is checked by reading the code in the review
      task and, on the laptop, by setting the page size to 3 for one manual run and putting it
      back. Do not write 50 test changes to the shared database.

## 5. Speed

SC-012 is judged on the live URL (section 6), as 002 and 003 did (002 amendment B9): the laptop's
link to the database adds 240 to 400 ms to every query, and the live server sits beside the
database. A local run only shows that the script reaches the new address.

1. `npm run build && npm start`, then open the app once, then `npm run measure` in a second
   terminal.
2. `/`, `/onboarding` and `/activity-log` are in the output (they are menu addresses, loaded for
   all six users). `/onboarding/<Kabir's id>` is there on one row, loaded as Priya, Arjun and
   Kabir. None ends on the error screen. Report the times; they are not judged here.

## 6. On the live URL, after the release

- [ ] `/api/status` shows the new version.
- [ ] The Employee walkthrough: Kabir's lines in section 4. (SC-001)
- [ ] The Manager walkthrough: Arjun's lines, with the timer. (SC-001, SC-002)
- [ ] The HR Admin walkthrough: Priya's lines, then the activity log lines. (SC-001, SC-006,
      SC-007)
- [ ] Sara's refusals and Arjun's refusals. (SC-010)
- [ ] The two queries in section 3 return 0. (SC-005)
- [ ] `npm run db:seed -- --size 500`, then `npm run measure -- --url <live URL>` on a warm app
      (open it once first). Every address is under 2 seconds, including `/` for each of the six
      users, `/onboarding`, `/onboarding/<Kabir's id>` and `/activity-log`. (SC-012)
- [ ] End with `npm run db:seed`: there is one database, so this is also the live sample data.
      Stop it if it runs longer than 3 minutes.
