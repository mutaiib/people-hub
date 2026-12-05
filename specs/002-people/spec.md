# Feature Specification: People (Phase 2)

**Feature Branch**: `feature/002-people`
**Created**: 2026-12-03
**Status**: Draft
**Input**: User description: "PRD phase 2 'People': records, profiles, departments and reporting
lines. Add, edit, exit and search work. Cover ER-1, ER-2, ER-3 and ER-4, and the PRD §5 rows they
need. Build on 001-foundation. Add the first screens that change data, so every change is logged."

**Source**: PeopleHub PRD v1.0, §4.1 (ER-1 to ER-4), §5 Roles and permissions, §7 phase 2.
Tags such as [ER-1] show where each requirement comes from.

**PRD requirements covered**: ER-1, ER-2, ER-3, ER-4.
**Touched but not finished here**: DA-2 (this phase writes log entries; the log screen is
phase 4). OB-1 (adding an employee copies the checklist tasks; the checklist screens are phase 4).

**Builds on**: `specs/001-foundation`. That phase gave us the sign-in list, the menu, the one
permission check, the nine kinds of records and the sample company. This phase replaces the People
placeholder with real screens.

## Clarifications

### Session 2026-12-03

- Q: Who sees a person's phone and emergency contact? → A: Only the person themselves and HR
  Admins.
- Q: Who can be chosen as someone's manager? → A: Only people who are not Exited and whose role is
  Manager or HR Admin. A role can't change to Employee while people report to that person.
- Q: Can HR add or rename departments? → A: No. HR picks from the existing departments. There is
  no department screen.
- Q: What status does a new employee get, and when is their checklist made? → A: Onboarding. The
  same save copies the 8 template tasks for them (constitution, Principle IV). The tasks stay
  invisible until phase 4.
- Q: Which exit date can HR record? → A: Always today. There is no date field. (Changed in 006:
  HR now sets the last working day. See "Changed later, in 006" below.)
- The smaller points the spec assumed without asking are listed under Assumptions. All were
  accepted.

## Changed later, in 006

Module 006 (`specs/006-ui-polish/spec.md`) changes some of what this spec says. Everything else
here still holds.

- **Directory** (006 Story 11, check 1): People lists everyone A to Z, a page at a time, with each
  person's manager. Search narrows the list as you type. The department counts stay as a filter.
  This replaces the search-first opening view and the 50-row cut (User Story 1, FR-001).
- **CSV download** (006 Story 9, check 8; ER-2 as amended): HR can download the directory as a CSV
  file with the people and fields HR sees on screen.
- **Manager field** (006 Story 10, check 9): it searches all active people. An Employee chosen as a
  manager becomes a Manager in the same save, and the form says so. This replaces the first
  sentence of FR-025 and User Story 3, scenario 4.
- **Exit** (006 Story 9, check 7; Story 10, check 7; ER-1 and ER-4 as amended): the exit screen
  first says what happens to the person's leave and open tasks. HR can move all of a person's
  direct reports to one new manager in one step, then exit them. This replaces the assumption
  "Reports are moved one at a time".
- **Exit date and reason** (006 Story 11, check 36; ER-1 as amended): HR sets the last working day
  (today by default; not in the future, not before the join date) and picks why the person is
  leaving. This replaces the "Always today" answer in Clarifications and FR-020's date rule.
- **Add employee** (006 Story 10, check 8; OB-1 as amended): with a join date more than 30 days
  ago, HR chooses new hire (Onboarding, with a checklist) or already working here (Active, no
  checklist). This changes FR-014 for that case.
- **Own contact details** (006 Story 10, check 17; Story 11, check 18): everyone edits their phone
  and emergency contact on **My profile**, and the page `/people/[id]/contact` goes away.
- **My team** (006 Story 8, check 1): a manager's menu has My team, with each direct report's
  Working or On leave today.
- **Sign-in list** (006 Story 8, check 7): people HR adds also appear on the sign-in list.
- **Unknown person** (006 Story 11, check 14): the page says the person can't be found and links
  back to People (User Story 2, scenario 8).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find anyone in the directory (Priority: P1)

