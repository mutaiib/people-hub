# Quickstart: People (Phase 2)

How to check every acceptance scenario in the spec. Scenario numbers such as "US3-2" mean User
Story 3, scenario 2. Setup is the same as `specs/001-foundation/quickstart.md` sections 1 and 3.

## 1. Before you start

1. Phase 1 is built and its checks pass.
2. `npm run db:seed` gives a clean sample company. Run it again whenever a step says "reload".
   It takes under 2 minutes. If it runs longer than 3, stop it with Ctrl+C: it is waiting behind
   an open query, and while it waits the live site waits too (amendment B8).
3. There is one database. The laptop and the live site both use it (001 amendment A5). Every
   change you make in this walkthrough, and every reload, shows on the live site too. Always end
   with `npm run db:seed`. "The database" below means that one database, reached with
   `DATABASE_ADMIN_URL` from `.env.local`.

## 2. Check the rules (no browser needed)

| Command | It passes when | Covers |
|---|---|---|
| `npm test` | Type checking passes and every test is green | FR-026, FR-032, SC-004, SC-005, US3-8, US4-4, US5-2, US6-3, US6-4 |
| `npm run lint` | No errors | Only `lib/data/` reaches the database (`peoplehub/database-boundary`) |
| `npm run build` | The build succeeds | No server-only code in the browser bundle |
| `npm run db:check` | As in phase 1: every line says PASS | Still exactly nine tables, no balance column, the lockdown holds. Phase 2 adds no migration, so nothing here changes |

## 3. Walkthrough

Run `npm run dev` and open http://localhost:3000. Tick each line.

### Sara, Employee

- [ ] Sign in as Sara. Open People. You see the search form, then "147 people work here", then
      "Browse by department" with six departments by name: Engineering 39 people, Finance 19
      people, Operations 21 people, People 6 people, Product 29 people, Sales 33 people. There is
      no table of people and no "Clear search". (US1-1, FR-001, amendment B12)
- [ ] There is no "Add employee" button. (US3-5)
- [ ] Search "arj". You see a table with Name, Job title, Department, Manager and Status, and a
      count. Every row has "arj" in the name or work email. Arjun Mehta is there. (US1-2)
- [ ] Search "ARJUN.MEHTA@". Arjun is found by email, whatever the letter case. (US1-2)
- [ ] Choose "Clear search", then choose "Finance" under "Browse by department". The address
      ends in `?department=<id>`, the Department field says Finance, the count says "19 people"
      and only Finance people show. No Exited person is listed. (US1-3, US1-7)
- [ ] In the form, choose the department Engineering and choose "Search". "39 people", all in
      Engineering. (US1-3)
- [ ] Choose the status Exited, with no department. Three people show. (US1-4)
- [ ] Search "a", department Engineering, status Active. Every row matches all three. (US1-5)
- [ ] Search "zzzz". You see "No people match your search" and "Clear search". Choose it; the
      opening view is back. (US1-6)
- [ ] Open Arjun's profile. You see his job details, his manager and his direct reports. You see
      no phone, no emergency contact, and no "Working" or "On leave". (US2-1, US2-6, US2-7)
- [ ] Choose his manager's name, then a direct report's name. Each opens that profile. (US2-2)
- [ ] There is no "Edit" and no "Exit employee" button on any profile. (US4-6, US5-6)
- [ ] Open your own profile. You see "Contact details" and "Edit my contact details". (US6-1)
- [ ] Change your phone and save. You see "Contact details saved." and the new number. (US6-2)
- [ ] Save again with no change. No notice shows.
- [ ] Type `/people/new`, `/people/<Arjun's id>/edit`, `/people/<Arjun's id>/exit` and
      `/people/<Arjun's id>/contact`. Each shows "You don't have access to this". (US3-5, US4-6,
      US5-6, US6-4, SC-007)
- [ ] Type `/people/not-an-id` and `/people/00000000-0000-4000-8000-000000000000`. Both show "Page
      not found". (US2-8, SC-009)
- [ ] Search "a". The line above the table says "Showing the first 50 of 147 people. Add more to
      your search to narrow it down." and the table has 50 rows, in name order. Search "an":
      "41 people", and 41 rows. (US1-8, FR-001, amendment B12)

### Arjun, Manager

- [ ] Sign in as Arjun. Open your own profile. Each direct report shows "Working" or "On leave".
      (US2-5) To see "On leave", first run this in the database, then reload the page. It
      gives Sara one approved day of leave today:
      `insert into leave_requests (id, employee_id, leave_type_id, start_date, end_date, status,
      decided_by, decided_at) select gen_random_uuid(), '<Sara's id>', id, (now() at time zone 'Asia/Kolkata')::date,
      (now() at time zone 'Asia/Kolkata')::date, 'approved', '<Priya's id>', now() from leave_types where code = 'annual';`
      Reload the sample data afterwards. The date is today in the company time zone; if
      `COMPANY_TIME_ZONE` is not `Asia/Kolkata`, put its value in both places.
- [ ] Open Sara's profile. You don't see her phone or emergency contact. (FR-009)
- [ ] Open Meera's profile. Her 12 direct reports show no "Working" or "On leave". (FR-010)
- [ ] There is no "Add employee", "Edit" or "Exit employee" button anywhere. The four typed
      addresses above show "You don't have access to this". (US3-5, SC-007)
- [ ] Open Vikram's profile. The manager line says "No manager". (US2-3)
- [ ] Open Sara's profile. It says "Nobody reports to Sara." (US2-4)

### Priya, HR Admin

