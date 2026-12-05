# Contract: Routes and screen text for Leave (Phase 3)

Every address phase 3 adds or changes, who may open it, and the exact words on screen. Copy the
text word for word. Everything in `specs/001-foundation/contracts/routes.md` and
`specs/002-people/contracts/routes.md` still holds: the shell, "You don't have access to this",
"Page not found", "Something went wrong", `Cache-Control: no-store`, and how forms show errors.

**Changed in 006** (`specs/006-ui-polish/spec.md`): several of these screens changed. Date fields
open the app's own calendar, not the browser's (Story 8, check 3). Reject, approve with a note,
cancel and holiday changes open as dialogs (Story 11, check 18). Where they differ, 006 holds.

Words in `<angle brackets>` are filled in. `<first name>` is the first word of the full name.

## Addresses

| Address | What it is | Who may open it | Guard calls, in order |
|---|---|---|---|
| `/my-leave` | My leave (replaces the placeholder) | Any signed-in person | `authorize('section.view', my_leave)`; `employeeTarget(user.id)`; `authorize('leave.view', target)` |
| `/my-leave/apply` | Apply for leave | Any signed-in person | `employeeTarget(user.id)`; `authorize('leave.apply', target)` |
| `/my-leave/requests/[id]/cancel` | Confirm cancel | The person who asked | `leaveRequestTarget(id)`; `authorize('leave.cancel', target)` |
| `/approvals` | Approvals (replaces the placeholder) | HR Admin, Manager | `authorize('section.view', approvals)`; `authorize('leave.list_pending', none)` |
| `/approvals/[id]/reject` | Reject a request | Whoever may decide it | `leaveRequestTarget(id)`; `authorize('leave.reject', target)` |
| `/people/[id]/leave` | A person's leave | HR Admin; the person's manager; the person | `employeeTarget(id)`; `authorize('leave.view', target)`; `authorize('employee.view', target)` for the name |
| `/leave-settings` | Leave settings (replaces the placeholder) | HR Admin | `authorize('section.view', leave_settings)`; `authorize('leave.configure', none)` |
| `/leave-settings/types/new` | Add leave type | HR Admin | `authorize('leave.configure', none)` |
| `/leave-settings/types/[id]/edit` | Edit leave type | HR Admin | `authorize('leave.configure', none)` |
| `/leave-settings?tab=allocations` | Set days for everyone (a tab since 006 check 35) | HR Admin | `authorize('leave.configure', none)` |
| `/leave-settings/holidays/new` | Add holiday | HR Admin | `authorize('leave.configure', none)` |
| `/leave-settings/holidays/[id]/edit` | Edit holiday | HR Admin | `authorize('leave.configure', none)` |
| `/leave-settings/holidays/[id]/remove` | Confirm remove | HR Admin | `authorize('leave.configure', none)` |
| `/people/[id]` | Profile (changed: one new link) | as in phase 2 | as in phase 2, plus `authorize('leave.view', target)` for the link |

- `user.id` comes from `requireUser()`. It never comes from the address or a form.
- `employeeTarget` or `leaveRequestTarget` returns null → "Page not found" (`notFound()`).
- The guard refuses → "You don't have access to this" (`<NoAccess />`).
- An unknown leave type or holiday id → "Page not found".
- The three menu entries don't change.
- Every data function gets the grant for its own action. No page passes an employee id or a
  request id to a data function (`contracts/permissions.md`).

## Error screens of the form and confirm pages

Next.js shows the nearest `error.tsx` above a page. So without a file of its own, a failure on
`/my-leave/apply` would show "We can't load your leave." (002 found the same and added T068.)
Each of these nine pages gets its own `error.tsx`, which shows the phase 1 screen, "Something
went wrong" and "Try again":

`/my-leave/apply`, `/my-leave/requests/[id]/cancel`, `/approvals/[id]/reject`,
`/leave-settings/types/new`, `/leave-settings/types/[id]/edit`, `/leave-settings/allocations`,
`/leave-settings/holidays/new`, `/leave-settings/holidays/[id]/edit`,
`/leave-settings/holidays/[id]/remove`.

