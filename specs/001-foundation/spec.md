# Feature Specification: Foundation (Phase 1)

**Feature Branch**: `feature/001-foundation`
**Created**: 2026-12-03
**Status**: Draft
**Input**: User description: "Phase 1 of PeopleHub: Foundation. A live URL where anyone can sign in
as a sample user and see the home page shell for that user's role. Demo sign-in, role shells, one
permission check, data foundation with sample data, deployed with a version check."

**Source**: PeopleHub PRD v1.0, §5 Roles and permissions, §6 Technical approach, §7 phase 1,
§8 Assumptions. Tags such as [§5] show where each requirement comes from.

## Clarifications

### Session 2026-12-03

- Q: Who sees which menu sections? → A: As drafted in FR-007, but an Employee sees Onboarding only
  while their status is Onboarding.
- Q: Can exited employees sign in? → A: No. They are not on the sign-in list and have no rights.
  HR still sees their records.
- Q: Which country, time zone and holiday years? → A: India, India Standard Time, with holidays
  and yearly allocations for 2026 and 2027.
- Q: Who is on the sign-in list? → A: Priya, Arjun and Sara first, then 3 labelled edge-case
  users: 6 in total.
- Q: Who can open the status address? → A: Anyone. It shows only the version and "healthy" or
  "can't reach data": no counts, names or settings.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in as a sample user and see my role's home (Priority: P1)

Anyone with the link opens PeopleHub and sees a list of sample people, grouped by role. They pick
one, for example "Sign in as Priya, HR Admin". They land on a home page that shows the app name,
who they are, their role, and a menu with only the sections that role may use. Each section is a
placeholder that says which phase adds it. "Switch user" takes them back to the list.

**Why this priority**: this is the exit test for phase 1 ("live URL shows each role's shell",
§7). Every later phase is built inside this shell.

**Independent Test**: open the live URL, sign in as Priya, Arjun and Sara in turn, and check the
name, role and menu each time.

**Acceptance Scenarios**:

1. **Given** nobody is signed in, **When** I open any page, **Then** I see the sign-in list.
2. **Given** the sign-in list, **When** I choose "Sign in as Priya, HR Admin", **Then** I see
   "Priya", "HR Admin" and the HR Admin menu.
3. **Given** I am signed in as Arjun (Manager), **When** I look at the menu, **Then** I see the
   Manager sections and no HR-only sections.
4. **Given** I am signed in as Sara (Employee, Active), **When** I look at the menu, **Then** I see
   only the Employee sections, and no Onboarding section.
5. **Given** I am signed in as the sample employee who is onboarding, **When** I look at the menu,
   **Then** I also see Onboarding.
6. **Given** I am signed in as anyone, **When** I choose "Switch user" and pick someone else,
   **Then** the name, role and menu change straight away. Nothing from the previous person stays
   on screen.
7. **Given** I am signed in, **When** I open a menu section, **Then** I see a placeholder that
   names the phase that adds it, for example "Leave arrives in phase 3".

---

### User Story 2 - Only allowed actions, checked every time (Priority: P1)

Every time someone asks to see or change something, PeopleHub checks one set of permission rules
first. The rules match the role table in PRD §5 exactly. If the answer is no, the person sees a
plain "You don't have access to this" page with a way back home. That includes typing an address
by hand.

**Why this priority**: the PRD and the constitution make this rule non-negotiable. Every later
phase depends on it, so it has to be correct before any feature uses it [§5].

**Independent Test**: run the automated permission checks, which cover every cell of the §5
table. Then sign in as Sara and type the address of an HR-only section.

**Acceptance Scenarios**:

1. **Given** I am signed in as Sara (Employee), **When** I type the address of the Activity log,
   **Then** I see "You don't have access to this" and a link home. I don't see a crash or a blank
   page.
2. **Given** I am signed in as Arjun (Manager), **When** something asks to view the leave history
   of someone who is not his direct report, **Then** the rules refuse it.