Anyone who is signed in opens People. The page does two jobs: find a person, and see who is in a
team. So it opens with the search box, the number of people who work here, and the departments
with the number of people in each. They type part of a name or a work email and see the people
who match. They choose a department and see that team. They can also narrow the list by status
(Onboarding, Active, Exited). Each row shows the person's name, job title, department, manager and
status. The page does not list everyone at once (amendment B12).

**Why this priority**: "one trusted directory" is the first goal in the PRD (§2). Profiles, edits
and exits all start from this list.

**Independent Test**: sign in as Sara, open People, and find Arjun by name, then by email. Choose
one department and see its people, then choose Exited.

**Acceptance Scenarios**:

1. **Given** I am signed in as anyone, **When** I open People with no search and no filter,
   **Then** I see the search form, the line "<n> people work here", and "Browse by department":
   each department with its number of people. I see no table of people (FR-001, amendment B12).
2. **Given** the directory, **When** I search for "arj", **Then** I see a table of only the people
   whose name or work email contains "arj", whatever the letter case. Each row has name, job
   title, department, manager and status.
3. **Given** the directory, **When** I choose the department "Finance", from the list on the page
   or in the form, **Then** I see only people in Finance.
4. **Given** the directory, **When** I choose the status "Exited", **Then** I see only Exited
   people.
5. **Given** a search and two filters together, **When** I look at the list, **Then** every row
   matches all three.
6. **Given** a search that matches nobody, **When** I look at the list, **Then** I see "No people
   match your search" and a way to clear the search.
7. **Given** I have not chosen a status, **When** I search or choose a department, **Then** I see
   Onboarding and Active people, and no Exited people. The numbers on the opening view count
   Onboarding and Active people only.
8. **Given** a search or filter that more than 50 people match, **When** I look at the list,
   **Then** I see the first 50 by name and a line such as "Showing the first 50 of 63 people. Add
   more to your search to narrow it down." (FR-001, amendment B12).

---

### User Story 2 - See a person's profile (Priority: P1)

From the directory, anyone opens a person's profile. It shows their job details, their manager and
the people who report to them. Each name links to that person's profile, so you can walk up and
down the reporting lines. A manager also sees whether each of their direct reports is Working or
On leave today.

**Why this priority**: the PRD's first success measure is "HR finds any employee and their manager
in under 10 seconds" (§2). The profile is where the manager is shown.

**Independent Test**: sign in as Priya, find Sara, open her profile and read her manager's name.
Then sign in as Arjun and check the "today" status of his team.

**Acceptance Scenarios**:

1. **Given** I am signed in as anyone, **When** I open a person's profile, **Then** I see their
   name, work email, job title, department, role, status, join date, manager and direct reports.
2. **Given** a profile, **When** I choose the manager's name or a direct report's name, **Then** I
   see that person's profile.
3. **Given** a person with no manager, **When** I open their profile, **Then** the manager line
   says "No manager".
4. **Given** a person with no direct reports, **When** I open their profile, **Then** the direct
   reports part says "Nobody reports to <first name>".
5. **Given** I am signed in as Arjun (Manager), **When** I open my own profile, **Then** each of
   my direct reports shows "Working" or "On leave" for today.
6. **Given** I am signed in as Sara (Employee), **When** I open Arjun's profile, **Then** I see
   his direct reports, but not whether they are Working or On leave.
7. **Given** I am signed in as Sara, **When** I open another person's profile, **Then** I don't
   see their phone or emergency contact.
8. **Given** an address for a person who doesn't exist, **When** I open it, **Then** I see "Page
   not found" and a link home.

---

### User Story 3 - HR adds an employee (Priority: P1)

Priya (HR Admin) chooses "Add employee" in People. She fills in the name, work email, job title,
department, manager, role and join date, and saves. The new person appears in the directory with
status Onboarding. If something is wrong, the form says which field and why, and keeps what she
typed.