- Each file is like `app/(app)/people/new/error.tsx`: a `"use client"` file that renders the
  default export of `app/(app)/error.tsx` with the props it was given. It writes no text.
- The four pages with a "We can't load …" text keep it: `/my-leave`, `/approvals`,
  `/leave-settings`, `/people/[id]/leave`. Their `error.tsx` follows
  `app/(app)/people/error.tsx` (the props are `error` and `retry`).
- These nine pages have no loading screen of their own. They show their section's skeleton, as
  002's form pages do.

## Browser tab titles

001's rule holds (`specs/001-foundation/contracts/routes.md`, "Browser tab titles"; spec FR-059):
a page's tab title is its heading, then " · PeopleHub". The root layout adds " · PeopleHub"; a
page sets only the first part.

| Address | Tab title |
|---|---|
| `/my-leave`, `/approvals`, `/leave-settings` | "My leave", "Approvals", "Leave settings" (as in phase 1: keep the `metadata` export) |
| `/my-leave/apply` | "Apply for leave" |
| `/my-leave/requests/[id]/cancel` | "Cancel this request?" |
| `/approvals/[id]/reject` | "Reject <first name>'s request?" |
| `/people/[id]/leave` | "<full name>'s leave" |
| `/leave-settings/types/new` | "Add leave type" |
| `/leave-settings/types/[id]/edit` | "Edit <name>" |
| `/leave-settings/allocations` | "Set days for everyone" |
| `/leave-settings/holidays/new` | "Add holiday" |
| `/leave-settings/holidays/[id]/edit` | "Edit <name>" |
| `/leave-settings/holidays/[id]/remove` | "Remove <name>?" |
| Any `[id]` address with an unknown or badly formed id | "Page not found" |

- A page with a fixed title and no `[id]` sets it with `export const metadata`.
- The six `[id]` pages use `generateMetadata`, as `app/(app)/people/[id]/page.tsx` does. It makes
  the same guard calls as the page, in the same order, and reads the name with the same data
  function and grant as the page. A null target, leave type or holiday gives "Page not found"
  (`COMMON_TEXT.pageNotFound` in `components/people/text.ts`; do not copy the words). If the
  guard refuses, it sets no title, and the tab shows "PeopleHub".
- A page that shows "You don't have access to this" keeps the title of its address, as in phase 1.

## Form field names

The `name` of each form field. The action passes the posted values to its change function under
these names, and a field error comes back under the same name (`contracts/changes.md` §1).

