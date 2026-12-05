# Feature Specification: Leave (Phase 3)

**Feature Branch**: `feature/003-leave`
**Created**: 2026-12-04
**Status**: Draft
**Input**: User description: "PRD phase 3 'Leave': balances, apply, approve, cancel and settings.
Rule tests pass and the full flow works. Cover LV-1 to LV-7 and the PRD §5 rows they need. Build on
001-foundation and 002-people. Balances are never stored. Approval and its balance check happen
together."

**Source**: PeopleHub PRD v1.0, §4.2 (LV-1 to LV-7), §5 Roles and permissions, §6 design decisions,
§7 phase 3, §8 working assumptions. Tags such as [LV-1] show where each requirement comes from.

**PRD requirements covered**: LV-1, LV-2, LV-3, LV-4, LV-5, LV-6, LV-7.
**Touched but not finished here**: DA-2 (this phase writes log entries; the log screen is phase 4).

**Builds on**: `specs/001-foundation` and `specs/002-people`. Those phases gave us the sign-in
list, the menu, the one permission check, the one shared way of saving a change with its log
entry, the nine kinds of records, the sample company and the People screens. This phase replaces
three placeholders with real screens: My leave, Approvals and Leave settings.

## Changed in 006

Module 006 (`specs/006-ui-polish/spec.md`) changed some rules and screens below, each from a red
PRD line of 5 Dec 2026. Where they differ, 006 holds:

- HR's Approvals list shows only requests from people with no manager and from HR's own team.
  "See all waiting requests" shows the rest. Who may approve is unchanged (Story 8, check 6;
  FR-016).
- An approver can undo an approval from its notice, add an optional note, and approve several
  requests at once (Story 10, checks 1 and 14; Story 11, check 3; FR-024, "Decisions are final").
- HR can record leave for someone, approved at once, and cancel anyone's leave (Story 10, check 6;
  FR-007, FR-028, FR-045, "Only the person cancels").
- Leave that has started can be ended early (Story 10, check 13; FR-027).
- Leave across New Year is sent as one request and saved as one per year (Story 10, check 18;
  FR-014, Edge Cases).
- Someone who joins during the year gets days only for the months left (Story 9, check 4;
  "Granted in full on 1 January").
- Each balance card shows how its number is worked out (Story 9, check 6; FR-001).
- The approver can approve or reject on the person's leave page (Story 10, check 5; FR-031).

## Clarifications

### Session 2026-12-04

- Q: What does "yearly allocations" mean? → A: A person's own allocation counts if they have one.
  If not, the leave type's days per year counts. HR can set a type's days for everyone for one
  year (this year or next) in one step. There is no screen for one person's allocation.
- Q: What about leave across New Year, and which year do the cards show? → A: One request stays
  inside one calendar year. Across New Year, the person makes two requests. Cards show this year,
  with a switch to next year.
- Q: Can a person apply for dates in the past? → A: Yes, back to 1 January of this year. The
  approver still decides.
- Q: What happens to requests already made when HR changes a holiday or an allocation? → A: Every
  count follows the current holidays and allocations. Available may go below zero. It shows as a
  negative number, and the person can't apply for that type until it is zero or more.
- Q: Where does a manager or HR see one person's balances and history? → A: A "View leave" link
  on the person's profile. It opens their cards and history, with no apply or cancel buttons.
- The smaller points the spec assumed without asking were all accepted. They are in Edge Cases and
  Assumptions below.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my leave balances (Priority: P1)

Sara (Employee) opens My leave. She sees one card for each leave type. Each card shows four
numbers for this year: allocated, used, pending and available. Below the cards she sees her own
requests, newest first, each with its dates, working days and status.

**Why this priority**: "no manual leave maths" is a goal in the PRD (§2). Every other story starts
from these numbers.

**Independent Test**: sign in as Sara and open My leave. Check each card against her allocation
and her requests in the sample data. Sign in as Kabir and as Priya and do the same.

**Acceptance Scenarios**:

1. **Given** I am signed in as anyone, **When** I open My leave, **Then** I see one card for each
   active leave type, in the order HR set.
2. **Given** I have 18 Annual days for this year, 3 approved days and 2 pending days, **When** I
   look at the Annual card, **Then** it shows allocated 18, used 3, pending 2 and available 13.
3. **Given** a leave type with no yearly allowance (Unpaid), **When** I look at its card, **Then**
   allocated and available say "No limit", and used and pending show days as usual.
4. **Given** I have no requests, **When** I look below the cards, **Then** I see "You have no
   leave requests yet."