**Why this priority**: "add" is the first of the four exit checks for this phase (§7).

**Independent Test**: sign in as Priya, add a person, find them in the directory, and open their
profile. Then sign in as Arjun and confirm he has no "Add employee" button and can't open the
add address.

**Acceptance Scenarios**:

1. **Given** I am signed in as Priya, **When** I fill in every required field and save, **Then** I
   see the new person's profile with the status Onboarding.
2. **Given** the add form, **When** I save with a required field empty, **Then** nothing is saved
   and that field shows a message, for example "Enter a job title".
3. **Given** the add form, **When** I enter a work email that someone already has, in any letter
   case, **Then** nothing is saved and I see "Someone already has this work email".
4. **Given** the add form, **When** I open the manager list, **Then** it offers only people who
   are not Exited and whose role is Manager or HR Admin, plus "No manager".
5. **Given** I am signed in as Arjun or Sara, **When** I look at People, **Then** I see no "Add
   employee" button. **When** I type the add address, **Then** I see "You don't have access to
   this".
6. **Given** Priya has just added a person, **When** the activity log is checked, **Then** it
   holds one new entry: Priya, "added an employee", the new values, and the time.
7. **Given** Priya has just added a person, **When** the data is checked, **Then** that person
   has 8 checklist tasks copied from the template. Each has a due date worked out from the join
   date. No screen shows them yet.
8. **Given** the save fails part-way, **When** the data is checked, **Then** there is no new
   person, no tasks and no log entry.

---

### User Story 4 - HR edits an employee (Priority: P2)

Priya opens a profile and chooses "Edit". She changes the job title, department, manager, role or
any other field, and saves. PeopleHub refuses a change that would break the reporting lines:
nobody can be their own manager, and no loop is allowed.

**Why this priority**: "edit" is an exit check for this phase (§7). It also carries the reporting
rules in ER-4, which later approvals depend on.

**Independent Test**: sign in as Priya, move Sara to another manager, and check both managers'
profiles. Then try to make Arjun report to Sara and confirm it is refused.

**Acceptance Scenarios**:

1. **Given** I am signed in as Priya, **When** I change Sara's job title and save, **Then** her
   profile shows the new title.
2. **Given** Sara reports to Arjun, **When** I change her manager to Meera and save, **Then** Sara
   is in Meera's direct reports and no longer in Arjun's.
3. **Given** I am editing Arjun, **When** I look at the manager list, **Then** Arjun is not in it.
4. **Given** Sara's team reports up to Arjun, **When** something asks to make Arjun report to a
   person below him, **Then** nothing is saved and I see "This would create a reporting loop:
   <name> already reports up to <name>".
5. **Given** I change an email to one that someone else has, **When** I save, **Then** nothing is
   saved and I see "Someone already has this work email".
6. **Given** I am signed in as Arjun or Sara, **When** I open another person's profile, **Then** I
   see no "Edit" button, and the edit address shows "You don't have access to this".
7. **Given** Priya saves an edit, **When** the activity log is checked, **Then** it holds one new
   entry with the values before and after the change.
8. **Given** Priya saves an edit that changes nothing, **When** the activity log is checked,
   **Then** it holds no new entry.

---

### User Story 5 - HR exits an employee (Priority: P2)

Priya opens a profile and chooses "Exit employee". PeopleHub asks her to confirm. After that, the
person's status is Exited. They can no longer sign in, and they show in the directory only under
the Exited filter. If people still report to that person, PeopleHub refuses and tells Priya to
give those people a new manager first.

**Why this priority**: "exit" is an exit check for this phase (§7) and carries the last rule in
ER-4.

**Independent Test**: sign in as Priya and exit a person with no direct reports. Then try to exit
Meera (12 direct reports) and confirm it is refused.

**Acceptance Scenarios**:

1. **Given** a person with no direct reports, **When** Priya chooses "Exit employee" and confirms,
   **Then** their status is Exited and their exit date is today.
2. **Given** Meera has 12 direct reports, **When** Priya tries to exit her, **Then** nothing
   changes and Priya sees "12 people report to Meera. Give them a new manager first."
