# Contract: Routes and screen text for Onboarding and oversight (Phase 4)

Every address phase 4 adds or changes, who may open it, and the exact words on screen. Copy the
text word for word. Everything in the route contracts of 001, 002 and 003 still holds: the shell,
"You don't have access to this", "Page not found", "Something went wrong", `Cache-Control:
no-store`, how forms show errors, and the labels in 003's "Labels used on every screen".

Words in `<angle brackets>` are filled in. `<first name>` is the first word of the full name.

## Addresses

| Address | What it is | Who may open it | Guard calls, in order |
|---|---|---|---|
| `/` | Home (replaces the placeholder) | Any signed-in person | `authorize('section.view', home)`; then one call per part ("Home" below) |
| `/onboarding` | Onboarding (replaces the placeholder) | HR Admin, Manager, Employee while onboarding | `authorize('section.view', onboarding)`; when the user's status is Onboarding: `employeeTarget(user.id)`, `authorize('onboarding.view', target)`; then `authorize('onboarding.list', none)` |
| `/onboarding/[id]` | One person's checklist (`id` is the employee) | HR Admin; the person's manager; the person | `employeeTarget(id)`; `authorize('onboarding.view', target)` |
| `/activity-log` | Activity log (replaces the placeholder) | HR Admin | `authorize('section.view', activity_log)`; `authorize('activity_log.view', none)` |
| `/people/[id]` | Profile (changed: one new link) | as before | as before, plus `authorize('onboarding.view', target)` for the link |

- `user.id` comes from `requireUser()`. It never comes from the address or a form.
- `employeeTarget` returns null → "Page not found" (`notFound()`).
- The guard refuses → "You don't have access to this" (`<NoAccess />`). On Home, a part the guard
  refuses is left out; the page itself still shows.
- The three menu entries don't change. Their phase text in `SECTIONS` stays but is no longer
  shown.
- Every data function gets the grant for its own action. No page passes an employee id or a task
  id to a data function (`contracts/permissions.md`).

## Labels used on these screens

| Value | Shown as |
|---|---|
| Task owner | `hr` "HR", `it` "IT", `manager` "Manager", `new_hire` "New hire" |
| Employee status | "Onboarding", "Active", "Exited" |
| A date | as in 003: "3 December 2026" |
| A date and time | "3 December 2026, 14:05", 24-hour clock, in the company time zone |
| A percentage | "63%" |
| Tasks done | "<done> of <total> done", for example "5 of 8 done" |
| Overdue count | "None" for 0, otherwise "<n> overdue" |
| Next task | "<title> (<owner>, due <date>)", for example "Read the leave policy (New hire, due 5 December 2026)". No open task: "No tasks left" |

## Onboarding: `/onboarding`

- Heading 1: "Onboarding"
- **When the signed-in person's status is Onboarding**: heading 2 "My checklist", then the
  checklist parts from "The checklist" below (progress line, table), with the caption "My
  checklist".
- **When `onboarding.list` is allowed**: heading 2 "New hires" (shown only when "My checklist" is
  also on the page), then the list.
  - The signed-in person's own row is left out when "My checklist" is on the page.
  - Table columns: "New hire", "Join date", "Progress", "Overdue", "Next task". HR Admins also
    see a "Manager" column after "New hire".
    - "New hire": the full name, as a link to `/onboarding/<employee id>`.
    - "Manager": the manager's full name, or "No manager".
    - "Progress": a thin meter, then the percentage, then the tasks done: "63%" and "5 of 8
      done". The meter is decoration (`aria-hidden`); the text carries the value. A checklist
      with no tasks shows only "No tasks".
    - "Overdue": the overdue count label.
    - "Next task": the next task label.
  - The table has the caption "New hires" for screen readers.
  - No rows, HR Admin: "Nobody is onboarding right now."
  - No rows, Manager: "Nobody on your team is onboarding right now."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the table |
| Error | "We can't load onboarding." and a button "Try again" |

## One person's checklist: `/onboarding/[id]`

- A link back: "Back to Onboarding" → `/onboarding`, shown when the signed-in person may open
  the Onboarding section. Otherwise "Back to Home" → `/`.
- Heading 1: "<full name>'s checklist". On the signed-in person's own: "My checklist".
- A notice at the top, when the address has `?notice=`:

  | Value | Text |
  |---|---|
  | `done` | "Task marked as done." |
  | `all_done` | "All tasks are done. <first name> is now Active." |

- One line under the heading: "Joins on <join date>" when the join date is after today,
  otherwise "Joined on <join date>".