5. **Given** I have requests, **When** I look below the cards, **Then** each row shows the leave
   type, the dates, the working days, the status and, if someone decided it, who and their
   comment.
6. **Given** I have an allocation for next year, **When** I choose next year, **Then** the cards
   show next year's numbers (Clarifications).
7. **Given** I was added in phase 2 and have no allocation of my own, **When** I open My leave,
   **Then** each card uses the leave type's days per year as my allocation (Clarifications).

---

### User Story 2 - Apply for leave (Priority: P1)

Sara chooses "Apply for leave". She picks a leave type, a start date and an end date, ticks "Half
day" if she needs one, and can add a reason. Before she submits, the form tells her how many
working days the request uses. If the request breaks a rule, the form says which rule and keeps
what she typed. If not, the request is saved as Pending, and her pending and available numbers
change at once.

**Why this priority**: applying is the start of the "full flow" that phase 3 must show (§7).

**Independent Test**: sign in as Sara. Apply for two days that span a weekend and check the count.
Try each of the three refusals in LV-4. Then apply for valid dates and check the card.

**Acceptance Scenarios**:

1. **Given** the apply form, **When** I choose Thursday to the next Monday with no holiday between,
   **Then** I see "This request uses 3 working days" before I submit.
2. **Given** the apply form, **When** a company holiday falls on a weekday inside my dates,
   **Then** the count leaves that day out.
3. **Given** the apply form, **When** I choose one working day and tick "Half day", **Then** the
   count is 0.5.
4. **Given** I have 13 Annual days available, **When** I submit a valid 2-day Annual request,
   **Then** I see it in my list as Pending, and the card shows pending up by 2 and available 11.
5. **Given** I already have a pending or approved request for 3 to 5 March, **When** I apply for
   5 to 6 March, **Then** nothing is saved and I see a message that names the dates I already
   have.
6. **Given** I have 2 Annual days available, **When** I apply for 3 Annual days, **Then** nothing
   is saved and I see "You have 2 Annual days available. This request needs 3."
7. **Given** I choose a Saturday and Sunday only, or one holiday, **When** I submit, **Then**
   nothing is saved and I see "These dates have no working days. Choose other dates."
8. **Given** I have exactly 2 Annual days available, **When** I apply for exactly 2, **Then** the
   request is saved.
9. **Given** I tick "Half day" and choose different start and end dates, **When** I submit,
   **Then** nothing is saved and I see "A half day must start and end on the same day."
10. **Given** an end date before the start date, **When** I submit, **Then** nothing is saved and
    I see "The end date can't be before the start date."
11. **Given** I submit a valid request, **When** the activity log is checked, **Then** it holds
    one new entry: me, "applied for leave", the request's details, and the time.
12. **Given** something asks to apply for leave in another person's name, **When** the server
    checks it, **Then** it is refused. This holds for HR Admins and Managers too.

---

### User Story 3 - Approve or reject a request (Priority: P1)

Arjun (Manager) opens Approvals. He sees the pending requests from his direct reports. Each row
shows who asked, the leave type, the dates, the working days, the reason, and how many days that
person has available. He chooses "Approve", and the request is approved in that one click. Or he
chooses "Reject", types a comment, and confirms. Priya (HR Admin) sees every pending request in
the company except her own, including requests from people with no manager.

**Why this priority**: the PRD's success measure is a fast approval (§2). Approval is also where
two decisions at the same moment could overspend a balance (§6).

**Independent Test**: sign in as Sara and apply. Sign in as Arjun and approve it. Check Sara's
card and her status on Arjun's profile. Repeat with a rejection. Sign in as Vikram, apply, and
confirm only an HR Admin can decide it.

**Acceptance Scenarios**:

1. **Given** I am signed in as Arjun, **When** I open Approvals, **Then** I see pending requests
   from my direct reports only, oldest first.
2. **Given** I am signed in as Priya, **When** I open Approvals, **Then** I see every pending
   request except my own. Each row names the person's manager, or says "No manager".
3. **Given** a pending request from Sara, **When** Arjun chooses "Approve", **Then** the request
   is Approved with no further step, and it leaves his list.
4. **Given** Sara's request was approved, **When** Sara opens My leave, **Then** the days have
   moved from pending to used, and the request shows "Approved by Arjun Mehta".
5. **Given** a pending request, **When** Arjun chooses "Reject" and gives no comment, **Then**
   nothing changes and he sees "Enter a comment to say why you are rejecting this request."
6. **Given** a pending request, **When** Arjun rejects it with a comment, **Then** the request is
   Rejected, Sara sees the comment, and her pending days are available again.