3. **Given** Priya has moved all of a manager's reports to someone else, **When** she exits that
   manager, **Then** it works.
4. **Given** a person was just exited, **When** anyone opens the sign-in list, **Then** that
   person is not on it. If they were signed in, their next click sends them to the sign-in list.
5. **Given** an Exited person, **When** Priya opens their profile, **Then** she sees their details
   but no "Edit" and no "Exit employee" button.
6. **Given** I am signed in as Arjun or Sara, **When** I open a profile, **Then** I see no "Exit
   employee" button, and a typed request to exit someone is refused.
7. **Given** Priya exits a person, **When** the activity log is checked, **Then** it holds one new
   entry with the status and exit date before and after.

---

### User Story 6 - Edit my own phone and emergency contact (Priority: P3)

Sara opens her own profile and chooses "Edit my contact details". She can change her phone and her
emergency contact, and nothing else.

**Why this priority**: it is part of ER-3, but the directory works without it. It is the only
change a non-HR person can make in this phase.

**Independent Test**: sign in as Sara, change her phone, and see it on her profile. Confirm she
can't change her job title or anyone else's phone.

**Acceptance Scenarios**:

1. **Given** I am signed in as Sara, **When** I open my own profile, **Then** I see my phone, my
   emergency contact and "Edit my contact details".
2. **Given** my contact form, **When** I change my phone and save, **Then** my profile shows the
   new number.
3. **Given** I am signed in as Sara, **When** something asks to change my job title, manager or
   role, **Then** it is refused and nothing changes.
4. **Given** I am signed in as Sara or Arjun, **When** something asks to change another person's
   phone, **Then** it is refused. This holds for Arjun's direct reports too.
5. **Given** I save my contact details, **When** the activity log is checked, **Then** it holds
   one new entry with the values before and after.

---

### Edge Cases

- **Manager and "No manager":** the manager field must be answered, but "No manager" is a valid
  answer. The top of the company has no manager, and the PRD expects such people [LV-5].
- **Loop of more than two people:** A reports to B, B reports to C. Making C report to A is
  refused, however long the chain is [ER-4].
- **Own manager:** a person never appears in their own manager list. A typed request is refused
  too, and the database also refuses it [ER-4].
- **Exited person as manager:** an Exited person can't be chosen as a manager. The exit rule means
  nobody reports to an Exited person.
- **Changing a manager's role:** HR can't change a role to Employee while people
  still report to that person. The message is the same kind as for exit: "5 people report to
  <name>. Give them a new manager first."
- **Two HR admins at once:** if two people edit the same person, the later save wins, and both
  saves are logged. If the second save breaks a rule because of the first, it is refused with the
  usual message.
- **Rules checked at the moment of saving:** a list on screen may be out of date. Every rule is
  checked again when the change is saved.
- **Change and log entry together:** if the log entry can't be written, the change isn't saved
  either. There is never a change without its entry, or an entry without its change.
- **HR exits herself or changes her own role:** allowed. The PRD names no rule against it. Her
  next click sends her to the sign-in list, as for any Exited person.
- **Join date:** any calendar date, past or future, with a year from 1900 to 2100.
- **Exiting a new hire:** their checklist tasks stay as they are. Exit changes no other record.
- **Template edited later:** tasks already copied for a person don't change (constitution,
  Principle IV).
- **Search text:** leading and trailing spaces are ignored. An empty search with a filter shows
  everyone the filters allow. An empty search with no filter shows the opening view.
- **Large directory:** with 500 people, the directory still loads in under 2 seconds and stays
  easy to scan. The opening view holds no table: it shows "497 people work here" and one line
  for each department. A search or filter that more than 50 people match shows the first 50 by
  name and says, for example, "Showing the first 50 of 63 people. Add more to your search to
  narrow it down." With 50 or fewer matches the list is whole and nothing is cut (amendment B12).
  006 replaces this with pages (see "Changed later, in 006").
