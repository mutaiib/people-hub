# Feature Specification: Onboarding and oversight (Phase 4)

**Feature Branch**: `feature/004-onboarding`
**Created**: 2026-12-04
**Status**: Draft
**Input**: User description: "PRD phase 4 'Onboarding and oversight': checklist, tasks, home pages
and activity log. Role walkthroughs work and writes are logged. Cover OB-1 to OB-3, DA-1 and DA-2
and the PRD §5 rows they need. Build on 001-foundation, 002-people and 003-leave. Phase 2 already
copies the checklist when HR adds someone, so this phase must not copy it again. No assistant."

**Source**: PeopleHub PRD v1.0, §4.3 (OB-1 to OB-3), §4.4 (DA-1, DA-2), §5 Roles and permissions,
§2 goals, §7 phase 4, §9 demo. Tags such as [OB-2] show where each requirement comes from.

**PRD requirements covered**: OB-1, OB-2, OB-3, DA-1, DA-2.
**PRD §5 rows covered**: "Complete onboarding tasks" and "View activity log".
**Already done in part**: OB-1 (phase 2 copies the 8 tasks when HR adds someone; this phase shows
them). DA-2 (phases 2 and 3 write log entries; this phase adds the task entries and the screen).

**Builds on**: `specs/001-foundation`, `specs/002-people` and `specs/003-leave`. Those phases gave
us the sign-in list, the menu, the one permission check, the one shared way of saving a change
with its log entry, the People screens, the checklist copy on add, and the leave balances and
approvals. This phase replaces the last three placeholders with real screens: Home, Onboarding and
Activity log.

## Changed later, in 006

Module 006 changed some rules and screens of this spec (`specs/006-ui-polish/spec.md`), each from
a red PRD line of 5 December 2026. Where the two differ, 006 holds.

- **Add employee** lands on the new hire's checklist (006 Story 1, check 1). When the join date is
  more than 30 days ago, HR chooses new hire (checklist) or already working here (Active, no
  checklist) (Story 10, check 8). This changes FR-001 and SC-003.
- **The contact-details task** is done by saving the phone and emergency contact, not by a tick
  (Story 10, check 15). This changes the assumption "Marking is a tick, not a check".
- **The leave policy task** opens the leave policy in a dialog over the page, with "I've read it",
  which marks it done like its tick (Story 12, check 40, 6 Dec 2026).
- **Undo:** a task marked done by mistake can be undone from the message that confirms it. A person
  it made Active goes back to Onboarding. Both are logged (Story 10, check 16). This changes
  FR-014, the edge case "Done is final" and the assumption "One click, no undo".
- **Reopen (owner, 5 Dec 2026):** a done task can be reopened at any time while the checklist is
  not finished (the person is still Onboarding), by the person who marked it done or by an HR
  Admin. The contact-details task can't be reopened: saving the contact form does it. Each reopen
  and its log entry are saved together. The message after it offers Undo, which puts the mark
  back as it was (same person, same date) while the reopen is still the latest change to the
  checklist (Story 12, check 17). This changes FR-014 again.
- **HR's approvals on Home** show only requests from people with no manager and from HR's own
  team. HR can still open every waiting request (Story 8, check 6). This changes the fourth
  clarification, FR-022 and Story 3, scenario 16. HR's "Who's off" still covers the whole company.
- **Every Home** shows its facts as pictures where that reads faster (Story 11, checks 10, 16 and
  22). "What's changed" in the last 7 days was added (Story 9, check 3) and then removed (Story 11,
  check 38).
- **"Off this week" is now "Who's off"**: one day, today or the next day in the coming 14 with
  someone off (Story 11, check 38). This changes FR-025.
- **HR's Home** drops "Headcount by department". People keeps the department counts (Story 11,
  check 19). This changes FR-018, FR-026 and FR-027.
- **The Activity log** also filters by who a change is about (Story 10, check 11). Each change
  reads as one plain sentence (Story 11, check 11). This changes FR-040.
- **The sample data** has activity log history (Story 11, check 20). This changes Story 4,
  scenario 12, and the assumption about an empty log.

## Clarifications

### Session 2026-12-04

- Q: Does phase 4 build a screen to edit the onboarding template? → A: No. The template stays
  data that the owner changes in the database or the sample data. A change to it needs no new
  code. The plan records this reading of constitution Principle VI.
- Q: Who marks the Manager tasks of a new hire with no manager? → A: An HR Admin. Where the new
  hire has a manager, only that manager does.
- Q: What does "my tasks" on Home hold? → A: The open onboarding tasks I may mark done. New hire:
  my own. Manager: the Manager tasks of my new hires. HR Admin: the HR and IT tasks of every new
  hire, and the Manager tasks an HR Admin may mark. Rows link to the checklist.
- Q: What does an HR Admin see in "Waiting for your approval" and "Off this week"? → A: The whole
  company: every request they may decide (5 oldest, with a link to the rest) and everyone off
  this week.