7. **Given** Arjun has his own pending request, **When** he opens Approvals, **Then** his own
   request is not there. A typed request to approve it is refused.
8. **Given** Vikram has no manager and a pending request, **When** Priya opens Approvals, **Then**
   she sees it and can decide it. No Manager sees it.
9. **Given** Priya (HR Admin) has a pending request, **When** she tries to approve it herself,
   **Then** it is refused. The other HR Admin, or her manager, can decide it.
10. **Given** a person's allocation no longer covers a pending request, **When** someone chooses
    "Approve", **Then** nothing changes and they see how many days the person has and how many
    the request needs.
11. **Given** one person has two pending requests that together need more days than they have,
    **When** two approvers approve both at the same moment, **Then** exactly one is approved and
    the other is refused with the balance message.
12. **Given** a request that is no longer Pending, **When** someone tries to approve or reject it,
    **Then** nothing changes and they see "This request is no longer pending."
13. **Given** I am signed in as Sara (Employee), **When** I look at the menu, **Then** there is no
    Approvals. The address shows "You don't have access to this".
14. **Given** Arjun tries to decide a request from someone who is not his direct report, **When**
    the server checks it, **Then** it is refused. This holds for his reports' own reports too.
15. **Given** an approval or a rejection is saved, **When** the activity log is checked, **Then**
    it holds one new entry with the status before and after, who decided, and the comment.
16. **Given** there is nothing to decide, **When** I open Approvals, **Then** I see "No requests
    are waiting for you."

---

### User Story 4 - Cancel my request (Priority: P2)

Sara opens My leave and chooses "Cancel request" beside a request. She can cancel a Pending
request at any time. She can cancel an Approved request only before its start date. Her numbers
change at once.

**Why this priority**: plans change. Without cancel, days stay locked and HR has to fix balances
by hand, which the PRD wants to end (§2).

**Independent Test**: sign in as Sara. Cancel a pending request and check the card. Cancel an
approved request that starts tomorrow. Try to cancel one that starts today.

**Acceptance Scenarios**:

1. **Given** I have a Pending request, **When** I choose "Cancel request" and confirm, **Then** it
   is Cancelled and its days go from pending back to available.
2. **Given** I have an Approved request that starts tomorrow or later, **When** I cancel it,
   **Then** it is Cancelled and its days go from used back to available.
3. **Given** I have an Approved request that starts today or earlier, **When** I look at it,
   **Then** there is no "Cancel request" button. A typed request to cancel it is refused with
   "You can't cancel leave that has already started."
4. **Given** a Rejected or Cancelled request, **When** I look at it, **Then** there is no "Cancel
   request" button, and a typed request to cancel it is refused.
5. **Given** another person's request, **When** I try to cancel it, **Then** it is refused. This
   holds for HR Admins and Managers too.
6. **Given** I cancel a request, **When** the activity log is checked, **Then** it holds one new
   entry with the status before and after.
7. **Given** I cancelled an approved request before it started, **When** my manager looks at my
   status on one of those days, **Then** I show as "Working".

---

### User Story 5 - See a team member's balances and history (Priority: P2)

Arjun wants to check Sara's leave before he decides. From Sara's profile he opens her leave page.
He sees the same cards and the same request list that Sara sees, but no buttons to apply or
cancel. Priya can do this for anyone. Sara can't do it for anyone but herself.

**Why this priority**: it is a row in the PRD's permission table (§5). Approvals already shows the
available days, so approving works without it.

**Independent Test**: sign in as Arjun and open the leave page of Sara, then of someone who is not
on his team. Sign in as Priya and open anyone's. Sign in as Sara and try Arjun's.

**Acceptance Scenarios**:

1. **Given** I am signed in as Arjun, **When** I open Sara's profile, **Then** I see a link "View
   leave". It opens her balances and her request history (Clarifications).
2. **Given** I am signed in as Arjun, **When** I open the profile of someone who is not my direct
   report, **Then** there is no "View leave" link, and the address shows "You don't have access
   to this".
3. **Given** I am signed in as Priya, **When** I open anyone's profile, **Then** I see "View
   leave" and can open it. This includes Exited people.
4. **Given** I am signed in as Sara, **When** I open another person's profile, **Then** there is
   no "View leave" link, and the address is refused.
5. **Given** I am looking at another person's leave page, **When** I look for "Apply for leave" or
   "Cancel request", **Then** they are not there.

---

### User Story 6 - HR sets up leave types and yearly allocations (Priority: P2)