| Form | Label → field name |
|---|---|
| Apply for leave | "Leave type" → `leaveTypeId`; "Start date" → `startDate`; "End date" → `endDate`; "Half day" → `halfDay` (value `on`); "Reason (optional)" → `reason` |
| Reject a request | "Comment for <first name>" → `comment` |
| Add and edit leave type | "Name" → `name`; "Days per year (optional)" → `daysPerYear`; "Paid or unpaid" → `isPaid` (values `paid`, `unpaid`); "Active" → `isActive` (value `on`; edit only) |
| Set days for everyone | "Leave type" → `leaveTypeId`; "Year" → `year` (value: the year's number); "Days" → `days` |
| Add and edit holiday | "Date" → `holidayDate`; "Name" → `name` |

The two confirm forms (cancel a request, remove a holiday) have no fields.

## Labels used on every screen

| Value | Shown as |
|---|---|
| Request statuses | "Pending", "Approved", "Rejected", "Cancelled" |
| A date | day, month name, year: "3 December 2026". This is for dates the app shows. A date field on a form ("Start date", "End date", the holiday "Date") follows 002's rule for "Join date" (`specs/002-people/contracts/routes.md`, "A date"): empty, it shows the browser's own hint, in the order the browser's language sets ("mm/dd/yyyy" in a US English browser, "dd/mm/yyyy" in an Indian or British English one); filled, it reads "3 December 2026". The page can't change the empty hint, and no field is swapped for another kind to change it |
| Dates of a request | one day: "3 March 2026". More: "3 March 2026 to 5 March 2026". A half day: "3 March 2026 (half day)" |
| A number of days | "1 day", otherwise "<n> days": "0.5 days", "3 days", "-1 days" |
| No limit | "No limit" |
| No reason | "No reason given" |
| No manager | "No manager" |
| Paid | "Paid", "Unpaid" |
| Active | "Active", "Off" |

## My leave: `/my-leave`

- Heading 1: "My leave"
- A notice at the top, when the address has `?notice=`:

  | Value | Text |
  |---|---|
  | `applied` | "Request sent." |
  | `cancelled` | "Request cancelled." |

- A button that links to `/my-leave/apply`: "Apply for leave" (shown when `leave.apply` is
  allowed)
- Heading 2: "Balances for <year>"
- The year switch, two links side by side: "<this year>" → `/my-leave` and "<next year>" →
  `/my-leave?year=<next year>`. The one in use is marked as current (`aria-current="page"`).
- One card per leave type. Card heading (heading 3): the leave type's name. Four labelled
  numbers, in this order: "Allocated", "Used", "Pending", "Available". Each number is a number of
  days without the word "days" ("18", "0.5"). With no limit, "Allocated" and "Available" show
  "No limit".
- No leave types at all: "There are no leave types yet."
- Heading 2: "My requests"
- Table columns: "Leave type", "Dates", "Days", "Reason", "Status", "Decision", and a last column
  with no heading text shown (screen reader label "Actions").
  - "Days": the working days as a number of days ("3 days").
  - "Status": a badge with the status label.
  - "Decision": for an Approved request, "Approved by <full name>". For a Rejected request,
    "Rejected by <full name>: <comment>". For a Cancelled request that was approved first,
    "Approved by <full name>". Otherwise empty.
  - Last column: a link "Cancel request" → `/my-leave/requests/<id>/cancel`, shown only for a
    Pending request, or an Approved one whose start date is after today.
- The table has the caption "My requests" for screen readers.
- No requests: "You have no leave requests yet."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the cards and table |
| Error | "We can't load your leave." and a button "Try again" |

## Apply for leave: `/my-leave/apply`

- A link back: "Back to My leave"
- Heading 1: "Apply for leave"
- Fields, in order:

  | Label | Kind | Notes |
  |---|---|---|
  | "Leave type" | select | First option "Choose a leave type" (empty), then each active type by its order. Each option: "<name> (<available> available)", for example "Annual (13 days available)", or "<name> (no limit)". The number is for this year |
  | "Start date" | date | |
  | "End date" | date | |
  | "Half day" | checkbox | Help text: "Tick this for half of one day. The start and end date must be the same." |
  | "Reason (optional)" | text area | |

- Help text under "End date": "For one day, use the same date as the start date."
- The count, shown under the dates once both are real dates, and updated when they change. It is
  in a live region (`aria-live="polite"`):
  - "This request uses 1 working day" or "This request uses <n> working days"
  - with zero: "These dates have no working days. Choose other dates."
- Help text under the count: "Weekends and company holidays are not counted." It shows only
  when the count (or the zero text) shows.
- No count shows while the years of the two dates are more than one apart. A date
  field passes through years such as 0002 while a year is typed, and counting across many years
  would stall the page. The server refuses such dates anyway (`crosses_year`,
  `year_not_allowed`).
- Buttons: "Send request" (submit) and a link "Cancel" → `/my-leave`
- After a save: go to `/my-leave?notice=applied`, or `/my-leave?year=<next year>&notice=applied`
  when the request is for next year.
- No active leave type: no form. Show "There are no leave types to choose from. Ask HR." and the
  link "Back to My leave".

## Confirm cancel: `/my-leave/requests/[id]/cancel`

- A link back: "Back to My leave"
- Heading 1: "Cancel this request?"
- A summary: "<leave type>, <dates>, <days>" for example "Annual, 3 March 2026 to 5 March 2026,
  3 days".
- When it can be cancelled:
  - Text: "The days go back to your balance. You can't undo this, but you can apply again."
  - Buttons: "Cancel request" (submit) and a link "Keep request" → `/my-leave`
- When it can't: no button. Show the `leave_started` or `not_cancellable` message and the link
  "Back to My leave".
- When the action refuses with a form error (the request changed after the page loaded): the same
  as "when it can't". The form shows the message only: no text, no button and no second link. The
  link back at the top of the page is the one link (as in 002).
- After the cancel: go to `/my-leave?notice=cancelled` (with `year=<next year>` when the request
  is for next year).

## Approvals: `/approvals`

- Heading 1: "Approvals"
- A notice at the top, when the address has `?notice=`:

  | Value | Text |
  |---|---|
  | `approved` | "Request approved." |
  | `rejected` | "Request rejected." |

- Count, above the table: "1 request is waiting for you" or "<n> requests are waiting for you"
- Table columns: "Employee", "Leave type", "Dates", "Days", "Available", "Reason", and a last
  column with the screen reader label "Actions". HR Admins also see a "Manager" column after
  "Employee".
  - "Employee": the full name, as a link to `/people/<id>`.
  - "Manager": the manager's full name, or "No manager".
  - "Available": the person's available days for that leave type and year, as a number of days,
    or "No limit".
  - "Reason": the reason, or "No reason given".
  - Last column: a button "Approve" and a link "Reject" → `/approvals/<id>/reject`. Each has a
    screen reader label that names the person: "Approve <full name>'s request", "Reject
    <full name>'s request".
- "Approve" posts at once. There is no confirmation.
- If the approval is refused, the message shows in that row, under the buttons, in an alert
  (`role="alert"`).
- The table has the caption "Requests waiting for you" for screen readers.
- Nothing to decide: "No requests are waiting for you."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the table |
| Error | "We can't load the requests." and a button "Try again" |

## Reject a request: `/approvals/[id]/reject`

- A link back: "Back to Approvals"
- Heading 1: "Reject <first name>'s request?"
- A summary: "<leave type>, <dates>, <days>", and under it "Reason: <reason>" or "Reason: No
  reason given".
- Field: "Comment for <first name>" (text area, required). Help text: "Say why. <first name>
  will see this."
- Buttons: "Reject request" (submit) and a link "Cancel" → `/approvals`
- When the request is no longer Pending: no form. Show the `not_pending` message and the link
  "Back to Approvals".
- When the action refuses with a form error (`not_pending`, `requester_exited`, `not_found`,
  `no_access`): the form shows the message only, with no field and no button. A field error on
  the comment keeps the form and what was typed.
- After the rejection: go to `/approvals?notice=rejected`.

## A person's leave: `/people/[id]/leave`

- A link back: "Back to <first name>'s profile"
- Heading 1: "<full name>'s leave"
- Then the same as My leave from "Balances for <year>" down: the year switch (its links go to
  `/people/<id>/leave` and `/people/<id>/leave?year=<next year>`), the cards, and the table with
  heading 2 "Requests" and caption "Requests".
- No "Apply for leave" button. No last column and no "Cancel request" link.
- No requests: "<first name> has no leave requests yet."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the cards and table |
| Error | "We can't load this person's leave." and a button "Try again" |

## Profile: `/people/[id]` (one addition)

- A link, with the other profile buttons: "View leave". Shown only when `leave.view` is allowed
  for that person. On the signed-in person's own profile it goes to `/my-leave`. On anyone
  else's it goes to `/people/<id>/leave`.

## Leave settings: `/leave-settings`

- Heading 1: "Leave settings"
- A notice at the top, when the address has `?notice=`:

  | Value | Text |
  |---|---|
  | `type_added` | "Leave type added." |
  | `type_saved` | "Changes saved." |
  | `days_set` | "Days set for everyone." |
  | `holiday_added` | "Holiday added." |
  | `holiday_saved` | "Changes saved." |
  | `holiday_removed` | "Holiday removed." |

- Heading 2: "Leave types"
  - Buttons that are links: "Add leave type" → `/leave-settings/types/new`; "Set days for
    everyone" → `/leave-settings/allocations`
  - Table columns: "Name", "Days per year", "Paid", "Status", and a last column with the screen
    reader label "Actions".
    - "Days per year": a number ("18"), or "No limit".
    - "Paid": "Paid" or "Unpaid". "Status": "Active" or "Off".
    - Last column: a link "Edit" → `/leave-settings/types/<id>/edit`, with the screen reader
      label "Edit <name>".
  - Caption: "Leave types". No rows: "There are no leave types yet."
  - Under the table: "Days per year is what a person gets when they have no days set for that
    year, for example a new joiner."
- Heading 2: "Holidays in <year>"
  - The year switch: "<this year>" → `/leave-settings` and "<next year>" →
    `/leave-settings?year=<next year>`.
  - A button that is a link: "Add holiday" → `/leave-settings/holidays/new`
  - Table columns: "Date", "Name", and a last column with the screen reader label "Actions".
    - "Date": the date with its weekday: "Tuesday, 26 January 2027".
    - Last column: links "Edit" → `/leave-settings/holidays/<id>/edit` and "Remove" →
      `/leave-settings/holidays/<id>/remove`, with the screen reader labels "Edit <name>" and
      "Remove <name>".
  - Caption: "Holidays in <year>". No rows: "There are no holidays in <year> yet."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the two tables |
| Error | "We can't load the leave settings." and a button "Try again" |

## Add leave type: `/leave-settings/types/new`

- A link back: "Back to Leave settings"
- Heading 1: "Add leave type"
- Fields:

  | Label | Kind | Notes |
  |---|---|---|
  | "Name" | text | |
  | "Days per year (optional)" | text, numeric keyboard | Help text: "Leave this empty for no limit. Half days are allowed, like 7.5." |
  | "Paid or unpaid" | radio group | Options "Paid" (value `paid`) and "Unpaid" (value `unpaid`). Nothing chosen at first |

- Buttons: "Add leave type" (submit) and a link "Cancel" → `/leave-settings`
- After a save: go to `/leave-settings?notice=type_added`.

## Edit leave type: `/leave-settings/types/[id]/edit`

- A link back: "Back to Leave settings"
- Heading 1: "Edit <name>"
- The same three fields as Add, filled in. Then:

  | Label | Kind | Notes |
  |---|---|---|
  | "Active" | checkbox | Help text: "People can choose only active leave types. Switching a type off changes no request already made." |

- Text above the buttons: "Changing days per year changes the balance of everyone who has no days
  set for the year. To change everyone, use \"Set days for everyone\"."
- Buttons: "Save changes" (submit) and a link "Cancel" → `/leave-settings`
- After a save: go to `/leave-settings?notice=type_saved`. Nothing changed: `/leave-settings`.

## Set days for everyone: `/leave-settings?tab=allocations` (a tab since 006 check 35)

- A link back: "Back to Leave settings"
- Heading 1: "Set days for everyone"
- Text: "This gives every current employee the same number of days of one leave type for one
  year. It replaces what they have now. It changes no request."
- Fields:

  | Label | Kind | Notes |
  |---|---|---|
  | "Leave type" | select | First option "Choose a leave type" (empty), then every leave type by its order |
  | "Year" | radio group | Options "<this year>" and "<next year>". This year is chosen at first |
  | "Days" | text, numeric keyboard | Help text: "Half days are allowed, like 7.5." |

- Text under the fields: "People added later get the leave type's days per year. Change that too
  if it should match."
- Buttons: "Set days" (submit) and a link "Cancel" → `/leave-settings`
- After a save, or when nothing changed: go to `/leave-settings?notice=days_set`.

## Add holiday: `/leave-settings/holidays/new`

- A link back: "Back to Leave settings"
- Heading 1: "Add holiday"
- Fields: "Date" (date) and "Name" (text).
- Buttons: "Add holiday" (submit) and a link "Cancel" → `/leave-settings`
- After a save: go to `/leave-settings?year=<the holiday's year>&notice=holiday_added`.

## Edit holiday: `/leave-settings/holidays/[id]/edit`

- A link back: "Back to Leave settings"
- Heading 1: "Edit <name>"
- The same two fields, filled in.
- Text above the buttons: "Leave requests across this date are counted again with the new
  list."
- Buttons: "Save changes" (submit) and a link "Cancel" → `/leave-settings`
- After a save: go to `/leave-settings?year=<the holiday's year>&notice=holiday_saved`. Nothing
  changed: the same address with no notice.

## Confirm remove: `/leave-settings/holidays/[id]/remove`

- A link back: "Back to Leave settings"
- Heading 1: "Remove <name>?"
- Text: "<date with weekday> will count as a working day again. Leave requests across it will
  use one more day."
- Buttons: "Remove holiday" (submit) and a link "Cancel" → `/leave-settings`
- When the action refuses with a form error (`holiday_not_found`, `no_access`): the form shows
  the message only, with no button.
- After the removal: go to `/leave-settings?year=<the holiday's year>&notice=holiday_removed`.

## Messages

The change functions return these keys (`contracts/changes.md`). Show these words. `<days a>`
means a number of days as in "Labels" ("1 day", "2 days", "0.5 days").

| Key | Field | Text |
|---|---|---|
| `leave_type_required` | Leave type | "Choose a leave type" |
| `leave_type_not_available` | Leave type | "This leave type is no longer available. Choose another." |
| `start_date_required` | Start date | "Enter a start date" |
| `start_date_invalid` | Start date | "Enter a real date" |
| `end_date_required` | End date | "Enter an end date" |
| `end_date_invalid` | End date | "Enter a real date" |
| `end_before_start` | End date | "The end date can't be before the start date." |
| `crosses_year` | End date | "Leave can't cross into a new year. Make one request for each year." |
| `year_not_allowed` | Start date | "Choose dates in <this year> or <next year>." |
| `half_day_two_dates` | Half day | "A half day must start and end on the same day." |
| `reason_too_long` | Reason | "Reason must be 500 characters or fewer" |
| `overlap` | Start date | "You already have leave on <dates of the other request>. Choose other dates." The dates show as one day or as "<start> to <end>", never with "(half day)": a half day blocks its whole date |
| `no_working_days` | Start date | "These dates have no working days. Choose other dates." |
| `over_balance` | Leave type | "You have <available as a number> <leave type name> day available. This request needs <needed as a number>." with "day" when available is 1, otherwise "days". Example: "You have 2 Annual days available. This request needs 3." |
| `comment_required` | Comment | "Enter a comment to say why you are rejecting this request." |
| `comment_too_long` | Comment | "Comment must be 500 characters or fewer" |
| `not_pending` | (form) | "This request is no longer pending." |
| `requester_exited` | (form) | "<first name> has exited. This request can't be decided." |
| `approve_over_balance` | (form) | "<first name> has <days a: allocated minus used> of <leave type name> left for <year>. This request needs <days a: needed>." Example: "Sara has 1 day of Annual left for 2026. This request needs 2 days." |
| `leave_started` | (form) | "You can't cancel leave that has already started." |
| `not_cancellable` | (form) | "This request can't be cancelled." |
| `not_found` | (form) | "We can't find this request." |
| `no_access` | (form) | "You don't have access to this" |
| `type_name_required` | Name | "Enter a name" |
| `type_name_too_long` | Name | "Name must be 60 characters or fewer" |
| `type_name_taken` | Name | "There is already a leave type with this name." |
| `days_invalid` | Days per year | "Enter a number from 0 to 366, like 18 or 7.5, or leave it empty" |
| `paid_required` | Paid or unpaid | "Choose paid or unpaid" |
| `type_not_found` | (form) | "We can't find this leave type." |
| `alloc_type_required` | Leave type | "Choose a leave type" |
| `alloc_year_invalid` | Year | "Choose a year" |
| `alloc_days_required` | Days | "Enter a number of days" |
| `alloc_days_invalid` | Days | "Enter a number from 0 to 366, like 18 or 7.5" |
| `holiday_date_required` | Date | "Enter a date" |
| `holiday_date_invalid` | Date | "Enter a real date" |
| `holiday_year_not_allowed` | Date | "Choose a date in <this year> or <next year>." |
| `holiday_date_taken` | Date | "There is already a holiday on this date." |
| `holiday_name_required` | Name | "Enter a name" |
| `holiday_name_too_long` | Name | "Name must be 80 characters or fewer" |
| `holiday_not_found` | (form) | "We can't find this holiday." |

## Actions

Server actions. Each one checks with the guard again, whatever the page did.

**`app/(app)/my-leave/actions.ts`**

| Action | From | Guard calls | Calls | On success |
|---|---|---|---|---|
| `applyLeaveAction` | `/my-leave/apply` | `employeeTarget(user.id)`, `authorize('leave.apply', target)` | `applyForLeave` | `/my-leave?notice=applied` (with `year` for next year) |
| `cancelLeaveAction` | `/my-leave/requests/[id]/cancel` | `leaveRequestTarget(id)`, `authorize('leave.cancel', target)` | `cancelLeave` | `/my-leave?notice=cancelled` |

**`app/(app)/approvals/actions.ts`**

| Action | From | Guard calls | Calls | On success |
|---|---|---|---|---|
| `approveLeaveAction` | `/approvals` | `leaveRequestTarget(id)`, `authorize('leave.approve', target)` | `approveLeave` | `/approvals?notice=approved` |
| `rejectLeaveAction` | `/approvals/[id]/reject` | `leaveRequestTarget(id)`, `authorize('leave.reject', target)` | `rejectLeave` | `/approvals?notice=rejected` |

**`app/(app)/leave-settings/actions.ts`**

| Action | From | Guard calls | Calls | On success |
|---|---|---|---|---|
| `addLeaveTypeAction` | types/new | `authorize('leave.configure', none)` | `addLeaveType` | `?notice=type_added` |
| `editLeaveTypeAction` | types/[id]/edit | same | `editLeaveType` | `?notice=type_saved` |
| `setAllocationAction` | allocations | same | `setAllocationForEveryone` | `?notice=days_set` |
| `addHolidayAction` | holidays/new | same | `addHoliday` | `?year=…&notice=holiday_added` |
| `editHolidayAction` | holidays/[id]/edit | same | `editHoliday` | `?year=…&notice=holiday_saved` |
| `removeHolidayAction` | holidays/[id]/remove | same | `removeHoliday` | `?year=…&notice=holiday_removed` |

- The guard refuses → the action returns the `no_access` form error. Nothing is saved.
- `leaveRequestTarget` returns null → the `not_found` form error.
- The change function returns errors → the action returns them with the typed values.
- No action passes an employee id or a request id to a change function.
- For `year_not_allowed`, `alloc_year_invalid` and `holiday_year_not_allowed`, the action adds this
  year and next year (from `parseYear(undefined, today)`) to what it returns, so the form can show
  them.
- **The year in a redirect.** A change function returns no date, so the action
  works the year out itself, with `yearOf`:

  | Action | Year from |
  |---|---|
  | `applyLeaveAction` | the start date that was posted (it is a real date once the request is saved) |
  | `cancelLeaveAction` | `getRequestSummary(gate.grant)`, read before `cancelLeave` is called: the request's start date |
  | `addHolidayAction`, `editHolidayAction` | the date that was posted. For an edit this is the holiday's date after the save |
  | `removeHolidayAction` | `getHoliday(gate.grant, holidayId)`, read before `removeHoliday` is called. Null → the `holiday_not_found` form error, and `removeHoliday` is not called |

  The two My leave actions add `year=` only when that year is next year. The three holiday
  actions always add `year=<the holiday's year>`; the settings page shows this year for any value
  that is not next year (`parseYear`).
- Each action calls `revalidatePath('/', 'layout')` before it redirects, so My leave, Approvals,
  Leave settings and the profile's "On leave" all show the change.
- Something unexpected → the phase 1 error screen, "Something went wrong" and "Try again".