- Q: How does HR filter the log? → A: Three filters: who did it, kind of change, and a date
  range.
- The smaller points the spec assumed are in Edge Cases and Assumptions below. All were accepted.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See how every new hire is doing (Priority: P1)

Priya (HR Admin) opens Onboarding. She sees one row for each person whose status is Onboarding.
Each row shows the person, their join date, how much of their checklist is done, how many tasks
are overdue, and the next task with its owner and due date. Arjun (Manager) opens the same screen
and sees only the new hires who report to him. Either of them opens a row to see that person's
whole checklist.

**Why this priority**: "visible onboarding" is a goal in the PRD (§2). The checklists have existed
since phase 2, but no screen shows them yet.

**Independent Test**: sign in as Priya and open Onboarding. Check the five sample new hires and
their numbers against the sample data. Sign in as Arjun and see only Kabir. Sign in as Sara and
confirm she has no Onboarding in her menu.

**Acceptance Scenarios**:

1. **Given** I am signed in as Priya, **When** I open Onboarding, **Then** I see one row for each
   person whose status is Onboarding, earliest join date first.
2. **Given** I am signed in as Arjun, **When** I open Onboarding, **Then** I see only the
   Onboarding people who report directly to me.
3. **Given** a new hire with 5 of 8 tasks done, **When** I look at their row, **Then** it shows
   "63%" and "5 of 8 done".
4. **Given** a new hire with two open tasks whose due dates have passed, **When** I look at their
   row, **Then** it shows "2 overdue".
5. **Given** a new hire with open tasks, **When** I look at their row, **Then** "Next task" shows
   the open task with the earliest due date: its title, its owner and its due date.
6. **Given** a row, **When** I choose the person's name, **Then** I see their whole checklist:
   every task in order, with its owner, its due date, and whether it is done.
7. **Given** a task that is done, **When** I look at it, **Then** I see who marked it done and
   when, for example "Done by Priya Nair on 1 December 2026".
8. **Given** Priya has just added a new employee in People, **When** she opens Onboarding,
   **Then** that person is in the list with 8 tasks and "0%". No second set of tasks was made.
9. **Given** I am signed in as Priya or as the person's manager, **When** I open the profile of
   an Onboarding person, **Then** I see a link "View onboarding checklist".
10. **Given** nobody is onboarding, **When** Priya opens Onboarding, **Then** she sees "Nobody is
    onboarding right now." Arjun, with no new hires, sees "Nobody on your team is onboarding right
    now."
11. **Given** I am signed in as Arjun, **When** I type the address of the checklist of a new hire
    who is not my direct report, **Then** I see "You don't have access to this".

---

### User Story 2 - Mark a task done (Priority: P1)

Each task has an owner: HR, IT, Manager or New hire. Kabir (a new hire) opens Onboarding and sees
his own checklist. He chooses "Mark as done" beside one of his own tasks. Arjun does the same for
the Manager tasks of his new hires. Priya does it for HR and IT tasks. PeopleHub records who
marked the task and when. When the last task is done, the new hire's status changes from
Onboarding to Active by itself.

**Why this priority**: it is OB-3, and it is the only way a person becomes Active. It is also the
one new kind of change in this phase, so it is what "writes are logged" must prove (§7).

**Independent Test**: sign in as Kabir and mark one of his tasks done. Sign in as Arjun, then
Priya, and finish the rest. Check that Kabir is now Active, that he no longer has Onboarding in
his menu, and that the activity log has one entry for each task.

**Acceptance Scenarios**:

1. **Given** I am signed in as Kabir (Onboarding), **When** I open Onboarding, **Then** I see my
   own checklist with all 8 tasks. Only the tasks owned by "New hire" have a "Mark as done"
   button.
2. **Given** an open task I own, **When** I choose "Mark as done", **Then** the task shows "Done
   by <my name> on <today>", and the percentage goes up.
3. **Given** I am signed in as Arjun, **When** I open Kabir's checklist, **Then** only the tasks
   owned by "Manager" have a "Mark as done" button.
4. **Given** I am signed in as Priya, **When** I open any checklist, **Then** the tasks owned by
   "HR" and "IT" have a "Mark as done" button. Tasks owned by "New hire" don't.
5. **Given** Kabir has one open task left, **When** its owner marks it done, **Then** Kabir's
   status changes to Active in the same step, and I see "All tasks are done. Kabir is now
   Active."
6. **Given** Kabir is now Active, **When** he looks at his menu, **Then** Onboarding is gone.
   **When** Priya opens Onboarding, **Then** Kabir is no longer in the list.
7. **Given** a task that is already done, **When** someone tries to mark it done again, **Then**
   nothing changes and they see "This task is already done."
8. **Given** I am signed in as Kabir, **When** something asks to mark an HR, IT or Manager task as
   done, **Then** it is refused and nothing changes.