Priya opens Leave settings. She sees the leave types with their days per year. She can add a
type, rename one, change its days per year, mark it paid or unpaid, and switch it off. She can
also set how many days of one type everyone gets for a year. Nothing here needs a developer.

**Why this priority**: the client's real leave rules will differ from our guesses (§8). HR must be
able to change them as data [LV-7].

**Independent Test**: sign in as Priya. Add a type "Study leave" with 5 days and see its card as
Sara. Set Annual to 20 for next year for everyone and check Sara's card for next year. Switch a
type off and check the apply form.

**Acceptance Scenarios**:

1. **Given** I am signed in as Priya, **When** I open Leave settings, **Then** I see every leave
   type with its name, days per year, paid or unpaid, and whether it is active.
2. **Given** Leave settings, **When** I add a type with a name and days per year, **Then** every
   person sees a new card for it, with that number as their allocation.
3. **Given** Leave settings, **When** I add a type and leave days per year empty, **Then** the
   type has no limit, like Unpaid.
4. **Given** a name another type already has, **When** I save, **Then** nothing is saved and I see
   "There is already a leave type with this name."
5. **Given** an active type, **When** I switch it off, **Then** nobody can choose it on the apply
   form. Requests already made with it stay as they are.
6. **Given** I choose Annual, next year and 20 days in "Set days for everyone", **When** I save,
   **Then** every person who is not Exited has 20 Annual days for next year (Clarifications).
7. **Given** I set a number lower than the days some people have already used, **When** I save,
   **Then** it is saved, and those people's available number is below zero until it is put right.
8. **Given** I am signed in as Arjun or Sara, **When** I look at the menu, **Then** there is no
   Leave settings. The address, and any typed request to change a setting, is refused.
9. **Given** I save any change in Leave settings, **When** the activity log is checked, **Then**
   it holds one new entry with the values before and after.

---

### User Story 7 - HR keeps the holiday list (Priority: P2)

In Leave settings, Priya sees the company holidays for a year. She can add a holiday with a date
and a name, change one, or remove one. From then on, every working-day count uses the new list.

**Why this priority**: working days leave out company holidays [LV-3], and the list changes every
year [LV-7].

**Independent Test**: sign in as Priya and add a holiday on a weekday. Sign in as Sara and check
that a request across that day counts one day fewer.

**Acceptance Scenarios**:

1. **Given** Leave settings, **When** I look at the holidays, **Then** I see this year's list in
   date order, and I can switch to next year.
2. **Given** I add a holiday with a date and a name, **When** I save, **Then** it is in the list.
3. **Given** a date that already has a holiday, **When** I save, **Then** nothing is saved and I
   see "There is already a holiday on this date."
4. **Given** a holiday, **When** I change its name or date, or remove it after a confirmation,
   **Then** the list shows the change.
5. **Given** I added a holiday on a weekday, **When** Sara opens the apply form for dates across
   it, **Then** the count leaves that day out.
6. **Given** Sara has an approved request across a weekday, **When** I add a holiday on that day,
   **Then** her request counts one day fewer, and her used number drops by one (Clarifications).

---

### Edge Cases

- **Dates that touch:** a request that ends on 5 March and another that starts on 6 March don't
  overlap. Two requests that share any date do, even if both are half days [LV-4].
- **What counts for overlap:** only the person's own Pending and Approved requests, of any leave
  type. Rejected and Cancelled requests never block new dates [LV-4].
- **Half day on a weekend or holiday:** zero working days, so it is refused [LV-3, LV-4].
- **Exact balance:** a request for exactly the available days is accepted. One half day more is
  refused [LV-4].
- **Pending days are held:** available is allocated minus used minus pending. So two pending
  requests can't together ask for more than the person has [LV-1, LV-4].
- **No limit:** a type with no yearly allowance is never refused for balance. Overlap and zero
  working days still apply.
- **Across New Year:** a request must start and end in the same calendar year. To take leave
  across New Year, the person makes two requests. The message says so (Clarifications).
- **Which year a request uses:** the year of its dates, not the year it was made. A request made
  in December for January uses next year's allocation.
- **Dates allowed:** any dates in this year or next year, past dates included. Sick leave is often
  entered afterwards. Other years are refused with a plain message (Clarifications).
- **Approval after the balance changed:** a request fitted when it was made, but HR has since
  lowered the allocation or removed a holiday. Approval checks again and is refused if the days
  no longer fit [LV-5, §6].
- **Two decisions at once:** if two people decide the same request at the same moment, the first
  wins. The second sees "This request is no longer pending."