- [ ] Sign in as Priya. Time this: open People, search "sara", open her profile, read her
      manager's name. (The 10-second timing for SC-001 is taken on the live URL, section 4.)
- [ ] Any profile shows "Contact details", and direct reports show "Working" or "On leave".
      (FR-009, FR-010)
- [ ] Choose "Add employee". Save the empty form. Each field shows its message, for example "Enter
      a job title". (US3-2)
- [ ] The manager list holds "No manager" and only managers and HR admins. (US3-4)
- [ ] Enter Sara's email in capitals. You see "Someone already has this work email", and the other
      fields keep what you typed. (US3-3, FR-039)
- [ ] Fill in a new person and save. Time it: under 1 minute. You see their profile, "Employee
      added." and the status Onboarding. (US3-1, SC-003)
- [ ] In the database: `select count(*) from onboarding_tasks where employee_id = '<new id>'`
      gives 8, and each `due_date` is the join date plus the template's offset. (US3-7)
- [ ] Edit Sara: change her job title. Her profile shows it and "Changes saved." (US4-1)
- [ ] Edit Sara: change her manager to Meera. She is in Meera's direct reports and not in Arjun's.
      (US4-2)
- [ ] Edit Arjun. He is not in his own manager list. (US4-3)
- [ ] Edit Arjun: change his role to Employee. You see "<n> people report to Arjun. Give them a
      new manager first." (Edge: changing a manager's role)
- [ ] Open Meera's profile and choose "Exit employee". You see "<n> people report to Meera. Give
      them a new manager first." and no exit button. (US5-2)
- [ ] Exit the person you added. You see "<first name> has exited.", the status Exited and today's
      date as the exit date. The profile has no "Edit" or "Exit employee" button. (US5-1, US5-5)
- [ ] Search for that person's name: "No people match your search". Add the status Exited: they
      show. "<n> people work here" on the opening view is back to 147.
- [ ] Type `/people/<their id>/edit`. It says their record can't be changed. (FR-018)
- [ ] Move one manager's reports to someone else, one by one, then exit that manager. It works.
      (US5-3)
- [ ] Open Amar Patel's profile. Aditi Reddy, who is Exited, is not in his direct reports, though
      her own profile still names him as her manager. Exit a manager whose only remaining report
      is Exited (move the others first). It works. (FR-021, ER-4, amendment B3)

### The log (in the database)

- [ ] Note `select count(*) from activity_log` before a run of changes. Make one add, two edits,
      one edit that changes nothing, one refused exit, one exit and one contact change. The count
      rises by exactly 5. (SC-006, US4-8, FR-035)
- [ ] `select action, entity_id, before, after from activity_log order by id desc limit 5`. The
      add row has no `before` and has `checklist_tasks`. Each edit row holds only the changed
      fields. The exit row holds `status` and `exit_date`. Every `actor_id` is the person who was
      signed in. (US3-6, US4-7, US5-7, US6-5, FR-036)

### Exit while signed in

- [ ] Sign in as Sara in a second browser. As Priya, exit Sara. In Sara's browser, choose any
      link. She is sent to the sign-in list and is not on it. (US5-4)
- [ ] Reload the sample data: `npm run db:seed`.

## 4. Speed and the 10-second search (on the live URL, after the deploy)

These two are measured on the live URL only, as part of section 5 (amendment B9). The live
server sits beside the database. The laptop's link to it is too slow to be a fair measure.

1. `npm run db:seed -- --size 500`. The live site shows 500 people until step 5.
2. Open `/sign-in` on the live URL once, so the app is warm (as in 001 quickstart section 8).
3. `npm run measure -- --url <live URL>`. It passes when every address, the new People addresses
   included, is under 2 seconds. (SC-008)
3a. The two views at 500 people (amendment B12), in a browser on the live URL, as Priya: open
   People. You see "497 people work here" and the six departments: Engineering 109 people,
   Finance 89 people, Operations 91 people, People 6 people, Product 99 people, Sales 103
   people. There is no table. Choose Engineering: "Showing the first 50 of 109 people. Add more
   to your search to narrow it down." and 50 rows, in name order. Search "sara" with no
   department: Sara Khan is found, and the line is a plain count ("1 person"). Choose the
   status Exited with no search: "3 people". (FR-001)
4. The timed search (SC-001), in a browser on the live URL, as Priya, starting from Home. Do
   "Priya" line 1 of section 3: open People, search "sara", open her profile, read her manager's
   name. Take the time from the browser's own page timings, not from a stopwatch around a
   browser tool: a tool's screenshots and page snapshots take seconds each and are not part of
   the page (002 log, 2026-12-04 15:1x). For each of the three pages (People, the search
   result, the profile), note how long the page took to load, from the browser's navigation
   timing (`performance.getEntriesByType('navigation')[0].duration`, read after the page has
   loaded). Do the three steps three times. It passes when the three loads add up to under 10
   seconds in every round. Report each number. The sum leaves out the person's own typing and
   clicking, so say so in the report.
5. `npm run db:seed` to go back to 150.

## 5. On the live URL, after the release deploy

- [ ] `/api/status` shows the shipped version.
- [ ] As Priya: search, add, edit and exit each work. (SC-002)
- [ ] As Arjun and as Sara: no HR-only button shows, and the typed addresses are refused. (SC-007)
- [ ] Section 4, all five steps and step 3a: the speed run at 500 people (SC-008), the two
      views of the directory (FR-001) and the timed search (SC-001).
- [ ] `npm run db:seed` at the end. The live site has no database of its own: the checks above
      changed the one database, and this puts the 150 sample people back.

No `npm run db:migrate` is needed for this release: phase 2 has no migration.