9. **Given** I am signed in as Arjun, **When** something asks to mark a task done for a new hire
   who is not my direct report, **Then** it is refused. This holds for his reports' own new hires
   too.
10. **Given** I am signed in as Priya, **When** something asks to mark a "New hire" task as done
    for someone else, **Then** it is refused.
11. **Given** a new hire with no manager, **When** Priya opens their checklist, **Then** the
    Manager tasks also have a "Mark as done" button for her (Clarifications).
12. **Given** a task is marked done, **When** the activity log is checked, **Then** it holds one
    new entry: who did it, "completed an onboarding task", the task and the new hire, and the
    time.
13. **Given** the last task is marked done, **When** the activity log is checked, **Then** that
    one entry also shows the status before (Onboarding) and after (Active).
14. **Given** the save fails part-way, **When** the data is checked, **Then** the task is still
    open, the status hasn't changed and there is no log entry.

---

### User Story 3 - A home page for each role (Priority: P1)

Everyone lands on Home after they sign in. Sara (Employee) sees her leave balances, her latest
leave requests and her tasks. Arjun (Manager) sees those, plus the leave requests waiting for his
decision and who on his team is off this week. He can approve a request right there. Priya (HR
Admin) sees all of that, plus the headcount in each department and the new hires still
onboarding.

**Why this priority**: the PRD's success measure is "a manager approves a request from the home
page in under 30 seconds" (§2). Home is also where each role's walkthrough starts (§7).

**Independent Test**: sign in as Sara, Kabir, Arjun and Priya in turn. Check each part of Home
against the sample data. As Arjun, approve one request from Home and check it leaves the list.

**Acceptance Scenarios**:

1. **Given** I am signed in as Sara, **When** I open Home, **Then** I see three parts: "My leave
   balances", "My leave requests" and "My tasks". I see no other part.
2. **Given** Home, **When** I look at "My leave balances", **Then** I see one card for each leave
   type with allocated, used, pending and available for this year. The numbers match My leave.
3. **Given** Home, **When** I look at "My leave requests", **Then** I see my 5 latest requests
   with dates, working days and status, and a link "See all my leave".
4. **Given** I am signed in as Kabir (Onboarding), **When** I look at "My tasks", **Then** I see
   my own open checklist tasks with their due dates. Each links to my checklist.
5. **Given** I am signed in as Sara (Active, no tasks), **When** I look at "My tasks", **Then** I
   see "You have no tasks."
6. **Given** I am signed in as Arjun, **When** I look at "My tasks", **Then** I see the open
   Manager tasks for my new hires, each with the new hire's name (Clarifications).
7. **Given** I am signed in as Arjun, **When** I open Home, **Then** I also see "Waiting for your
   approval" and "Off this week".
8. **Given** Sara has a pending request, **When** Arjun chooses "Approve" beside it on Home,
   **Then** it is approved in that one click, it leaves the list, and he stays on Home.
9. **Given** a pending request on Home, **When** Arjun chooses "Reject", **Then** he goes to the
   same reject step as in Approvals, where a comment is required.
10. **Given** more than 5 requests are waiting, **When** I look at "Waiting for your approval",
    **Then** I see the 5 oldest and a link "See all 12 in Approvals".
11. **Given** two of Arjun's direct reports have approved leave on days in this week, **When** he
    looks at "Off this week", **Then** he sees both, each with their dates. Nobody else is listed.
12. **Given** nobody on his team is off, **When** Arjun looks at "Off this week", **Then** he sees
    "Nobody on your team is off this week."
13. **Given** I am signed in as Priya, **When** I open Home, **Then** I also see "Headcount by
    department" and "Onboarding in progress".
14. **Given** "Headcount by department", **When** I look at it, **Then** I see the total number of
    people who are not Exited, and one bar with a number for each department, largest first.
15. **Given** "Onboarding in progress", **When** I look at it, **Then** I see how many people are
    onboarding and one row for each: % complete, overdue tasks and next task. Each links to that
    person's checklist.
16. **Given** I am signed in as Priya, **When** I look at "Waiting for your approval" and "Off
    this week", **Then** they cover the whole company, not only my own team (Clarifications).
17. **Given** I am signed in as Sara, **When** something asks for the approval, headcount or
    onboarding parts of Home, **Then** it is refused.

---

### User Story 4 - HR reads the activity log (Priority: P2)

Priya opens Activity log. She sees every change made in PeopleHub, newest first: when it happened,
who did it, what they did, to whom or what, and the values before and after. She narrows the list
by the person who made the change, by the kind of change and by date.

**Why this priority**: it is DA-2 and a row in the PRD's permission table (§5). The entries have
been written since phase 2. The screen is how HR answers "who changed this, and when?".