- A status line, only in these cases:

  | Person's status | Text |
  |---|---|
  | Exited | "<first name> has left the company. Their checklist can't change." |
  | Active, with tasks | "<first name> has finished onboarding." |

### The checklist

- The progress line: the meter, then "<percentage>, <tasks done>", for example "63%, 5 of 8
  done". With overdue tasks, add ", <n> overdue".
- Table columns: "Task", "Owner", "Due", "Status", and a last column with no heading text shown
  (screen reader label "Actions").
  - "Owner": the owner label.
  - "Due": the due date.
  - "Status":
    - a done task: "Done by <full name> on <date of done_at in the company time zone>";
    - an open, overdue task: a badge "Overdue";
    - any other open task: "To do".
  - Last column: a button "Mark as done", with the screen reader label "Mark <title> as done".
    Shown only when the task is open, the person's status is Onboarding, and
    `filterCompletable` keeps the task.
- "Mark as done" posts at once. There is no confirmation.
- If the action is refused, the message shows in that row, under the button, in an alert
  (`role="alert"`).
- The table has the caption "<full name>'s checklist" (or "My checklist").
- No tasks, status Onboarding: "This checklist has no tasks."
- No tasks, any other status: "<first name> has no onboarding checklist."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the table |
| Error | "We can't load this checklist." and a button "Try again" |

## Profile: `/people/[id]` (one addition)

- A link, with the other profile buttons: "View onboarding checklist" → `/onboarding/<id>`.
  Shown only when the person's status is Onboarding and `onboarding.view` is allowed for them.

## Home: `/`

- Heading 1: "Home"
- A notice at the top, when the address has `?notice=`:

  | Value | Text |
  |---|---|
  | `approved` | "Request approved." |

- The parts, in this order. Each is a section with a heading 2. A part shows only when its guard
  call allows it.

| # | Heading 2 | Guard call | Shown to |
|---|---|---|---|
| 1 | "Waiting for your approval" | `authorize('leave.list_pending', none)` | HR Admin, Manager |
| 2 | "My tasks" | `authorize('onboarding.list_my_tasks', none)` | Everyone |
| 3 | "My leave balances" | `employeeTarget(user.id)`; `authorize('leave.view', target)` | Everyone |
| 4 | "My leave requests" | the same grant as part 3 | Everyone |
| 5 | "Off this week" | `authorize('leave.list_off_week', none)` | HR Admin, Manager |
| 6 | "Headcount by department" | `authorize('home.view_company', none)` | HR Admin |
| 7 | "Onboarding in progress" | `authorize('home.view_company', none)`; `authorize('onboarding.list', none)` | HR Admin |

Each part loads by itself. While it loads it shows a skeleton. If it fails it shows, inside the
part: "Something went wrong" and a button "Try again". The other parts stay on screen.

### 1. Waiting for your approval

