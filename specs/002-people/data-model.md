# Data Model: People (Phase 2)

**Feature**: `specs/002-people` | **Date**: 2026-12-03

Phase 2 adds **no table, no column, no migration and no database function**. It uses five of the
nine tables from `specs/001-foundation/data-model.md`. This file says how phase 2 reads and writes
them.

There is **one database**. The laptop and the live site both use it (001 amendment A5). Phase 2
changes only rows, so the code already live is not affected (research 10). The list of tables,
`TABLES` in `lib/seed/generate.ts`, does not change, so `npm run db:seed` and `npm run db:check`
work as they do in phase 1.

## Tables used

| Table | Read | Written |
|---|---|---|
| `employees` | directory, profile, forms, rule checks | add (insert), edit, exit, own contact (update) |
| `departments` | department list and filter | never |
| `leave_requests` | "On leave today" only | never |
| `onboarding_tasks` | template rows, when adding an employee | checklist copies for the new employee (insert) |
| `activity_log` | never | one row per saved change (insert) |

Not touched: `leave_types`, `leave_allocations`, `holidays`, `policy_documents`.

## `employees`: what each change sets

| Change | Columns set | Notes |
|---|---|---|
| Add | `id` (new uuid), `full_name`, `work_email`, `job_title`, `department_id`, `manager_id`, `role`, `join_date`; `status = 'onboarding'` | `exit_date`, `phone`, `emergency_contact`, `demo_login_order`, `demo_login_note` stay empty |
| Edit (HR) | any of `full_name`, `work_email`, `job_title`, `department_id`, `manager_id`, `role`, `join_date`, `phone`, `emergency_contact`; `updated_at = now()` | never `status`, `exit_date` or the two `demo_login` columns. Refused for an Exited person |
| Exit (HR) | `status = 'exited'`, `exit_date = today`, `demo_login_order = null`, `demo_login_note = null`, `updated_at = now()` | the database requires an Exited person to have no `demo_login_order` |
| Own contact | `phone`, `emergency_contact`, `updated_at = now()` | only the signed-in person's own row |

No row is ever deleted.

### Field rules (checked on the server before saving)