**Independent Test**: sign in as Sara and apply for leave. Sign in as Arjun and approve it. Sign
in as Priya, add an employee, then open Activity log. Find all three entries. Narrow the list to
Arjun, then to today. Sign in as Arjun and confirm he can't open the log.

**Acceptance Scenarios**:

1. **Given** I am signed in as Priya, **When** I open Activity log, **Then** I see the entries
   newest first. Each shows the date and time, who did it, what they did, and who or what it was
   about.
2. **Given** an entry for an edit, **When** I look at it, **Then** I see each changed field with
   its value before and after, for example "Job title: Engineer → Senior Engineer".
3. **Given** an entry for something new, such as a new employee or a leave request, **When** I
   look at it, **Then** I see the new values and no "before" values.
4. **Given** any entry, **When** I read it, **Then** people, departments and leave types show by
   name, and field names are in plain words. I see no ids and no code names.
5. **Given** the log, **When** I choose Arjun under "Who did it", **Then** I see only the changes
   Arjun made (Clarifications).
6. **Given** the log, **When** I choose a kind of change, such as "Approved leave", **Then** I see
   only entries of that kind.
7. **Given** the log, **When** I choose a "From" date and a "To" date, **Then** I see only entries
   from those days, both included.
8. **Given** two or three filters together, **When** I look at the list, **Then** every entry
   matches all of them.
9. **Given** filters that match nothing, **When** I look at the list, **Then** I see "No activity
   matches these filters" and a way to clear them.
10. **Given** more than 50 entries, **When** I reach the end of the page, **Then** I can go to
    older entries, and back to newer ones. My filters stay on.
11. **Given** I am signed in as Arjun or Sara, **When** I look at the menu, **Then** there is no
    Activity log. The address shows "You don't have access to this".
12. **Given** the sample data was just loaded, **When** Priya opens Activity log, **Then** she
    sees "No activity yet. Changes will show here as people make them."
13. **Given** any entry, **When** I look for a way to change or remove it, **Then** there is none.

---

### Edge Cases

- **No second copy:** phase 2 already copies the template tasks when HR adds someone. Nothing in
  this phase copies tasks. A person added before this phase went live already has their checklist
  [OB-1].
- **Overdue:** a task is overdue when it is open and its due date is before today, in the company
  time zone. A task due today is not overdue. A done task is never overdue, however late it was
  done [OB-2].
- **Due dates are calendar days:** a due date can fall on a weekend or a holiday. It doesn't move,
  as phase 2 set.
- **Next task:** the open task with the earliest due date. If two share a date, the one earlier in
  the checklist order. An overdue task can be the next task [OB-2].
- **Percentage:** done tasks divided by all tasks, as a whole number. It shows 100% only when
  every task is done [OB-2].
- **Tasks can be done in any order,** and before the join date. A task can be marked done when it
  is overdue.
- **Done is final:** a done task can't be reopened, and Active doesn't go back to Onboarding. The
  PRD names no undo [OB-3]. (006 adds an undo: see "Changed later, in 006".)
- **No IT role:** the sample company has no IT sign-in. HR Admins mark IT tasks done, as PRD §5
  says ("HR and IT tasks").
- **Either HR Admin:** any HR Admin can mark any HR or IT task. Tasks aren't given to one named
  person.
- **A new hire who never does their own tasks:** they stay Onboarding. Nobody else can mark a "New
  hire" task done (§5: "Own tasks"). HR can still exit them.
- **A new hire with no manager:** an HR Admin marks their Manager tasks done (Clarifications).
- **The manager is an HR Admin:** they mark the Manager tasks as that person's manager, and the
  HR and IT tasks as an HR Admin.
- **Manager changed during onboarding:** the person's manager at the moment of the click marks
  the open Manager tasks. Done tasks keep the name of whoever did them. The new hire moves to the
  new manager's Onboarding list.
- **Join date changed after the add:** due dates stay as they were. Phase 2's edit doesn't touch
  the checklist, and this phase doesn't change that.
- **A new manager or HR Admin who is still onboarding:** Onboarding shows their own checklist and,
  below it, the list of new hires they may see.
- **A new hire is exited:** they leave the Onboarding list. Their tasks stay as they are and can't
  be marked done. The message is "<Name> has left the company. Their checklist can't change."
  An Exited person is no one's direct report (phase 2), so their former manager can no longer
  open the checklist. An HR Admin still can.
- **Two people mark the same task at once:** the first wins. The second sees "This task is
  already done."
- **Two people finish the last two tasks at the same moment:** both are saved and the person ends
  up Active. A person is never left Onboarding with every task done.
- **A checklist with no tasks:** this happens only if the template was empty when the person was
  added. The page says "This checklist has no tasks." The person stays Onboarding. The sample
  template has 8 tasks, and no screen in this phase can empty it.
- **Finished checklists:** once a person is Active they leave the Onboarding list, and their
  profile no longer links to a checklist. The activity log keeps who did each task and when.