- **A department with nobody in it:** it is still listed on the opening view, with "0 people".
- **Nobody in the company:** the opening view shows the search form and "There are no people
  yet.", with no count and no departments.
- **"Today":** the Working or On leave status uses today's date in the company time zone.
- **Half day today:** a person with an approved half day today shows "On leave".
- **Data can't be loaded:** each screen shows "Something went wrong" and "Try again", as in
  phase 1.

## Requirements *(mandatory)*

### Functional Requirements

**Directory**

- **FR-001**: The People section MUST show a directory of employees to any signed-in person
  [ER-2, "Anyone can search the directory"]. With no search and no filter, it MUST show the
  search form first, then how many people work here, then every department with its number of
  people, each a link to that department's people. This view has no table of people, and its
  numbers count Onboarding and Active people. With a search or any filter, it MUST show the
  people who match, in name order, at most the first 50. When more than 50 match, it MUST say
  how many match and tell the person to add to their search. Search and the filters MUST still
  look at everyone, so any person can be found. It is the same for every role. There are no
  pages and no "Show more" (amendment B12, 2026-12-04, which replaced a 100-row cut). 006
  replaces this requirement (see "Changed later, in 006").
- **FR-002**: Each row MUST show name, job title, department, manager and status, and MUST link to
  that person's profile [ER-2, ER-3].
- **FR-003**: A search box MUST narrow the list to people whose name or work email contains the
  typed text, ignoring letter case [ER-2].
- **FR-004**: A department filter and a status filter (Onboarding, Active, Exited) MUST narrow the
  list. Search and both filters MUST work together [ER-2].
- **FR-005**: With no status chosen, the list MUST show Onboarding and Active people only. Exited
  people show when the Exited status is chosen.
- **FR-006**: The directory MUST have a loading state, an error state, and a "no results" state
  that offers to clear the search (constitution, Principle VIII).

**Profile**

- **FR-007**: A profile MUST show name, work email, job title, department, role, status, join
  date, manager and direct reports to any signed-in person. For an Exited person it also shows the
  exit date [ER-3].
- **FR-008**: The manager and each direct report MUST link to their own profiles [ER-3].
- **FR-009**: Phone and emergency contact MUST show only to the person themselves and to HR
  Admins (Clarifications).
- **FR-010**: For each direct report, a profile MUST show "Working" or "On leave" for today. It
  shows this only to that team's manager and to HR Admins. This follows the PRD §5 row "View
  balances and leave history": All for HR, direct reports for a Manager [ER-3, §5].
- **FR-011**: A person is "On leave" today when they have an approved leave request that includes
  today. Otherwise they are "Working". Phase 2 only reads leave requests; it never changes them.

**Add**

- **FR-012**: An HR Admin MUST be able to add an employee. Required: name, work email, job title,
  department, manager (a person or "No manager"), role and join date [ER-1].
- **FR-013**: The work email MUST be a valid email address and unique across all employees,
  Exited ones included, ignoring letter case [ER-1].
- **FR-014**: A new employee MUST start with the status Onboarding. HR can't choose the status.
  The same save MUST copy every template task into that person's own checklist. Each copy keeps
  the task's title, owner and order, and gets a due date: the join date plus the template's number
  of days. The new person, their tasks and the log entry MUST succeed or fail together
  (Clarifications; constitution, Principle IV) [OB-1].
- **FR-014a**: Phase 2 MUST NOT show, complete or edit checklist tasks. Those screens, and the
  change from Onboarding to Active, are phase 4.
- **FR-015**: Department MUST be chosen from the existing list of departments. Phase 2 has no
  screen to add or rename a department (Clarifications).

**Edit**

- **FR-016**: An HR Admin MUST be able to edit a person who is not Exited: name, work email, job
  title, department, manager, role, join date, phone and emergency contact [ER-1].
- **FR-017**: Status MUST NOT be editable. It changes only through "Exit employee" in this phase,
  and through onboarding in phase 4.
- **FR-018**: An Exited person's record MUST be read-only. There is no way back from Exited
  (as in `001-foundation/data-model.md`).