3. **Given** I am signed in as Sara, **When** something asks to view another employee's
   balances, **Then** the rules refuse it.
4. **Given** I am signed in as Priya (HR Admin), **When** something asks to approve her own leave
   request, **Then** the rules refuse it [§4.2 LV-5].
5. **Given** any role and any section, **When** the menu is drawn, **Then** it shows a section
   only if the rules allow that role to open it.

---

### User Story 3 - A realistic sample company, loaded with one command (Priority: P2)

The owner loads a full sample company from scratch with one command. It has about 150 people in
several departments, a full reporting tree, and the leave types and holidays HR will use. The
same command restores a clean state before a demo.

**Why this priority**: phases 2 to 5 need realistic data, including the awkward cases, to build
and demo against [§7, §8].

**Independent Test**: run the load command on an empty database. Count the people, departments,
leave types and holidays, and look for each edge case below.

**Acceptance Scenarios**:

1. **Given** an empty database, **When** the owner runs the load command, **Then** all nine kinds
   of records exist, and the sample data matches the numbers in the Key Entities section.
2. **Given** a loaded database, **When** the owner runs the command again, **Then** it ends with
   the same clean sample data. Nothing is duplicated.
3. **Given** the sample data, **When** I check it, **Then** it includes: a manager with no manager,
   an employee who is onboarding, an exited employee, and a manager with exactly 12 direct
   reports.

---

### User Story 4 - Know which version is live (Priority: P3)

After a deploy, the owner can open a status address and see which version is running and whether
the app is healthy.

**Why this priority**: each phase ends with a deploy (§7). The owner needs to know when the new
version is actually live before demoing.

**Independent Test**: deploy, then open the status address and compare its version with the
version just shipped.

**Acceptance Scenarios**:

1. **Given** a new version was just deployed, **When** I open the status address, **Then** it
   shows that version and says the app is healthy.
2. **Given** the app can't reach its data, **When** I open the status address, **Then** it says
   so plainly instead of reporting healthy.

---

### Edge Cases

- **Not signed in:** any page except sign-in and the status address sends you to the sign-in list.
- **Exited employee:** they are not offered on the sign-in list. If a session for them still exists
  (for example, HR exits them while they are signed in), every request is refused and they go back
  to sign-in. HR still sees their records [§4.1 ER-2].
- **Manager with no manager:** they can sign in and use the Manager shell. Their own leave requests
  later go to HR [§4.2 LV-5].
- **HR Admin as an employee:** Priya can also apply for her own leave, but she can never approve it
  [§5, §4.2 LV-5].
- **Indirect reports:** a manager's rights cover direct reports only, not their reports' reports
  [§5].
- **Unknown address:** a "Page not found" page with a link home. Never a crash.
- **Two people in two browsers:** each browser keeps its own signed-in person. Switching user in
  one doesn't affect the other.
- **Stale page after switching:** content from the previous person never shows after a switch,
  even when using the browser's Back button.

## Requirements *(mandatory)*

### Functional Requirements

**Demo sign-in**

- **FR-001**: The system MUST show a sign-in page listing sample users by role. Each entry reads
  "Sign in as <name>, <role>" [§5].
- **FR-002**: The list MUST show exactly 6 people: Priya (HR Admin), Arjun (Manager) and Sara
  (Employee) first. Then come 3 edge-case users, each with a short label saying what makes them
  special: a manager with no manager, an employee who is onboarding, and the manager with 12 direct
  reports.
- **FR-003**: Choosing an entry MUST sign that person in with no password [§5].
- **FR-004**: A "Switch user" action MUST be on every page once someone is signed in. It ends the
  session and returns to the sign-in list.
- **FR-005**: The sign-in page MUST state that this is a demo with sample data only [§8 risks].

**Role shells**

- **FR-006**: Every signed-in page MUST show the app name, the signed-in person's name and their
  role. On a narrow window, these MAY sit behind one menu button, together with the menu and
  "Switch user".