- **Cancel and approve at once:** if Sara cancels while Arjun approves, whichever is saved first
  wins. The other sees a plain message and nothing else changes.
- **Cancel on the start date:** refused. "Before the start date" means today is earlier than the
  start date, in the company time zone [LV-6].
- **A Pending request whose dates have passed:** it stays Pending until someone decides it or the
  person cancels it. Nothing expires by itself.
- **Self-approval:** refused for every role, by button, by typed request and by the database
  [LV-5].
- **No manager:** the request goes to HR Admins. If the person is the only HR Admin and has no
  manager, nobody can decide it. It stays Pending and they can cancel it. The sample company has
  two HR Admins.
- **Manager changed while a request is pending:** the person's manager at the moment of the
  decision decides. The old manager no longer sees the request.
- **HR Admin with direct reports:** HR Admins see everyone's requests anyway.
- **Requester has exited:** their pending requests don't show in Approvals and can't be decided.
  Their history stays readable by HR. Phase 2 already says exit changes no leave record.
  A Manager no longer sees an Exited former report's leave.
- **Onboarding people:** they can apply like anyone else.
- **Leave type switched off:** its card is hidden unless the person has used or pending days of
  that type in the year shown. Requests already made can still be approved, rejected or
  cancelled.
- **Leave type in use:** a leave type can't be removed, only switched off. History keeps its name.
- **Allocation set below what is used:** allowed. Available shows a number below zero. The person
  can't apply for that type until it is zero or more.
- **Holiday changed after requests exist:** day counts are never stored, so every count follows
  the current list. Past requests can change too (Clarifications).
- **A change makes a request zero days:** for example, HR adds a holiday on the only day of an
  approved request. The request stays, counts as zero days, and the person can cancel it if it
  hasn't started.
- **Weekend:** Saturday and Sunday for everyone. There is no setting for it.
- **Rules checked at the moment of saving:** a count or balance on screen may be out of date.
  Every rule is checked again when the request is saved or decided.
- **Change and log entry together:** if the log entry can't be written, the change isn't saved
  either, as in phase 2.
- **Large company:** with 500 people, each leave screen still loads in under 2 seconds.
- **Data can't be loaded:** each screen shows "Something went wrong" and "Try again", as in
  phase 1.

## Requirements *(mandatory)*

### Functional Requirements

**Balances**

- **FR-001**: My leave MUST show one card for each active leave type, in the order HR set. Each
  card shows allocated, used, pending and available for one year [LV-1].
- **FR-002**: The numbers MUST be worked out like this, for one person, one leave type and one
  year [LV-1, §6]:
  - **Allocated**: the person's own allocation for that type and year. If they have none, the
    leave type's days per year (Clarifications).
  - **Used**: the working days of their Approved requests with dates in that year.
  - **Pending**: the working days of their Pending requests with dates in that year.
  - **Available**: allocated minus used minus pending.
- **FR-003**: A leave type with no days per year, and no allocation for the person, has no limit.
  Its card says "No limit" for allocated and available.
- **FR-004**: No balance, used, pending or available number may be stored anywhere. Every number
  on every screen MUST be worked out from allocations, requests and holidays at the moment it is
  shown or checked [§6; constitution, Principle IV].
- **FR-005**: The cards MUST show this year by default. A person can switch to next year (Clarifications).
- **FR-006**: My leave MUST list the person's own requests, newest start date first. Each row
  shows the leave type, the dates, "Half day" if it is one, the working days, the reason, the
  status, and for a decided request who decided it and their comment [§5, "leave history"].

**Apply**

- **FR-007**: Any signed-in person MUST be able to apply for leave for themselves, and only for
  themselves. The form has: leave type, start date, end date, half day and reason [LV-2, §5].
- **FR-008**: Leave type, start date and end date are required. Reason is optional, up to 500
  characters. The leave type list holds active types only.
- **FR-009**: Before the person submits, the form MUST show how many working days the chosen
  dates use. It uses the same rule as the server, so the two never disagree [LV-2].
- **FR-010**: A working day is a day that is not a Saturday, not a Sunday and not a company
  holiday. A request's working days are the working days from its start date to its end date,
  both included [LV-3].
- **FR-011**: A half day counts as 0.5. It is allowed only when the start date and the end date
  are the same day [LV-3; `001-foundation/data-model.md`].
- **FR-012**: A request MUST be refused, with nothing saved, when [LV-4]:
  - it shares any date with another Pending or Approved request of the same person;
  - it has zero working days;
  - its leave type has a limit and it needs more days than the person has available for that
    year.