**Exit**

- **FR-019**: An HR Admin MUST be able to exit a person who is Onboarding or Active, after a
  confirmation step [ER-1].
- **FR-020**: Exit MUST set the status to Exited and the exit date to today in the company time
  zone. The exit form has no date field (Clarifications). (Changed in 006 Story 11, check 36: HR
  sets the last working day, today by default.)
- **FR-021**: Exit MUST be refused while anyone reports to that person. The message MUST say how
  many people report to them and what to do [ER-4].
- **FR-022**: Exit MUST NOT change or remove the person's other records, such as leave requests.

**Reporting rules**

- **FR-023**: Nobody can be their own manager [ER-4].
- **FR-024**: A manager change MUST be refused if it would create a reporting loop of any length.
  The message MUST name the people involved [ER-4].
- **FR-025**: Only a person who is not Exited and whose role is Manager or HR Admin can be chosen
  as a manager. A role can't change to Employee while people report to that person
  (Clarifications).
- **FR-026**: The rules in FR-014 (which tasks are copied, and their due dates), FR-021, FR-023,
  FR-024 and FR-025 MUST be pure rules with automated checks, written before the rules and seen to
  fail first (constitution, Principle III). The checks MUST include: own manager; a loop of two; a
  loop of three or more; a valid move; exit with zero, one and many reports; a role change to
  Employee with and without reports; a due date that crosses a month end.

**Own contact details**

- **FR-027**: Any signed-in person MUST be able to edit their own phone and emergency contact, and
  nothing else about themselves [ER-3].
- **FR-028**: Nobody except an HR Admin can change another person's record in any way [§5].

**Permissions**

- **FR-029**: Every screen and every change in this phase MUST pass the one server-side permission
  check from phase 1 before anything is read or written. Phase 2 adds to that same check; it adds
  no second check (constitution, Principle II).
- **FR-030**: The check MUST give these answers:

  | Capability | HR Admin | Manager | Employee | Source |
  |---|---|---|---|---|
  | Search the directory | Yes | Yes | Yes | ER-2 |
  | View a profile's job details, manager and direct reports | Anyone's | Anyone's | Anyone's | ER-2, ER-3 |
  | View phone and emergency contact | Anyone's | Own only | Own only | Clarifications |
  | See Working or On leave today | Anyone's | Direct reports | No | ER-3, §5 |
  | Add, edit, exit employees | Yes | No | No | §5 |
  | Edit own phone and emergency contact | Yes | Yes | Yes | ER-3 |

- **FR-031**: Buttons a person can't use ("Add employee", "Edit", "Exit employee") MUST be hidden,
  and the server MUST also refuse the action. A refused request shows "You don't have access to
  this", as in phase 1 [§5].
- **FR-032**: Every row of FR-030 MUST have an automated check for every role, written before the
  rule. The checks MUST include "Manager, someone who is not their report" and "Employee, someone
  else" (constitution, Principle III).

**Activity log**

- **FR-033**: Every add, edit, exit and own-contact change MUST write exactly one activity log
  entry: who did it, what they did, to whom, the values before and after, and when [DA-2].
- **FR-034**: The change and its log entry MUST succeed or fail together. All four kinds of change
  MUST go through one shared way of saving that guarantees this, so no later change can skip the
  log (constitution, Principle V).
- **FR-035**: A refused change and a save that changes nothing MUST write no log entry.
- **FR-036**: The "before" and "after" values MUST hold only the fields that changed. For an add,
  "after" holds the new person's details and the number of checklist tasks copied. The add writes
  one entry, not one per task.
- **FR-037**: Phase 2 MUST NOT add a screen for reading the log. That is phase 4 [DA-2].

**Input and screens**

- **FR-038**: The server MUST check every input, whatever the screen did: required fields, the
  email format, a real calendar date, and that the chosen department and manager exist [§6].
- **FR-039**: A form with an error MUST keep what the person typed and show a plain message beside
  each field that needs fixing (constitution, Principle VIII).