- **Rules checked at the moment of saving:** a button on screen may be out of date. Every rule is
  checked again when the task is saved.
- **"This week":** Monday to Sunday of the current week, in the company time zone. A person is
  off this week if they have Approved leave on any of those dates. Pending leave doesn't count.
- **Off this week, details:** a half day shows as "Half day". Exited people aren't listed. A
  person with two requests in the week shows once for each.
- **A Manager with no direct reports:** the team parts of Home show their empty messages.
- **An HR Admin's own request** is not in "Waiting for your approval", as in Approvals.
- **Approve from Home is the same approval:** the same balance check, the same refusals and the
  same messages as in phase 3. A refused approval leaves the person on Home with the message.
- **Home numbers follow the data:** nothing on Home is stored. Each number is worked out when the
  page loads, so it always matches My leave, Approvals and Onboarding.
- **One part of Home can't be loaded:** that part shows "Something went wrong" and "Try again".
  The other parts still show.
- **A department with nobody in it** still shows in the headcount, with 0.
- **Log entry by a person who has since exited,** or about a record since removed (a holiday):
  the entry stays and still shows the name it had.
- **Signing in and switching user** change no record, so they write no log entry [DA-2].
- **Reading is not logged:** opening the log, a checklist or Home writes no entry.
- **Contact details in the log:** an entry for a phone or emergency contact change shows those
  values. Only HR Admins can open the log, and they may see contact details anyway (phase 2).
- **Large company:** with 500 people and a few thousand log entries, each screen in this phase
  still loads in under 2 seconds.
- **Data can't be loaded:** each screen shows "Something went wrong" and "Try again", as in
  phase 1.

## Requirements *(mandatory)*

### Functional Requirements

**The checklist**

- **FR-001**: Every person added through "Add employee" already has a checklist copied from the
  template, with an owner and a due date for each task. Phase 4 MUST show these tasks and MUST
  NOT copy the template again, for anyone, at any time [OB-1; `002-people` FR-014].
- **FR-002**: A checklist page MUST show the person's name, join date and progress, then every
  task in checklist order. Each task shows its title, its owner (HR, IT, Manager or New hire),
  its due date, and "Overdue" if it is [OB-1, OB-2].
- **FR-003**: A done task MUST show who marked it done and on which date [OB-3].
- **FR-004**: The template itself is data. This phase MUST NOT add a screen for editing it
  (Clarifications).

**The Onboarding list**

- **FR-005**: Onboarding MUST show one row for each person whose status is Onboarding and whom
  the signed-in person may see: everyone for an HR Admin, direct reports for a Manager [OB-2, §5].
- **FR-006**: Each row MUST show the person's name, their manager (for HR Admins), their join
  date, % complete with "N of M done", the number of overdue tasks, and the next task with its
  title, owner and due date [OB-2].
- **FR-007**: Rows are in join date order, earliest first. Each row links to the person's
  checklist.
- **FR-008**: The numbers MUST be worked out like this [OB-2]:
  - **% complete**: done tasks divided by all tasks, rounded to a whole number. It is 100 only
    when every task is done. A checklist with no tasks shows no percentage.
  - **Overdue**: the number of open tasks with a due date before today in the company time zone.
  - **Next task**: the open task with the earliest due date, then the earliest in checklist
    order.
- **FR-009**: A person who is Onboarding MUST see their own checklist when they open Onboarding.
  If they are also a Manager or an HR Admin, they see the list of new hires below it.
- **FR-010**: The profile of an Onboarding person MUST show a link "View onboarding checklist"
  to the people who may open that checklist, and to nobody else.

**Marking a task done**

- **FR-011**: A person who may complete a task (FR-031) MUST be able to mark it done in one
  click, with no confirmation step [OB-3].
- **FR-012**: Marking a task done MUST record who did it and when [OB-3].
- **FR-013**: Only an open task of a person whose status is Onboarding can be marked done. A task
  that is already done is refused with "This task is already done." A task of an Exited person
  is refused.
- **FR-014**: A done task can't be reopened. There is no undo. (006 adds an undo and a reopen,
  owner, 5 Dec 2026: see "Changed later, in 006".)
- **FR-015**: When the last open task of a checklist is marked done, the person's status MUST
  change from Onboarding to Active in the same step. The task, the status and the log entry MUST
  succeed or fail together [OB-3; constitution, Principles IV and V].
- **FR-016**: The status MUST NOT change to Active in any other way, and MUST NOT change while
  any task is open. Two saves at the same moment MUST NOT leave a person Onboarding with every
  task done.
- **FR-017**: After the last task, the person who clicked sees "All tasks are done. <Name> is now
  Active." The new hire's menu no longer shows Onboarding, as phase 1 set.

**Home**

