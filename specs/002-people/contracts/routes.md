# Contract: Routes and screen text for People (Phase 2)

Every address phase 2 adds or changes, who may open it, and the exact words on screen. Copy the
text word for word. Everything in `specs/001-foundation/contracts/routes.md` still holds: the
shell, "You don't have access to this", "Page not found", "Something went wrong", and
`Cache-Control: no-store` on every signed-in page.

Words in `<angle brackets>` are filled in. `<first name>` is the first word of the full name.

006 changes some of these screens: the directory's views, the manager field, the exit screen,
and the contact page, which moves to My profile. See "Changed later, in 006" in `../spec.md`.

## Addresses

| Address | What it is | Who may open it | Guard calls, in order |
|---|---|---|---|
| `/people` | Directory (replaces the phase 1 placeholder) | Any signed-in person | `authorize('section.view', people)`, then `authorize('employee.list', none)` |
| `/people/new` | Add employee | HR Admin | `authorize('employee.create', none)` |
| `/people/[id]` | Profile | Any signed-in person | `employeeTarget(id)`, then `authorize('employee.view', target)` |
| `/people/[id]/edit` | Edit employee | HR Admin | `employeeTarget(id)`, then `authorize('employee.edit', target)` |
| `/people/[id]/exit` | Confirm exit | HR Admin | `employeeTarget(id)`, then `authorize('employee.exit', target)` |
| `/people/[id]/contact` | Edit my contact details | The person themselves | `employeeTarget(id)`, then `authorize('employee.edit_own_contact', target)` |

- The edit, exit and contact pages make further guard calls to load what they show: the exit page
  also asks `employee.view` to read the name and direct reports. Each data function gets the grant
  for its own action (`contracts/changes.md` §4).
- Every `target` on this page comes from `employeeTarget(id)`. A grant carries its target, and the
  data functions about one person take the id from the grant, not from the page
  (`contracts/changes.md` §5).
- `employeeTarget(id)` returns null → "Page not found" (call `notFound()`).
- Something unexpected on `/people/new`, `/people/[id]/edit`, `/people/[id]/exit` or
  `/people/[id]/contact`, while the page loads or in its action → the phase 1 error screen,
  "Something went wrong" and "Try again". Each of the four has its own `error.tsx` for this, so
  it never shows the directory's or the profile's "We can't load …" text (amendment B5). Only
  `/people` and `/people/[id]` show those two texts.
- The database can't be reached when someone opens or reloads an address (not a move inside the
  app) → the phase 1 app-wide screen, "Something went wrong" and "Try again", with no menu. That
  holds for `/people` and `/people/[id]` too: the read of the signed-in person, which every
  signed-in page starts with, fails before the page's own error screen can show
  (`specs/001-foundation/research.md`: "The app can't reach its data | The same error screen";
  amendment B9).
- A query that runs out of its 10 seconds (`research.md` 10) is "something unexpected": it shows
  the error screens above, not a page that never finishes.
- The guard refuses → "You don't have access to this" (`<NoAccess />`), as in phase 1.
- Not signed in → `/sign-in`, as in phase 1.
- The People entry in the menu does not change. Its phase text in `SECTIONS` stays but is no
  longer shown.

## Browser tab titles

001's rule holds (`specs/001-foundation/contracts/routes.md`, "Browser tab titles"): a page's tab
title is its heading, then " · PeopleHub". The root layout adds " · PeopleHub"; a page sets only
the first part.

| Address | Tab title |
|---|---|
| `/people` | "People · PeopleHub" (as in phase 1) |
| `/people/new` | "Add employee · PeopleHub" |
| `/people/[id]` | "<full name> · PeopleHub" |
| `/people/[id]/edit` | "Edit <full name> · PeopleHub" |
| `/people/[id]/exit` | "Exit <full name>? · PeopleHub" |
| `/people/[id]/contact` | "Edit my contact details · PeopleHub" |
| Any of the four `[id]` addresses with an unknown or badly formed id | "Page not found · PeopleHub" |

- `/people` and `/people/new` set a fixed title with `export const metadata`.
- The four `[id]` pages use `generateMetadata`. It calls `employeeTarget(id)` first; null gives the
  title "Page not found" (Next.js keeps the page's own title when the page calls `notFound()`, as
  001 found in its task T049a). The contact page needs nothing more.