- **FR-040**: No screen or record in this phase may hold salary or government ID numbers [§3].
- **FR-041**: Every page in this phase MUST have a browser tab title: the page's heading, then
  " · PeopleHub". This is the phase 1 rule (`specs/001-foundation/contracts/routes.md`, "Browser
  tab titles"), carried to the new pages (constitution, Principle VIII; WCAG 2.2 AA, 2.4.2).

### Key Entities *(include if feature involves data)*

Phase 2 adds no new kind of record. It uses five of the nine from phase 1.

- **Employee**: the record this phase reads and changes. Name, work email, job title, department,
  manager, role, status, join date, exit date, phone, emergency contact.
- **Department**: read only. Fills the department list and filter.
- **Leave request**: read only, and only to tell whether a direct report is on leave today.
- **Onboarding task**: the template tasks are read, and a copy of each is written for a new
  employee. Nothing in this phase shows or changes them afterwards.
- **Activity log entry**: written, never read, in this phase. One per change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: HR finds any employee and reads their manager's name in under 10 seconds, starting
  from the People section [§2].
- **SC-002**: The four phase 2 exit checks pass on the live URL: add, edit, exit and search each
  work when signed in as Priya [§7].
- **SC-003**: HR adds a new employee with all required fields in under 1 minute.
- **SC-004**: 100% of the answers in FR-030 have an automated check for all three roles, and all
  pass.
- **SC-005**: 100% of the reporting and exit rules in FR-021 and FR-023 to FR-025 have automated
  checks on both sides of each rule, and all pass [§9].
- **SC-006**: After any run of adds, edits, exits and contact changes, the number of new activity
  log entries equals the number of changes saved. Zero changes are missing an entry.
- **SC-007**: Signed in as Arjun and as Sara, 0 of the HR-only actions work, by button or by
  typed address.
- **SC-008**: The directory and a profile each load in under 2 seconds with 500 employees [§6].
- **SC-009**: 0 refused or invalid requests end in a crash or a blank page.

## Assumptions

- **Anyone sees Exited people when they filter for them.** ER-2 says anyone can filter by the
  Exited status, so the directory offers that filter to every role.
- **"No manager" is allowed.** ER-1 lists manager as required. We read that as "the field must be
  answered", because LV-5 and the sample company both expect people with no manager.
- **HR can edit anyone's phone and emergency contact.** §5 gives HR "edit employees" with no
  limit. ER-3's "only their own" limits employees, not HR.
- **HR Admins see everyone's Working or On leave status.** ER-3 names managers. §5 gives HR the
  same leave view for everyone, so HR gets it too.
- **Reports are moved one at a time.** To exit a manager, HR edits each direct report's manager.
  A screen that moves a whole team at once is not in the PRD. (006 adds that step, after ER-4
  was amended.)
- **An Exited person is no longer anyone's direct report.** They keep their manager on their own
  profile, but they are not listed or counted under that manager. So an Exited report never
  blocks a manager's exit or role change (FR-021, FR-025; an Exited record can't be moved,
  FR-018).
- **Direct reports only.** A profile lists direct reports, not their reports. A manager's rights
  cover direct reports only, as in phase 1.
- **Rules as in phase 1.** An Exited person can't sign in and has no rights. The sign-in list and
  the six sample users don't change in this phase. (006 adds people HR adds to the list.)
- **Sample data.** The sample company from phase 1 is enough. Phase 2 needs no new sample records.
  The owner can reload it at any time to undo changes made during a demo.
- **Out of scope for this phase:** leave balances, applying for or approving leave, leave settings
  (phase 3); showing or completing onboarding tasks, the change from Onboarding to Active, home
  page content, the activity log screen (phase 4); the HR assistant (phase 5). Also out: adding or renaming departments, an org chart
  picture, photos, bulk import, moving a whole team at once, deleting an employee, and undoing an
  exit. None of these was in ER-1 to ER-4 when this phase was built. (006 adds moving a whole
  team at once, after ER-4 was amended.)