- **FR-007**: The menu MUST show only the sections the permission rules allow for that role, as
  follows (from §4 and §5, confirmed in Clarifications):

  | Section | HR Admin | Manager | Employee | Added in |
  |---|---|---|---|---|
  | Home | Yes | Yes | Yes | Phase 1 (shell); content in phase 4 |
  | People (directory) | Yes | Yes | Yes | Phase 2 |
  | My leave | Yes | Yes | Yes | Phase 3 |
  | Approvals | Yes (all) | Yes (direct reports) | No | Phase 3 |
  | Leave settings | Yes | No | No | Phase 3 |
  | Onboarding | Yes | Yes (own joiners) | Only while their status is Onboarding (own tasks) | Phase 4 |
  | Activity log | Yes | No | No | Phase 4 |
  | HR assistant | Yes | Yes | Yes | Phase 5 |

- **FR-008**: Each section MUST open a placeholder that names the phase that adds it.

**Permission rules**

- **FR-009**: Every request to see or change data MUST pass one server-side permission check
  before anything is read or written. The PRD names it `can(user, action, target)` [§5].
- **FR-010**: The rules MUST match the §5 table exactly:

  | Capability | HR Admin | Manager | Employee |
  |---|---|---|---|
  | Add, edit, exit employees | Yes | No | No |
  | Apply for and cancel own leave | Yes | Yes | Yes |
  | Approve or reject leave | All | Direct reports | No |
  | View balances and leave history | All | Direct reports | Self |
  | Configure leave types and holidays | Yes | No | No |
  | Complete onboarding tasks | HR and IT tasks | Own joiners | Own tasks |
  | View activity log | Yes | No | No |

- **FR-011**: The rules MUST refuse anyone approving their own leave request, whatever their role
  [§4.2 LV-5].
- **FR-012**: The rules MUST treat an exited person as having no rights. Exited people MUST NOT
  appear on the sign-in list. HR Admins keep full access to exited people's records.
- **FR-013**: A refused request MUST show "You don't have access to this" and a link home, with
  no crash or blank page. This also applies to addresses typed by hand.
- **FR-014**: The menu MUST be built from the same rules. It MUST NOT hide anything the rules
  allow, or show anything they refuse [§5].
- **FR-015**: Every cell of the §5 table, plus FR-011 and FR-012, MUST have an automated check.
  The checks are written before the rules and seen to fail first (constitution, Principle III).
  They MUST include "Manager, someone not their report" and "Employee, someone else".

**Data foundation**

- **FR-016**: The system MUST hold the nine kinds of records named in §6: departments, employees,
  leave types, leave allocations, leave requests, holidays, onboarding tasks, activity log, and
  policy documents.
- **FR-017**: The data MUST enforce the rules that protect it: each work email is unique, nobody
  is their own manager, and every employee has one role and one status (Onboarding, Active,
  Exited) [§4.1 ER-1, ER-4].
- **FR-018**: Leave balances MUST NOT be stored anywhere. Later phases compute them from
  allocations and requests (constitution, Principle IV).
- **FR-019**: One command MUST load the sample company into an empty or used database and leave it
  in the same clean state every time.
- **FR-020**: The sample data MUST NOT hold salary or government ID numbers, and MUST NOT describe
  real people [§3].
- **FR-021**: Dates MUST be calendar dates in one company time zone, India Standard Time [§6].

**Deployment**

- **FR-022**: The app MUST run on the live URL after each deploy [§7].
- **FR-023**: A public status address MUST show only the running version and either "healthy" or
  "can't reach data". It MUST NOT show names, record counts or settings.

### Key Entities *(include if feature involves data)*

- **Department**: a named team, for example Engineering or Finance. The sample data has about 6
  (assumed).