- The profile, edit and exit titles need the name. `generateMetadata` gets it the way the page
  does: `authorize('employee.view', target)`, then `getProfile(grant)`. If the guard refuses, it
  sets no title, and the tab shows "PeopleHub".
- A page that shows "You don't have access to this" keeps the title of its address, as in phase 1.

## Labels used on every screen

| Value | Shown as |
|---|---|
| Roles | "HR Admin", "Manager", "Employee" |
| Statuses | "Onboarding", "Active", "Exited" |
| A date | day, month name, year: "3 December 2026". This is for dates the app shows. The "Join date" field on a form is the Astryx date field: empty, it shows the browser's own hint; filled, it shows the date in Astryx's format. If the component can be set to day, month, year, set it so (task T059, B6); if it can't, its own format stays |
| No manager | "No manager" |
| An empty phone or emergency contact | "Not added" |
| Today's status | "Working", "On leave" |

## Directory: `/people`

- Page title (heading 1): "People"
- HR Admin only, a button that links to `/people/new`: "Add employee"
- A search form (method GET, address `/people`):
  - Text field, label: "Search by name or work email". Parameter `q`.
  - Select, label: "Department". First option: "All departments" (empty value), then each
    department by name. Parameter `department`.
  - Select, label: "Status". Options: "Onboarding and Active" (empty value, the default),
    "Onboarding", "Active", "Exited". Parameter `status` (`onboarding`, `active`, `exited`).
  - Button: "Search"
  - Shown only when a search or filter is set, a link to `/people`: "Clear search"

Under the form the page shows one of two views (amendment B12, which replaces B11). Which one
depends only on the address: "a search or filter is set" means `q`, `department` or `status`
holds a valid value (`isFiltered` from `parseDirectoryQuery`, unchanged). Both views are the same
for every role.

### The opening view: no search and no filter

The page is for two jobs: find a person, and see who is in a team. This view offers both and
lists nobody.

- A line: "1 person works here" or "<n> people work here". `<n>` is everyone who is Onboarding or
  Active. It is the sum of the department numbers below.
- Heading 2: "Browse by department"
- A list with one item for each department, by name. Each item holds:
  - the department's name, as a link to `/people?department=<id>`;
  - beside it, its number of Onboarding and Active people: "1 person" or "<n> people". A
    department with nobody shows "0 people" and is still a link.
- There is no table of people on this view.

### The results view: a search or filter is set

- Count, above the table: "1 person" or "<n> people", where `<n>` is how many people match. With
  no rows there is no count; the no-results text below stands alone.
- When more than 50 people match, the count line is instead: "Showing the first 50 of <n> people.
  Add more to your search to narrow it down." It is in the same place and the same style as the
  count. The table then has exactly 50 rows.
- Table columns: "Name", "Job title", "Department", "Manager", "Status"
  - Name links to `/people/<id>`.
  - Manager links to the manager's profile, or shows "No manager".
  - Status is a badge with the status label.
- The table has the caption "People" for screen readers.

Rows: the people the filters allow, by name (then by work email), **at most the first 50**
(FR-001, amendment B12). The search and the filters look at everyone before the cut, so a person
outside the first 50 is found by adding to the search. With no status chosen, Onboarding and
Active only (FR-005). There are no pages, no "Show more" and no address parameter for the cut.

### States

| State | View | Text |
|---|---|---|
| Loading | both | A skeleton in the shape of the form and some lines under it. One skeleton serves both views, because the loading screen can't read the address. `loading.tsx` does not change |
| Empty company (nobody is Onboarding or Active) | opening | The form, then "There are no people yet." No "people work here" line, no "Browse by department" and no department list |
| No results | results | "No people match your search" and the link "Clear search", which opens the opening view |
| 1 to 50 match | results | The count and the table, whole |
| More than 50 match | results | The "Showing the first 50 of <n> people…" line and 50 rows |
| Error | both | "We can't load the directory." and a button "Try again" |

"Clear search" always leads to the opening view. The only way to see Exited people is still the
status "Exited"; the opening view never counts them.

## Profile: `/people/[id]`