- **FR-018**: Home MUST show these parts, by role [DA-1]:

  | Part of Home | HR Admin | Manager | Employee |
  |---|---|---|---|
  | My leave balances | Yes | Yes | Yes |
  | My leave requests | Yes | Yes | Yes |
  | My tasks | Yes | Yes | Yes |
  | Waiting for your approval | Yes | Yes | No |
  | Off this week | Yes, whole company | Yes, direct reports | No |
  | Headcount by department | Yes | No | No |
  | Onboarding in progress | Yes | No | No |

- **FR-019**: "My leave balances" MUST show one card for each leave type the person sees in My
  leave, with allocated, used, pending and available for this year. It uses the same rule as
  phase 3, so the two screens never disagree [DA-1; `003-leave` FR-001 to FR-004].
- **FR-020**: "My leave requests" MUST show the person's 5 latest requests in the same order as
  My leave, each with leave type, dates, working days and status, and a link to My leave. With
  no requests it says "You have no leave requests yet." [DA-1]
- **FR-021**: "My tasks" MUST show the open onboarding tasks the signed-in person may mark done:
  a new hire's own tasks, a Manager's tasks for their new hires, and for an HR Admin the HR and
  IT tasks of every new hire plus the Manager tasks FR-031 lets them mark. Each row shows the
  task, the new hire (when it isn't the reader), the due date and "Overdue" if it is, earliest
  due date first. Each row links to the checklist. With none it says "You have no tasks." [DA-1]
  (Clarifications)
- **FR-022**: "Waiting for your approval" MUST show the pending requests the person may decide,
  oldest first: the same requests, in the same order, as Approvals. It shows at most 5, the total
  number, and a link to Approvals [DA-1; `003-leave` FR-016]. For an HR Admin this is every
  request they may decide (Clarifications).
- **FR-023**: Each row there MUST show the person, the leave type, the dates, the working days
  and the person's available days, with an "Approve" button and a "Reject" link. "Approve"
  approves in one click and keeps the person on Home. "Reject" opens phase 3's reject step
  [§2, "approves a request from the home page"; LV-5].
- **FR-024**: Approving from Home MUST go through the same rule and the same save as approving
  from Approvals. Phase 4 adds no second way to approve [`003-leave` FR-018 to FR-024].
- **FR-025**: "Off this week" MUST list each person the reader may see who has Approved leave on
  any date from Monday to Sunday of this week, with those dates and "Half day" if it is one,
  earliest first. A Manager sees direct reports. An HR Admin sees everyone (Clarifications).
  Exited people aren't listed [DA-1, §5 "View balances and leave history"].
- **FR-026**: "Headcount by department" MUST show the total number of people who are not Exited,
  and for each department its name and its number of such people [DA-1].
- **FR-027**: The headcount MUST be shown as one horizontal bar for each department, largest
  first, all in one colour, with the number printed beside each bar. The total is the headline
  number above the bars. The numbers MUST be readable as text, so nobody needs the bars or the
  colour to get them (`dataviz` skill; constitution, Principle VIII).
- **FR-028**: "Onboarding in progress" MUST show the number of people who are onboarding and one
  row for each, with the same name, % complete, overdue count and next task as the Onboarding
  list, and a link to Onboarding [DA-1, OB-2].
- **FR-029**: No number on Home may be stored. Each one MUST be worked out from the records when
  the page loads [§6; constitution, Principle IV].

**Permissions**

- **FR-030**: Every screen, every part of Home and every change in this phase MUST pass the one
  server-side permission check from phase 1 before anything is read or written. Each permission
  is tied to the person, task or request it was given for, as phase 2 set up. Phase 4 adds to
  that same check; it adds no second check (constitution, Principle II).
- **FR-031**: The check MUST give these answers:

  | Capability | HR Admin | Manager | Employee | Source |
  |---|---|---|---|---|
  | Open Home | Yes | Yes | Yes | 001 |
  | Open Onboarding | Yes | Yes | Only while their own status is Onboarding | 001 |
  | See the list of new hires | Everyone onboarding | Direct reports who are onboarding | No | OB-2 |
  | View a checklist | Anyone's | Own and direct reports' | Own only | OB-2, OB-3 |
  | Mark a "New hire" task done | Own only | Own only | Own only | §5 "Own tasks" |
  | Mark an "HR" or "IT" task done | Anyone's | No | No | §5 "HR and IT tasks" |
  | Mark a "Manager" task done | Direct reports'; and people with no manager (Clarifications) | Direct reports' | No | §5 "Own joiners" |
  | See "Waiting for your approval" on Home | Yes | Yes | No | DA-1, §5 |
  | See "Off this week" on Home | Whole company | Direct reports | No | DA-1, §5 |
  | See headcount and onboarding in progress on Home | Yes | No | No | DA-1 |
  | View the activity log | Yes | No | No | §5 |

- **FR-032**: Buttons, links and parts of Home a person can't use MUST be hidden, and the server
  MUST also refuse them. A refused request shows "You don't have access to this", as in phase 1
  [§5].
- **FR-033**: Permission says who may try. Whether the action is valid right now (the task is
  still open, the person is still Onboarding) is decided by the rules in FR-013 to FR-016. Both
  are checked on the server.
- **FR-034**: Every row of FR-031 MUST have an automated check for every role, written before the
  rule. The checks MUST include: each task owner against each role; a Manager and a new hire who
  is not their report; a Manager and their report's new hire; a new hire and another new hire's
  task; an HR Admin and someone else's "New hire" task; a new hire with no manager; an HR Admin
  who is the new hire's manager; an Exited person of each role (constitution, Principle III).

**Activity log**

- **FR-035**: Marking a task done MUST write exactly one activity log entry: who did it, what
  they did, the task and the new hire, the values before and after, and when. When it is the
  last task, that same entry also records the status before and after [DA-2; constitution,
  Principle V].
- **FR-036**: The change and its log entry MUST succeed or fail together. Marking a task done
  MUST go through the one shared way of saving from phase 2. A refused change writes no entry.
- **FR-037**: After this phase, every kind of change a person can make in PeopleHub MUST have a
  log entry: the four from phase 2, the ten from phase 3 and the one from this phase. An
  automated check MUST fail if any change can be saved without one [DA-2; §7 "writes are
  logged"].
- **FR-038**: The Activity log screen MUST list entries newest first. Each entry shows the date
  and time in the company time zone, who did it, what they did, who or what it was about, and
  the values before and after [DA-2].
- **FR-039**: Entries MUST be readable by an HR person. Each kind of change has a plain name,
  such as "Added an employee" or "Approved leave". Each field has a plain label. People,
  departments and leave types show by name, never by id.
- **FR-040**: HR MUST be able to filter the log by who did it, by kind of change, and by a "From"
  and "To" date. Filters work together. A "Clear filters" link removes them [DA-2] (Clarifications).
- **FR-041**: The log shows 50 entries on a page, with links to older and newer entries that keep
  the filters.
- **FR-042**: Nobody can change or remove a log entry through PeopleHub.
- **FR-043**: Only an HR Admin can open the log or read any entry [§5].

**Rules and their checks**

- **FR-044**: These MUST be pure rules with automated checks, written before the rules and seen
  to fail first: % complete, overdue, next task, when a task can be marked done, when a person
  becomes Active, the tasks in "My tasks", the dates of "this week", who is off this week, and
  the headcount (constitution, Principle III).
- **FR-045**: The checks MUST include both sides of each boundary:
  - 0 of 8, 1 of 8, 7 of 8 and 8 of 8 done; a checklist with no tasks;
  - a task due yesterday, today and tomorrow; a done task with a past due date;
  - two open tasks with the same due date; the next task when one is overdue;
  - the last task (the person becomes Active) and the one before it (they don't);
  - a task that is already done; a task of an Exited person;
  - a week that starts on Monday and ends on Sunday; today as a Monday and as a Sunday;
  - leave that ends on this Monday, starts on this Sunday, ends last Sunday and starts next
    Monday; leave that covers the whole week; Pending, Rejected and Cancelled leave;
  - a department with nobody; Exited people left out of the headcount.

**Stored data**

- **FR-046**: This phase adds no new kind of record. If the plan finds it needs a change to how
  data is stored, that change MUST work with the code already live, because one database serves
  the laptop and the live site (001 decision Y1, 2026-12-04).

**Input and screens**

- **FR-047**: The server MUST check every input, whatever the screen did: that the task exists,
  that filter values are real people, known kinds of change and real calendar dates [§6]. A
  filter value that makes no sense is ignored or shows a plain message, never a crash.
- **FR-048**: Every screen and every part of Home MUST have a loading, empty and error state. The
  log also has a "no results" state (constitution, Principle VIII).
- **FR-049**: "Today", "this week" and every date in this phase are calendar dates in the company
  time zone [§6].
- **FR-050**: No screen or record in this phase may hold salary or government ID numbers [§3].
- **FR-051**: The three placeholder lines from phase 1 (Home, Onboarding, Activity log) MUST be
  gone. HR assistant keeps its placeholder until phase 5.
- **FR-052**: Every page in this phase MUST have a browser tab title: the page's heading, then
  " · PeopleHub", as phase 1 set and phases 2 and 3 kept (`002-people` FR-041; `003-leave`
  FR-059).

### Key Entities *(include if feature involves data)*

Phase 4 adds no new kind of record. It uses seven of the nine from phase 1.

- **Onboarding task**: one item on a new hire's checklist. Title, owner (HR, IT, Manager, New
  hire), place in the order, due date, who marked it done and when. This phase reads them and
  marks them done. Template tasks are not read or changed in this phase.
- **Employee**: read for names, managers, departments and status. This phase changes one thing:
  status goes from Onboarding to Active when the checklist is finished.
- **Activity log entry**: who did what to which record, the values before and after, and when.
  Written for each task marked done. Read, for the first time, by the Activity log screen.
- **Leave type, leave allocation, leave request, holiday**: read only, for the Home balances,
  requests, approvals and "Off this week". Approving from Home changes a request through phase
  3's own rule.
- **Department**: read only, for the headcount.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The three role walkthroughs work on the live URL [§7]:
  - **Employee**: Kabir signs in, sees his balances, requests and tasks on Home, and marks one of
    his tasks done.
  - **Manager**: Arjun signs in, approves a request from Home, sees who is off this week, and
    marks a Manager task done for Kabir.
  - **HR Admin**: Priya signs in, reads the headcount, adds an employee, sees that person's
    checklist, marks an HR task done, and finds every step above in the activity log.
- **SC-002**: A manager approves a request in under 30 seconds, starting from Home [§2].
- **SC-003**: 100% of the people added through "Add employee" have a checklist with an owner and
  a due date on every task, and 0 have more than one copy of it [§2, OB-1].
- **SC-004**: HR sees every new hire's % complete, overdue count and next task on one screen,
  with no click on a row [OB-2].
- **SC-005**: When the last task is marked done, the person shows as Active on the next screen
  anyone opens. 0 people are Onboarding with every task done, and 0 are Active with a task open.
- **SC-006**: After any run of changes across phases 2, 3 and 4, the number of new activity log
  entries equals the number of changes saved. Zero changes are missing an entry [§7].
- **SC-007**: HR finds a given change in the log (who made it and when) in under 30 seconds,
  using the filters.
- **SC-008**: 100% of the answers in FR-031 have an automated check for all three roles, and all
  pass.
- **SC-009**: 100% of the rules in FR-044 have automated checks on both sides of each boundary in
  FR-045, and all pass.
- **SC-010**: Signed in as Sara, 0 of the Manager-only and HR-only parts and actions work. Signed
  in as Arjun, 0 of the HR-only ones work, and 0 actions work on new hires outside his team. This
  holds by button and by typed address.
- **SC-011**: Every number on Home matches the same number on My leave, Approvals and Onboarding,
  in 100% of the checks made in the walkthroughs.
- **SC-012**: Home, Onboarding, a checklist and Activity log each load in under 2 seconds with
  500 employees [§6].
- **SC-013**: 0 refused or invalid requests end in a crash or a blank page.

## Assumptions

- **"New hire" means a person whose status is Onboarding.** OB-2's "one row per new hire" is one
  row for each such person. The join date doesn't decide it.
- **"Own joiners" means the Manager tasks of a manager's direct reports.** This is the rule phase
  1 wrote for the permission check. A manager can't mark HR, IT or New hire tasks.
- **A new hire sees their whole checklist,** not only their own tasks. The PRD's goal is a
  checklist where every task has a visible owner and due date (§2).
- **One click, no undo.** OB-3 says a task is marked done. It names no reopening and no way back
  from Active.
- **Marking is a tick, not a check.** PeopleHub doesn't verify the work. Marking "Add your phone
  number and emergency contact" done doesn't look at the profile.
- **One log entry for the last task.** The task and the status change are one change by one
  person at one moment, so they share an entry, as "Add employee" and its tasks do in phase 2.
- **The home page is three, five or seven parts.** DA-1 says Manager "adds" and HR "adds", so
  each role keeps the parts of the role before it.
- **"My requests" are leave requests.** They are the only kind of request in the PRD.
- **Tasks are marked done on the checklist page only.** Home's "My tasks" links there. Approvals
  are the one action on Home, because the PRD's 30-second goal names the home page (§2).
- **"Off this week" shows names and dates, not the leave type.**
- **Headcount counts Onboarding and Active people.** Exited people have left.
- **No template screen.** HR changes the template as data, not through a screen in this phase
  (Clarifications).
- **No messages are sent.** Notifications are out of scope in the PRD (§3). People see new tasks
  and overdue tasks when they open the screens.
- **Sample data.** The sample company from phase 1 is enough: 8 template tasks and 5 new hires
  with 40 checklist tasks, some done and some overdue. The activity log starts empty and fills as
  people use the app. Phase 4 needs no new sample records.
- **Tasks done in the sample data have no log entry.** The seed sets them directly. Only changes
  made in the app are logged.
- **One database for the laptop and the live site.** This phase expects no change to how data is
  stored, or at most one that the live code doesn't notice (FR-046).
- **Out of scope for this phase:** the HR assistant and the leave policy text (phase 5). Also
  out: editing the template, adding or removing a task on one person's checklist, changing a
  task's owner or due date, reopening a task, giving a task to one named person, an IT role,
  moving due dates when the join date changes, a list of finished checklists, notifications and
  reminders, a team calendar, charts over time, exporting the log, searching the log by text,
  and logging sign-ins or page views. None of these is in OB-1 to OB-3, DA-1 or DA-2.