- Count line: "1 request is waiting for you" or "<n> requests are waiting for you" (003's text).
- The first 5 rows of 003's Approvals list, oldest first. Table columns: "Employee", "Leave
  type", "Dates", "Days", "Available", and a last column with the screen reader label "Actions".
  - "Employee": the full name, as a link to `/people/<id>`.
  - "Available": as in 003's Approvals.
  - Last column: a button "Approve" and a link "Reject" → `/approvals/<id>/reject`, with 003's
    screen reader labels ("Approve <full name>'s request", "Reject <full name>'s request").
- "Approve" posts at once. After it, the person is back on `/?notice=approved`.
- If the approval is refused, the message shows in that row, in an alert (`role="alert"`), with
  003's message text.
- Under the table, when more than 5 are waiting: a link "See all <n> in Approvals" → `/approvals`.
  With 5 or fewer: a link "Open Approvals" → `/approvals`.
- Caption: "Requests waiting for you".
- Nothing to decide: "No requests are waiting for you."

### 2. My tasks

- Table columns: "Task", "For", "Due".
  - "Task": the title, as a link to `/onboarding/<the new hire's employee id>`.
  - "For": "You" when the new hire is the signed-in person, otherwise the new hire's full name.
  - "Due": the due date. An overdue task also shows a badge "Overdue".
- Order: earliest due date first.
- Caption: "My tasks".
- No rows: "You have no tasks."

### 3. My leave balances

- 003's cards for this year (`balance-cards.tsx`): one per leave type, with "Allocated", "Used",
  "Pending" and "Available".
- One line under the heading: "For <this year>".
- No leave types: "There are no leave types yet." (003's text).

### 4. My leave requests

- The first 5 rows of 003's "My requests" table, with the columns "Leave type", "Dates", "Days",
  "Status" and "Decision", and no last column.
- Under the table: a link "See all my leave" → `/my-leave`.
- Caption: "My leave requests".
- No requests: "You have no leave requests yet." (003's text), and the same link.

### 5. Off this week

- One line under the heading: "<Monday's date> to <Sunday's date>", for example "30 November 2026
  to 6 December 2026".
- Table columns: "Employee" and "Dates".
  - "Employee": the full name, as a link to `/people/<id>`.
  - "Dates": the request's dates, in 003's form ("3 March 2026 to 5 March 2026", or "3 March
    2026 (half day)").
- Order: earliest start date first, then name.
- Caption: "Off this week".
- No rows, Manager: "Nobody on your team is off this week."
- No rows, HR Admin: "Nobody is off this week."

### 6. Headcount by department

- The headline number: "<total> people" ("1 person" for one). Large text.
- One line under it: "Onboarding and Active employees. Exited employees are not counted."
- A table with the caption "Headcount by department" and the columns "Department" and "People".
  One row per department, largest first, ties by name.
  - "Department": the name.
  - "People": a bar, then the number as text.
- The bar: one colour for every bar (the Astryx accent colour), thin, with a rounded end. Its
  width is the department's number divided by the largest number. A department with 0 has no
  bar. The bars are decoration (`aria-hidden`). No axis, no legend, no hover text.
- No departments: "There are no departments yet."

### 7. Onboarding in progress

- Count line: "1 person is onboarding" or "<n> people are onboarding".
- The same table as the Onboarding list for an HR Admin, with the same columns and labels.
- Under the table: a link "Open Onboarding" → `/onboarding`.
- No rows: "Nobody is onboarding right now."

## Activity log: `/activity-log`

- Heading 1: "Activity log"
- One line under it: "Every change made in PeopleHub, newest first."
- The filter form (`method="get"`, to `/activity-log`). Legend, for screen readers: "Filter the
  log".

  | Label | Kind | Address key | Notes |
  |---|---|---|---|
  | "Who did it" | select | `actor` | First option "Anyone" (empty), then each person from `listLogActors`, by name |
  | "Kind of change" | select | `kind` | First option "Any change" (empty), then every item of `LOG_KINDS` with its label, in that order |
  | "From" | date | `from` | |
  | "To" | date | `to` | |

- Buttons: "Apply filters" (submit) and, when any filter is on, a link "Clear filters" →
  `/activity-log`.
- The form shows the filters now in use.
- The list: one table, caption "Activity". Columns: "When", "Who", "What", "About", "Changes".
  - "When": the date and time.
  - "Who": the actor's full name.
  - "What": the kind's label.
  - "About": see "About" below.
  - "Changes": a list, one line per change:
    - before and after: "<label>: <before> → <after>", for example "Job title: Engineer → Senior
      Engineer". The arrow has the screen reader text "changed to".
    - only after (something new): "<label>: <after>".
    - only before (something removed): "<label>: <before>".
- Paging, under the table, when there is more than one page: links "Newer" (to the page before)
  and "Older" (to the page after). Each keeps the filters in the address. On page 1 there is no
  "Newer". With no older rows there is no "Older". Between them: "Page <n>".
- No rows and no filter on: "No activity yet. Changes will show here as people make them."
- No rows with a filter on: "No activity matches these filters" and the link "Clear filters".
- There is no button or link that changes or removes an entry.

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the table |
| Error | "We can't load the activity log." and a button "Try again" |

### Kinds of change

| Action | Label |
|---|---|
| `employee.create` | "Added an employee" |
| `employee.edit` | "Edited an employee" |
| `employee.exit` | "Exited an employee" |
| `employee.edit_own_contact` | "Changed own contact details" |
| `leave.apply` | "Applied for leave" |
| `leave.approve` | "Approved leave" |
| `leave.reject` | "Rejected leave" |
| `leave.cancel` | "Cancelled leave" |
| `leave_type.create` | "Added a leave type" |
| `leave_type.edit` | "Edited a leave type" |
| `leave_allocation.set` | "Set days for everyone" |
| `holiday.create` | "Added a holiday" |
| `holiday.edit` | "Changed a holiday" |
| `holiday.delete` | "Removed a holiday" |
| `onboarding.complete_task` | "Completed an onboarding task" |
| anything else | "Other change" |

### About

| `entity_type` | Text | When the record can't be found |
|---|---|---|
| `employee` | "<full name>" | "Unknown person" |
| `leave_request` | "<requester's full name>'s leave, <dates in 003's form>" | "A leave request" |
| `leave_type` | "<leave type name>" | "A leave type" |
| `leave_allocation` | "<leave type name>, <year>" | "Days for everyone" |
| `holiday` | "<name>", from the entry's own values | "A holiday" |
| `onboarding_task` | "<task title>, for <new hire's full name>" | "An onboarding task" |
| anything else | "Another record" | – |

### Field labels

| Key | Label |
|---|---|
| `full_name` | "Full name" |
| `work_email` | "Work email" |
| `job_title` | "Job title" |
| `department_id` | "Department" |
| `manager_id` | "Manager" |
| `role` | "Role" |
| `status`, `employee_status` | "Status" |
| `join_date` | "Join date" |
| `exit_date` | "Exit date" |
| `phone` | "Phone" |
| `emergency_contact` | "Emergency contact" |
| `checklist_tasks` | "Checklist tasks" |
| `employee_id` | "Employee" |
| `leave_type_id` | "Leave type" |
| `start_date` | "Start date" |
| `end_date` | "End date" |
| `half_day` | "Half day" |
| `reason` | "Reason" |
| `decided_by` | "Decided by" |
| `decided_at` | "Decided at" |
| `decision_comment` | "Comment" |
| `name` | "Name" |
| `days_per_year` | "Days per year" |
| `is_paid` | "Paid or unpaid" |
| `is_active` | "Active or off" |
| `year` | "Year" |
| `days` | "Days" |
| `people_changed` | "People changed" |
| `previous` | "Before" |
| `holiday_date` | "Date" |
| `done_by` | "Done by" |
| `done_at` | "Done at" |
| `id`, `code`, `sort_order`, `demo_login_order`, `demo_login_note` | not shown |
| any other key | the key with `_` as spaces and the first letter in upper case |

### Values

| Key | Shown as |
|---|---|
| `manager_id`, `employee_id`, `decided_by`, `done_by` | The person's full name. Not found: "Unknown person" |
| `manager_id` when empty | "No manager" |
| `department_id` | The department's name. Not found: "Unknown department" |
| `leave_type_id` | The leave type's name. Not found: "Unknown leave type" |
| `role` | "HR Admin", "Manager", "Employee" |
| `status` on an `employee` entry; `employee_status` | "Onboarding", "Active", "Exited" |
| `status` on a `leave_request` entry | "Pending", "Approved", "Rejected", "Cancelled" |
| `join_date`, `exit_date`, `start_date`, `end_date`, `holiday_date` | A date |
| `decided_at`, `done_at` | A date and time |
| `half_day` | "Yes", "No" |
| `is_paid` | "Paid", "Unpaid" |
| `is_active` | "Active", "Off" |
| `days_per_year` when empty | "No limit" |
| `previous` | One part per old value, joined with "; ": "<n> people had <value> days", and for `none` "<n> people had no days set". With 1: "1 person had …" |
| any other empty value | "Empty" |
| anything else | The value as text |

## Messages

| Key | Text |
|---|---|
| `task_not_found` | "We can't find this task." |
| `task_already_done` | "This task is already done." |
| `hire_exited` | "<first name> has left the company. Their checklist can't change." |
| `hire_not_onboarding` | "<first name> is not onboarding. Their checklist can't change." |
| `no_access` | "You don't have access to this" |

For `hire_not_onboarding` the action adds the first name from the checklist it has loaded; if it
has none, the text is "This person is not onboarding. Their checklist can't change."

## Actions

Server actions. Each one checks with the guard again, whatever the page did.

**`app/(app)/onboarding/actions.ts`**

| Action | From | Guard calls | Calls | On success |
|---|---|---|---|---|
| `completeTaskAction(taskId, prevState, formData)` | `/onboarding`, `/onboarding/[id]` | `onboardingTaskTarget(taskId)`, `authorize('onboarding.complete_task', target)` | `completeTask(grant, now)` | `/onboarding/<target.employeeId>?notice=done`, or `?notice=all_done` when `becameActive` |

**`app/(app)/actions.ts`**

| Action | From | Guard calls | Calls | On success |
|---|---|---|---|---|
| `approveFromHomeAction(requestId, prevState, formData)` | `/` | `leaveRequestTarget(requestId)`, `authorize('leave.approve', target)` | 003's `approveLeave(grant, now)` | `/?notice=approved` |

- The guard refuses → the action returns the `no_access` form error. Nothing is saved.
- `onboardingTaskTarget` returns null → `task_not_found`. `leaveRequestTarget` returns null →
  003's `not_found`.
- The change function returns a refusal → the action returns its key and `details`.
- No action passes an employee id, a task id or a request id to a change function.
- Each action calls `revalidatePath('/', 'layout')` before it redirects, so Home, Onboarding, the
  menu and the profile all show the change.
- Something unexpected → the phase 1 error screen, "Something went wrong" and "Try again".