- **FR-013**: Each refusal MUST show a plain message that says what is wrong and what to do. The
  overlap message names the dates of the other request. The balance message gives the days
  available and the days needed [LV-4].
- **FR-014**: A request MUST start and end in the same calendar year, and that year MUST be this
  year or next year. Past dates in this year are allowed (Clarifications).
- **FR-015**: A saved request starts as Pending. The person's pending and available numbers MUST
  show the change on the next screen they see [LV-6, "at once"].

**Approve and reject**

- **FR-016**: Approvals MUST list the Pending requests the signed-in person may decide, oldest
  first. For a Manager these are their direct reports' requests. For an HR Admin these are
  everyone's. Nobody's own request is in their list [LV-5, §5].
- **FR-017**: Each row MUST show the person, their manager (for HR Admins), the leave type, the
  dates, the working days, the reason and the person's available days for that type and year.
- **FR-018**: "Approve" MUST approve the request in one click, with no confirmation step [LV-5].
- **FR-019**: "Reject" MUST require a comment. A rejection with no comment is refused [LV-5].
- **FR-020**: Nobody can approve or reject their own request, whatever their role [LV-5].
- **FR-021**: A request from a person with no manager can be decided only by an HR Admin [LV-5].
- **FR-022**: Approval MUST check the balance again. For a type with a limit, the approval is
  refused when the person's Approved days for that year plus this request are more than their
  allocation. The check and the approval MUST happen together as one step. Two approvals at the
  same moment MUST NOT overspend a balance [§6; constitution, Principle IV].
- **FR-023**: Only a Pending request can be approved or rejected. Anything else is refused with
  "This request is no longer pending."
- **FR-024**: A decision records who decided, when, and the comment. An approval has no comment
  field. The person who asked sees the decision in My leave.
- **FR-025**: A request from an Exited person can't be decided and doesn't show in Approvals.

**Cancel**

- **FR-026**: A person MUST be able to cancel their own Pending request at any time [LV-6].
- **FR-027**: A person MUST be able to cancel their own Approved request while today is before
  its start date, in the company time zone. From the start date on, it is refused [LV-6].
- **FR-028**: Cancel asks for a confirmation first. Nobody can cancel another person's request
  [§5, "cancel own leave"].
- **FR-029**: After a cancel, a rejection or an approval, the person's numbers MUST show the
  change on the next screen anyone sees. No extra step is needed [LV-6].

**See another person's leave**

- **FR-030**: A person's leave page shows their cards and their request list, as in FR-001 to
  FR-006. An HR Admin can open it for anyone. A Manager can open it for their direct reports. An
  Employee can open only their own [§5, "View balances and leave history"].
- **FR-031**: The page is reached by a "View leave" link on the person's profile. The link shows
  only to people who may open the page. Another person's leave page has no "Apply for leave" and
  no "Cancel request" (Clarifications).

**Leave settings**

- **FR-032**: An HR Admin MUST be able to add a leave type and to edit one: its name, its days
  per year, paid or unpaid, and active or not [LV-7].
- **FR-033**: A leave type's name is required, up to 60 characters, and unique ignoring letter
  case. Days per year is empty (no limit) or a number from 0 to 366, in steps of 0.5.
- **FR-034**: A leave type can't be removed. Switching it off takes it out of the apply form and
  leaves every existing request and allocation as it is.
- **FR-035**: A new leave type goes last in the order. This phase has no way to reorder types.
- **FR-036**: An HR Admin MUST be able to set the days everyone gets for one leave type and one
  year, in one step. The year is this year or next year. Every person who is not Exited then has
  that allocation for that type and year. It replaces what they had [LV-7] (Clarifications).
- **FR-037**: Lowering an allocation or days per year MUST NOT change or cancel any request.
- **FR-038**: An HR Admin MUST be able to add a holiday (date and name), change one, and remove
  one after a confirmation. Two holidays can't share a date. The name is required, up to 80
  characters [LV-7].
- **FR-039**: The holiday list shows one year at a time: this year by default, with a switch to
  next year. A holiday's date must be in this year or next year.
- **FR-040**: Leave types, allocations and holidays MUST be changed as data through these
  screens. No change here may need new code or a new release [LV-7; constitution, Principle VI].
- **FR-041**: Every working-day count and balance MUST use the leave types, allocations and
  holidays as they are at that moment (Clarifications).

**Rules and their checks**

- **FR-042**: These MUST be pure rules with automated checks, written before the rules and seen
  to fail first: working days, half days, overlap, the four balance numbers, the apply refusals,
  the approval balance check, and when a request can be cancelled [§6, §9; constitution,
  Principle III].