- A link back: "Back to People"
- Heading 1: `<full name>`. Under it: `<job title>` and the status badge.
- A notice at the top, when the address has `?notice=`:

  | Value | Text |
  |---|---|
  | `added` | "Employee added." |
  | `saved` | "Changes saved." |
  | `exited` | "<first name> has exited." |
  | `contact_saved` | "Contact details saved." |

  Any other value shows nothing.
- Buttons, each shown only when the guard allows it:
  - "Edit" → `/people/<id>/edit` (`employee.edit`, and the person is not Exited)
  - "Exit employee" → `/people/<id>/exit` (`employee.exit`, and the person is not Exited)
  - "Edit my contact details" → `/people/<id>/contact` (`employee.edit_own_contact`)
- Section, heading 2: "Job details". A list of label and value:
  - "Work email"
  - "Department"
  - "Role"
  - "Status"
  - "Join date"
  - "Exit date" (only for an Exited person)
  - "Manager": the manager's name as a link, or "No manager"
- Section, heading 2: "Contact details". Only when `employee.view_contact` is allowed.
  - "Phone"
  - "Emergency contact"
  - An empty value shows "Not added".
- Section, heading 2: "Direct reports"
  - One row per direct report, by name: the name as a link, and the job title. Exited people are
    not listed (`data-model.md`, "Who counts as a direct report").
  - When `employee.view_team_today` is allowed, each row also shows "Working" or "On leave".
  - With no direct reports: "Nobody reports to <first name>."

| State | Text |
|---|---|
| Loading | A skeleton in the shape of the profile |
| Unknown or badly formed id | "Page not found" and "Go to Home" (phase 1 screen) |
| Error | "We can't load this profile." and a button "Try again" |

## Add employee: `/people/new`

- A link back: "Back to People"
- Heading 1: "Add employee"
- One line under it: "New employees start as Onboarding."
- Fields, in order. All are required.

  | Label | Kind | Notes |
  |---|---|---|
  | "Full name" | text | |
  | "Work email" | email | |
  | "Job title" | text | |
  | "Department" | select | First option "Choose a department" (empty), then departments by name |
  | "Manager" | select | First option "Choose a manager" (empty), then "No manager" (value `none`), then each choice as "<full name>, <job title>" |
  | "Role" | select | First option "Choose a role" (empty), then "Employee", "Manager", "HR Admin" |
  | "Join date" | date | |

- Help text under "Manager": "Only managers and HR admins are listed. To choose someone else,
  change their role first."
- Buttons: "Add employee" (submit) and a link "Cancel" → `/people`
- After a save: go to `/people/<new id>?notice=added`.

## Edit employee: `/people/[id]/edit`

- A link back: "Back to <first name>'s profile"
- Heading 1: "Edit <full name>"
- The same seven fields as Add, filled in, with the same labels, options and help text. Then:

  | Label | Kind |
  |---|---|
  | "Phone (optional)" | text |
  | "Emergency contact (optional)" | text |

- Help text under "Emergency contact (optional)": "The name and phone number of someone to call
  in an emergency."
- The manager list leaves out the person being edited. If their current manager is not among the
  choices, the list still includes that manager, so opening and saving the form changes nothing.
- Status is not on the form.
- Buttons: "Save changes" (submit) and a link "Cancel" → `/people/<id>`
- After a save: go to `/people/<id>?notice=saved`. After a save that changed nothing: go to
  `/people/<id>` with no notice.
- If the person is Exited, the page shows no form. It keeps the link back and the heading 1
  "Edit <full name>", and shows: "<full name> has exited. Their record can't be changed." and the
  link "Back to <first name>'s profile".

## Confirm exit: `/people/[id]/exit`

- A link back: "Back to <first name>'s profile"
- Heading 1: "Exit <full name>?"
- When nobody reports to the person:
  - Text: "<first name> will no longer be able to sign in. Their record stays, and you can find it
    with the Exited filter. You can't undo this."
  - Buttons: "Exit employee" (submit) and a link "Cancel" → `/people/<id>`
- When people report to them (Exited people do not count): no button. Show the `exit_has_reports` message and the link "Back to
  <first name>'s profile".
- When the person is already Exited: no button. Show the `already_exited` message and the same
  link.
- If the exit action itself refuses (someone gained a report, or was exited, after the page
  opened): show its message, and no confirmation text or button, the same as the page shows for
  those two cases (amendment B7).
- In all three refusals the link back is the one at the top of the page. It is shown once, never
  a second time under the message (amendment B8).