- **Employee**: one person. Holds name, work email, job title, department, manager, role (HR Admin,
  Manager, Employee), status (Onboarding, Active, Exited), join date, phone and emergency contact.
  The sample data has about 150, including Priya, Arjun (5–12 reports) and Sara (Arjun's report),
  and all four edge cases [§2, §4.1, §8].
- **Leave type**: a kind of leave with a yearly allowance: Annual 18, Sick 10, Casual 6, Unpaid
  (no allowance) [§8].
- **Leave allocation**: how many days of one leave type one employee gets for a year. Granted on
  1 January, with no carry-forward [§8]. The sample data holds allocations for 2026 and 2027.
- **Leave request**: dates, type, half day, reason, status and approver. Phase 3 adds the screens.
  The sample data may hold a few requests for later demos (assumed).
- **Holiday**: one company holiday date and name. The sample data holds India's public holidays for
  2026 and 2027, including 26 January (Republic Day).
- **Onboarding task**: one checklist item for a new hire: owner (HR, IT, Manager, New hire), due
  date, done by and done at [§4.3]. The onboarding sample employee has their checklist.
- **Activity log entry**: who did what to which record, the values before and after, and when
  [§4.4 DA-2]. It starts empty.
- **Policy document**: the leave policy text the HR assistant reads in phase 5. The sample data
  holds one short policy (assumed).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor signs in as any sample user in 2 clicks and under 10 seconds.
- **SC-002**: In a walkthrough of Priya, Arjun and Sara, 3 of 3 see their own name, role and
  exactly the menu in FR-007.
- **SC-003**: 100% of the §5 table's cells, plus self-approval and exited users, have an automated
  check, and all pass.
- **SC-004**: Across every section address for every role, 0 refused requests end in a crash or a
  blank page.
- **SC-005**: Loading the sample company from empty takes one command and under 2 minutes, and
  gives the same result when run twice (assumed limit).
- **SC-006**: Every page loads in under 2 seconds with the sample company scaled to 500 employees
  [§6].
- **SC-007**: Within 1 minute of a deploy finishing, the status address shows the new version.

## Assumptions

- Sign-in needs no password, and it is not real security. The PRD accepts this because the data
  is sample-only [§5, §8].
- The company is in India and uses India Standard Time, confirmed on 2026-12-03 [§8]. Sample
  holidays and allocations cover 2026 and 2027, so leave after New Year counts correctly.
- A signed-in session lasts until "Switch user" or until the browser is closed (assumed).
- A manager's rights cover direct reports only, not indirect ones [§5].
- HR Admins are employees too: they apply for their own leave like anyone else [§5].
- Where the onboarding template is stored is a planning decision. It must be editable data
  (constitution, Principle VI).
- The status address is public so the host can check it after each deploy, confirmed on
  2026-12-03.
- The menu sections and their order in FR-007 come from §4 and §5, confirmed on 2026-12-03.
  Phase 4 may refine Home.
- Out of scope for this phase: adding or editing employees, leave screens, onboarding screens,
  dashboard numbers, the activity log screen, the HR assistant, real sign-in, single sign-on,
  and notifications.

## Changed by later modules

This spec describes phase 1 as built. Later specs changed these points; their specs hold the rule
now in force.

- **Sign-in list (FR-001, FR-002, FR-005)**: people HR adds also appear on the list (006, Story 8
  check 7). The page says what each person can try, in demo order, and has a **Reset demo data**
  button (006, Story 9 checks 1 and 2). Each person shows as a card that signs in with one click
  (006, Story 11 checks 5 and 26).
- **Menu (FR-007)**: managers get **My team** (006, Story 8 check 1), and everyone gets a
  **My profile** link (006, Story 10 check 17). HR's Approvals list first shows requests from
  people with no manager and from HR's own team (006, Story 8 check 6). Who may approve is
  unchanged.
- **Placeholders (FR-008)**: phases 2 to 5 replaced each placeholder with its section.
- **Clean state (User Story 3)**: Reset demo data on the sign-in page loads the same sample
  company as `npm run db:seed` (006, Story 9 check 1).