| Field | Rule | Message key |
|---|---|---|
| `full_name` | trimmed; 1 to 120 characters | `name_required`, `name_too_long` |
| `work_email` | trimmed; at most 254 characters; one `@`, no spaces, a dot in the part after `@`; unique ignoring case, Exited people included (the database's index is `employees_work_email_lower_key`) | `email_required`, `email_invalid`, `email_taken` |
| `job_title` | trimmed; 1 to 120 characters | `job_title_required`, `job_title_too_long` |
| `department_id` | an existing department | `department_required` |
| `manager_id` | answered: a person, or the value `none`. A person must pass `checkManager` | `manager_required`, and the rule messages below |
| `role` | `hr_admin`, `manager` or `employee`. Must pass `checkRoleChange` on edit | `role_required`, `role_has_reports` |
| `join_date` | a real calendar date as `YYYY-MM-DD`, past or future, with a year from 1900 to 2100 (amendment B4: a mistyped year such as 9999 gets a field message, and due dates can't run past what a date can hold) | `join_date_required`, `join_date_invalid` |
| `phone` | optional; trimmed; at most 30 characters; empty is stored as null | `phone_too_long` |
| `emergency_contact` | optional; trimmed; at most 200 characters; empty is stored as null | `emergency_contact_too_long` |

The words shown for each key are in `contracts/routes.md`.

### Reporting rules (pure, in `lib/domain/reporting.ts`)

| Rule | Refused when | Message key |
|---|---|---|
| Own manager | the chosen manager is the person themselves | `manager_self` |
| Loop | the person is found by walking up from the chosen manager | `manager_loop` |
| Manager exists | the chosen manager is not an employee | `manager_required` |
| Manager not Exited | the chosen manager's status is `exited` | `manager_not_allowed` |
| Manager's role | the chosen manager's role is `employee` | `manager_not_allowed` |
| Role change | the new role is `employee` and at least one direct report (see below) | `role_has_reports` |
| Exit | at least one direct report (see below) | `exit_has_reports` |
| Exit twice | the person is already Exited | `already_exited` |

**Who counts as a direct report** (amendment B3): a person whose `manager_id` is this person
**and whose status is not `exited`**. This one meaning holds everywhere: the "Direct reports" list
on a profile, "Working or On leave", the exit rule, the role-change rule and every count in a
message. An exit keeps the Exited person's `manager_id` (FR-022), and their own profile still
names that manager. But they are no longer counted or listed under the manager. Without this, a
manager with an Exited report could never be exited or made an Employee, because an Exited record
can't be edited to move it (FR-018, ER-4).

The database still refuses `manager_id = id` by itself (001, the check
`employees_not_own_manager`). Loops are refused only by the rule, which runs under the people lock
(research 4). The exit sets `status`, `exit_date` and the cleared `demo_login_order` in one
update, because the database checks them together (`employees_exit_date_matches_status`,
`employees_exited_not_on_sign_in_list`).

### Status changes in this phase

```text
(add) ──▶ onboarding ──HR exits them──▶ exited
                active ──HR exits them──▶ exited
```

`onboarding ──▶ active` belongs to phase 4. There is no way back from `exited`.

## `onboarding_tasks`: the copy made on add

For each template row (a row with no `employee_id`), in `sort_order`, insert one checklist row:

| Column | Value |
|---|---|
| `id` | new uuid, made by `crypto.randomUUID()` in `lib/data/people-changes.ts` (the column has no default) |
| `employee_id` | the new employee |
| `title`, `owner`, `sort_order` | copied from the template row |
| `due_offset_days` | empty |
| `due_date` | `join_date` + the template row's `due_offset_days` (calendar days) |
| `done_by`, `done_at` | empty |

- The number of copies equals the number of template rows at that moment (8 in the sample data).
  The code never assumes 8.
- A copy holds no link to its template row (001 data-model §7).
- Phase 2 never reads or changes these copies again.

## `activity_log`: the rows phase 2 writes

One row per saved change. `actor_id` is the signed-in person. `entity_type` is `employee`.
`entity_id` is the employee's id.

| Change | `action` | `before` | `after` |
|---|---|---|---|
| Add | `employee.create` | null | every field set on add, plus `checklist_tasks` (the number copied) |
| Edit | `employee.edit` | the changed fields, old values | the changed fields, new values |
| Exit | `employee.exit` | `status`, `exit_date` (null), and `demo_login_order` and `demo_login_note` if they were set | the same fields, new values |
| Own contact | `employee.edit_own_contact` | the changed fields, old values | the changed fields, new values |

- Field names in `before` and `after` are the column names, for example `job_title`.
- `manager_id` and `department_id` are stored as ids. Phase 4's log screen turns them into names.
- A save that changes nothing, and a refused change, write no row.
- Phone and emergency contact values are stored in the log when they change. Only HR Admins can
  read the log (`activity_log.view`), and HR may already see those fields.

## What the directory and profile read

| Screen | Columns |
|---|---|
| Directory, opening view (no search, no filter; amendment B12) | For each department: `id`, `name` and a count of its employees whose `status` is `onboarding` or `active`. One grouped read. The page adds the counts up for "<n> people work here". It reads no person's fields. Nothing is stored |
| Directory row (results view: a search or filter is set) | `id`, `full_name`, `job_title`, `status`, department `name`, manager `id` and `full_name`. At most the first 50 rows by `full_name`, then `work_email`; and with them `total`, the number of people who match (amendments B11 and B12). Neither is stored |
| Profile | `id`, `full_name`, `work_email`, `job_title`, `role`, `status`, `join_date`, `exit_date`, department `name`, manager `id` and `full_name`; direct reports: `id`, `full_name`, `job_title`, `status` |
| Contact (self or HR) | `phone`, `emergency_contact` |
| On leave today | ids of direct reports with an `approved` request where `start_date <= today <= end_date` |
| Manager list | `id`, `full_name`, `job_title` of people who are not Exited and whose role is `manager` or `hr_admin`, by name |

Direct reports on a profile leave out Exited people (see "Who counts as a direct report"). An
Exited person's own profile lists none, because of the exit rule.

## Sample data

No change. The 001 seed is enough: Meera (12 direct reports) tests the exit rule, Vikram tests "No
manager", the three Exited people test the Exited filter, and the 20 leave requests give "On
leave" cases when the seed's `--today` falls inside an approved one.

`npm run db:seed` replaces every row in all nine tables, the activity log included. Because there
is one database, it also resets what the live site shows.