- After the exit: go to `/people/<id>?notice=exited`. If HR exited herself, the guard then sends
  her to `/sign-in`.

## Edit my contact details: `/people/[id]/contact`

- A link back: "Back to my profile"
- Heading 1: "Edit my contact details"
- Fields: "Phone (optional)" and "Emergency contact (optional)", with the same help text as on
  Edit.
- Buttons: "Save changes" (submit) and a link "Cancel" → `/people/<id>`
- After a save: go to `/people/<id>?notice=contact_saved`. Nothing changed: `/people/<id>`.

## Forms: how errors show (FR-039)

- A message beside each field that needs fixing, tied to the field for screen readers.
- Above the form, when any field has an error: "Check the fields below and try again."
- A form error (one that is not about a single field) shows above the form in the same place.
- Every field keeps what the person typed.
- Focus moves to the message above the form.

## Messages

The change functions return these keys (`contracts/changes.md`). Show these words.

| Key | Field | Text |
|---|---|---|
| `name_required` | Full name | "Enter a full name" |
| `name_too_long` | Full name | "Full name must be 120 characters or fewer" |
| `email_required` | Work email | "Enter a work email" |
| `email_invalid` | Work email | "Enter a work email in the right format, like name@company.com" |
| `email_taken` | Work email | "Someone already has this work email" |
| `job_title_required` | Job title | "Enter a job title" |
| `job_title_too_long` | Job title | "Job title must be 120 characters or fewer" |
| `department_required` | Department | "Choose a department" |
| `manager_required` | Manager | "Choose a manager, or choose \"No manager\"" |
| `manager_self` | Manager | "A person can't be their own manager" |
| `manager_loop` | Manager | "This would create a reporting loop: <chosen manager's full name> already reports up to <employee's full name>" |
| `manager_not_allowed` | Manager | "Choose someone who has not exited" (since 006, Story 10, check 9; it was "Choose someone who is a manager or an HR admin and has not exited") |
| `role_required` | Role | "Choose a role" |
| `role_has_reports` | Role | "1 person reports to <first name>. Give them a new manager first." or "<n> people report to <first name>. Give them a new manager first." |
| `join_date_required` | Join date | "Enter a join date" |
| `join_date_invalid` | Join date | "Enter a real date" |
| `phone_too_long` | Phone | "Phone must be 30 characters or fewer" |
| `emergency_contact_too_long` | Emergency contact | "Emergency contact must be 200 characters or fewer" |
| `exit_has_reports` | (form) | "1 person reports to <first name>. Give them a new manager first." or "<n> people report to <first name>. Give them a new manager first." |
| `already_exited` | (form) | "<first name> has already exited." |
| `exited_read_only` | (form) | "<full name> has exited. Their record can't be changed." |
| `not_found` | (form) | "We can't find this person." |
| `no_access` | (form) | "You don't have access to this" |

## Actions

All four are server actions in `app/(app)/people/actions.ts`. Each one checks with the guard
again, whatever the page did.

| Action | From | Guard calls | Calls | On success |
|---|---|---|---|---|
| `addEmployeeAction` | `/people/new` | `authorize('employee.create', none)` | `addEmployee` | `/people/<id>?notice=added` |
| `editEmployeeAction` | `/people/[id]/edit` | `employeeTarget`, `authorize('employee.edit', target)` | `editEmployee` | `/people/<id>?notice=saved` |
| `exitEmployeeAction` | `/people/[id]/exit` | `employeeTarget`, `authorize('employee.exit', target)` | `exitEmployee` | `/people/<id>?notice=exited` |
| `editOwnContactAction` | `/people/[id]/contact` | `employeeTarget`, `authorize('employee.edit_own_contact', target)` | `editOwnContact` | `/people/<id>?notice=contact_saved` |

- The guard refuses → the action returns the `no_access` form error. Nothing is saved.
- `employeeTarget` returns null → the `not_found` form error.
- The change function returns errors → the action returns them with the typed values.
- No action passes an employee id to a change function. `editEmployee`, `exitEmployee` and
  `editOwnContact` act on the person in the grant.
- Each action calls `revalidatePath('/people', 'layout')` before it redirects.
- Something unexpected → the phase 1 error screen, "Something went wrong" and "Try again".