- **FR-043**: The checks MUST include both sides of each boundary:
  - a range inside one week; a range across a weekend; a range of weekend days only;
  - a holiday on a weekday inside the range; a holiday on a weekend; a range that is one holiday;
  - a half day on a working day, on a weekend and on a holiday; a half day with two dates;
  - requests that touch (end 5th, start 6th), that share one day, and one inside another;
  - overlap with a Pending, an Approved, a Rejected and a Cancelled request;
  - exactly the available days, and 0.5 more; a type with no limit;
  - a person with their own allocation, and one without;
  - a request in next year against next year's allocation; a request across New Year;
  - approval at the exact allocation, and 0.5 over;
  - cancel a Pending request; cancel an Approved one the day before, on and after its start;
    cancel a Rejected or Cancelled one;
  - self-approval, and a person with no manager.

**Permissions**

- **FR-044**: Every screen and every change in this phase MUST pass the one server-side
  permission check from phase 1 before anything is read or written. Each permission is tied to
  the person or request it was given for, as phase 2 set up. Phase 3 adds to that same check; it
  adds no second check (constitution, Principle II).
- **FR-045**: The check MUST give these answers:

  | Capability | HR Admin | Manager | Employee | Source |
  |---|---|---|---|---|
  | Apply for leave | For self only | For self only | For self only | §5 |
  | Cancel a request | Own only | Own only | Own only | §5 |
  | Approve or reject a request | Anyone's, never own | Direct reports', never own | No | §5, LV-5 |
  | View balances and leave history | Anyone's | Own and direct reports' | Own only | §5 |
  | Configure leave types, allocations and holidays | Yes | No | No | §5, LV-7 |
  | Open My leave | Yes | Yes | Yes | 001 |
  | Open Approvals | Yes | Yes | No | 001 |
  | Open Leave settings | Yes | No | No | 001 |

- **FR-046**: Permission says who may try. Whether the action is valid right now (the request is
  still Pending, the leave hasn't started, the days fit) is decided by the rules in FR-012 to
  FR-027. Both are checked on the server.
- **FR-047**: Buttons and links a person can't use MUST be hidden, and the server MUST also
  refuse the action. A refused request shows "You don't have access to this", as in phase 1.
- **FR-048**: Every row of FR-045 MUST have an automated check for every role. The checks MUST
  include: a Manager and someone who is not their report; a Manager and their report's report;
  self-approval for each role; a Manager with no manager; an Exited person of each role
  (constitution, Principle III).

**Activity log**

- **FR-049**: Each of these MUST write exactly one activity log entry: apply, approve, reject,
  cancel, add a leave type, edit a leave type, set days for everyone, add a holiday, change a
  holiday, remove a holiday. Each entry says who did it, what they did, to what, the values
  before and after, and when [DA-2; constitution, Principle V].
- **FR-050**: The change and its log entry MUST succeed or fail together. Every change in this
  phase MUST go through the one shared way of saving from phase 2.
- **FR-051**: A refused change and a save that changes nothing MUST write no log entry.
- **FR-052**: "Set days for everyone" writes one entry, not one per person. It records the leave
  type, the year, the new number and how many people it changed.
- **FR-053**: Phase 3 MUST NOT add a screen for reading the log. That is phase 4 [DA-2].

**Input and screens**

- **FR-054**: The server MUST check every input, whatever the screen did: required fields, real
  calendar dates, a leave type that exists and is active, text lengths, and numbers in range
  [§6].
- **FR-055**: A form with an error MUST keep what the person typed and show a plain message
  beside each field that needs fixing (constitution, Principle VIII).
- **FR-056**: Every screen in this phase MUST have a loading, empty and error state
  (constitution, Principle VIII).
- **FR-057**: "Today" and every date in this phase are calendar dates in the company time zone
  [§6].
- **FR-058**: No screen or record in this phase may hold salary or government ID numbers [§3].
- **FR-059**: Every page in this phase MUST have a browser tab title: the page's heading, then
  " · PeopleHub". This is the phase 1 rule (`specs/001-foundation/contracts/routes.md`, "Browser
  tab titles"), carried to the new pages as phase 2 did (constitution, Principle VIII; WCAG 2.2
  AA, 2.4.2).

### Key Entities *(include if feature involves data)*

Phase 3 adds no new kind of record. It uses six of the nine from phase 1.

- **Leave type**: a kind of leave. Name, days per year (or none for no limit), paid or unpaid,
  active or not, and its place in the order. HR adds and edits these.
- **Leave allocation**: the days one person gets of one leave type for one year. Written when HR
  sets days for everyone. Never says how many days are used or left.
- **Leave request**: who asked, the leave type, start and end dates, half day, reason, status
  (Pending, Approved, Rejected, Cancelled), who decided, when, and their comment. It holds no
  day count.
- **Holiday**: one date and its name. HR adds, changes and removes these.
- **Employee**: read only. Tells who asked, who their manager is, their role and their status.
- **Activity log entry**: written, never read, in this phase. One per change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The full flow works on the live URL: Sara applies, Arjun approves, Sara's card and
  her "On leave" status both show it, and Sara cancels a later request [§7].
- **SC-002**: 100% of the balance numbers on every screen are worked out by the system. No person
  types or stores a balance [§2].
- **SC-003**: A manager approves a request in under 30 seconds, starting from Approvals [§2].
- **SC-004**: An employee applies for leave in under 1 minute, and sees the working-day count
  before they submit.
- **SC-005**: 100% of the rules in FR-042 have automated checks on both sides of each boundary in
  FR-043, and all pass [§7, §9].
- **SC-006**: 100% of the answers in FR-045 have an automated check for all three roles, and all
  pass.
- **SC-007**: When two approvals for the same person are sent at the same moment, the person's
  used days never go above their allocation. This holds in 100 of 100 tries.
- **SC-008**: After any run of changes in this phase, the number of new activity log entries
  equals the number of changes saved. Zero changes are missing an entry.
- **SC-009**: HR changes a leave type's days, sets a year's allocation and adds a holiday with no
  new code and no new release. Each change shows on an employee's screen at their next page load.
- **SC-010**: Signed in as Sara, 0 of the Manager-only and HR-only actions work. Signed in as
  Arjun, 0 of the HR-only actions work, and 0 actions work on people outside his team. This holds
  by button and by typed address.
- **SC-011**: My leave, Approvals, Leave settings and a person's leave page each load in under 2
  seconds with 500 employees [§6].
- **SC-012**: 0 refused or invalid requests end in a crash or a blank page.

## Assumptions

- **Pending days are held.** LV-1 lists pending and available as separate numbers, so available
  already leaves out pending days.
- **Used means approved.** Approved days count as used whether the leave is past or still to
  come.
- **Reason is optional.** LV-2 lists it as a field, not as required, and phase 1's records allow
  it to be empty.
- **No morning or afternoon.** A half day is 0.5 of one day. The PRD doesn't ask which half.
- **Any overlap blocks.** Two half days on the same date still overlap. The PRD says "overlaps
  another request" with no exception.
- **Weekends are Saturday and Sunday.** LV-7 makes leave types, allocations and holidays
  settings. It doesn't name the weekend, and PRD §8 doesn't list it as a client question.
- **Granted in full on 1 January.** No accrual, no carry-forward and no part-year share for
  people who join mid-year [§8].
- **Only the person cancels.** §5 says "cancel own leave". HR and managers can't cancel or undo a
  decision. To stop pending leave, they reject it.
- **Decisions are final.** An approval or rejection can't be changed afterwards. The person can
  cancel and apply again.
- **HR decides for anyone.** §5 gives HR "All" for approve and reject, so an HR Admin can decide a
  request even when the person has a manager.
- **No messages are sent.** Notifications are out of scope in the PRD (§3). People see new
  requests and decisions when they open the screens.
- **No screen for one person's allocation.** HR sets days for everyone at once (Clarifications).
- **Sample data.** The sample company from phase 1 is enough: 4 leave types, allocations and
  holidays for 2026 and 2027, and 20 requests. Phase 3 needs no new sample records. The owner can
  reload it at any time.
- **One database for the laptop and the live site.** This phase expects no change to how data is
  stored. If the plan finds it needs one, that change must work with the code already live, or go
  in at release time (001 decision, 4 Dec 2026).
- **Phase 2's "On leave today" keeps working.** It reads Approved requests. This phase makes
  them; it doesn't change that screen beyond the "View leave" link.
- **Out of scope for this phase:** home page content, "who is off this week", the activity log
  screen, onboarding screens (phase 4); the HR assistant and the leave policy text (phase 5).
  Also out: notifications, a team calendar, editing a request after it is sent, undoing a
  decision, HR applying or cancelling for someone else, changing one person's allocation,
  accrual, carry-forward, part-year allocations, a weekend setting, reordering or removing leave
  types, attachments such as a doctor's note, and leave reports. None of these is in LV-1 to
  LV-7.
