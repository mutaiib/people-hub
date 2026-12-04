# Data Model: Onboarding and oversight (Phase 4)

**Feature**: `specs/004-onboarding` | **Date**: 2026-12-04

Phase 4 adds **no table, no column, no index and no migration**, and no database function,
trigger or view. The nine tables are as `specs/001-foundation/data-model.md` made them. The two
migrations after it only remove rights (001's lockdown, 003's function lockdown). This file says
how phase 4 reads and writes them.

**How values are read** (as built in phases 2 and 3): a calendar date as `YYYY-MM-DD` text
(`::text` in the query), a moment as ISO text, a count as a number (`contracts/changes.md` §3).

## What phase 4 touches

| Table | Read | Written |
|---|---|---|
| `onboarding_tasks` | checklist rows only (`employee_id is not null`) | `done_by` and `done_at` of one checklist row (update) |
| `employees` | names, managers, departments, status, join date | `status` from `onboarding` to `active`, and `updated_at`, when a checklist is finished (update) |
| `activity_log` | every column, by HR Admins | one row per task marked done (insert, by `saveChange`) |
| `departments` | `id`, `name` | never |
| `leave_types`, `leave_allocations`, `leave_requests`, `holidays` | through 003's reads, and Approved requests of one week | only through 003's `approveLeave`, from Home |

Not touched: `policy_documents`. Template rows of `onboarding_tasks` (rows with no `employee_id`)
are neither read nor written.

**Never done in this phase**: an `insert` into `onboarding_tasks`. 002's `addEmployee` is the only
code that copies the template (spec FR-001).

## `onboarding_tasks`: the one change

| Change | Columns set | Condition |
|---|---|---|
| Mark as done | `done_by` = the signed-in person, `done_at` = now | `where id = <the grant's task> and done_by is null` |

The table's own check (001) still holds: `done_by` and `done_at` are set together, and a checklist
row has a due date and no offset.

**Status of a task** (not stored; worked out):

```text
open ──"Mark as done"──▶ done        (no way back)
open and due_date < today  = overdue
```

## `employees`: the one change

| Change | Columns set | Condition |
|---|---|---|
| Checklist finished | `status = 'active'`, `updated_at = now()` | `where id = <the new hire> and status = 'onboarding'`, in the same transaction as the last task |

Both updates run on the transaction's handle, one after the other, each awaited, after the
people lock (7002) and the three reads (`contracts/changes.md` §2, "One query at a time").

```text
onboarding ──last task marked done (this phase)──▶ active ──HR exits them (phase 2)──▶ exited
onboarding ──HR exits them (phase 2)──▶ exited
```

There is no way from `active` back to `onboarding`, and none out of `exited`.

## `activity_log`: the row phase 4 writes

One row per task marked done. `actor_id` is the signed-in person.

| Change | `action` | `entity_type` | `entity_id` | `before` | `after` |
|---|---|---|---|---|---|
| Mark a task done | `onboarding.complete_task` | `onboarding_task` | task id | `done_by` (null), `done_at` (null) | `done_by`, `done_at` |
| Mark the last task done | the same | the same | task id | the same, plus `employee_status: "onboarding"` | the same, plus `employee_status: "active"` |

- One row, not two, for the last task (research 5; spec FR-035).
- A refused change writes no row.
- Approving from Home writes 003's `leave.approve` row, through 003's function.

## `activity_log`: every row the screen must read

The 15 kinds, with where their fields are defined:

| `action` | `entity_type` | Written by | Fields |
|---|---|---|---|
| `employee.create`, `employee.edit`, `employee.exit`, `employee.edit_own_contact` | `employee` | 002 | `specs/002-people/data-model.md` |
| `leave.apply`, `leave.approve`, `leave.reject`, `leave.cancel` | `leave_request` | 003 | `specs/003-leave/data-model.md` |
| `leave_type.create`, `leave_type.edit` | `leave_type` | 003 | same |
| `leave_allocation.set` | `leave_allocation` (`entity_id` is `<leave type id>:<year>`) | 003 | same |
| `holiday.create`, `holiday.edit`, `holiday.delete` | `holiday` | 003 | same |
| `onboarding.complete_task` | `onboarding_task` | this phase | above |

Field names in `before` and `after` are column names, and ids are stored as ids. The screen turns
both into words (`contracts/routes.md`, "Field labels" and "Values").

Checked against the rules as built (`people-decisions.ts`, `leave-decisions.ts`,
`leave-settings.ts`): every key they write has a row in "Field labels". An edit stores only the
changed keys. One row is uneven: `leave_allocation.set` has `before: { leave_type_id, year,
previous }` and `after: { leave_type_id, year, days, people_changed }`. `decided_at` and
`done_at` are stored as ISO text.

## Filters on the log

| Filter | Address key | Rule | SQL condition |
|---|---|---|---|
| Who did it | `actor` | a UUID; anything else is dropped | `actor_id = …` |
| Kind of change | `kind` | one of `LOG_KINDS`; anything else is dropped | `action = …` |
| From | `from` | a real calendar date; anything else is dropped | `created_at >= <from 00:00 in the company time zone>` |
| To | `to` | a real calendar date; anything else is dropped | `created_at < <the day after to, 00:00 in the company time zone>` |
| Page | `page` | digits, 1 to 10000; anything else is 1 | `limit 51 offset (page − 1) × 50` |

Order: `created_at desc, id desc`. 001's index on `created_at` serves the order. The actor and
kind conditions need no index at this size (research 10).

## What each screen reads

| Screen or part | Data |
|---|---|
| Onboarding list; "Onboarding in progress" | people with status `onboarding`: `id`, `full_name`, `manager_id`, manager's `full_name`, `join_date`; their checklist rows: `id`, `employee_id`, `title`, `owner`, `sort_order`, `due_date`, `done_by`, `done_at` |
| A checklist | the person: `id`, `full_name`, `join_date`, `status`, `manager_id`; their checklist rows as above, with the doer's `full_name` |
| My tasks | open checklist rows of people with status `onboarding`, with the new hire's `id`, `full_name` and `manager_id` |
| Off this week | `approved` requests of people who are not Exited that share a date with the week: requester's `id`, `full_name`, `manager_id`; `start_date`, `end_date`, `half_day` |
| Headcount by department | departments: `id`, `name`; employees grouped by `department_id` and `status`, with a count. The same people as the directory's opening view counts (002 amendment B12) |
| My leave balances, My leave requests, Waiting for your approval | as 003 (`specs/003-leave/data-model.md`, "What each screen reads") |
| Activity log | 51 `activity_log` rows; then names for the ids they mention (`contracts/changes.md` §3) |
| "Who did it" options | people whose id appears as `actor_id`: `id`, `full_name` |

No read in this phase returns phone, emergency contact or work email, except where a log entry
itself holds a changed phone or emergency contact. Only HR Admins can read the log, and they may
see those fields anyway (002).

## Sample data

No change. The 001 seed is enough:

- 8 template tasks and 5 people with status Onboarding, each with 8 checklist tasks.
- With the seed loaded today: Kabir (joined 10 days ago) has 5 of 8 done, 1 overdue ("Add your
  phone number and emergency contact", his own task), and open tasks for his manager ("Agree
  goals for the first 90 days") and for HR ("First month check-in with HR"). One new hire joins
  in 5 days and has 0 of 8 done.
- Tasks the seed marks done have no log row. The log starts empty.
- 20 leave requests give rows for "Waiting for your approval": 6 are Pending, two of them from
  Arjun's team (Sara Khan and Isha Pillai) and two from Meera's.
- Loaded on 4 December 2026, **no Approved request touches this week**, so "Off this week" starts
  empty for everyone. The quickstart makes one: Sara applies for a day in this week and Arjun
  approves it.
- Headcount with the default size: 147 people (142 Active, 5 Onboarding; 3 Exited are left out).
  Engineering 39, Sales 33, Product 29, Operations 21, Finance 19, People 6. No two are equal, so
  the order needs no tie-break here.
- The six sign-in users: Priya (HR Admin), Arjun (Manager, 8 reports, Kabir among them), Sara
  (Employee, Arjun's team), Vikram (Manager with no manager), Kabir (new hire) and Meera (Manager,
  12 reports, none onboarding).
- The three Exited people keep their `manager_id`. None was on Arjun's or Meera's team.

## One database

There is nothing to migrate, so the code already live keeps working while this phase is built
(001 log, decision Y1). 003's lockdown migration must be on the branch before `npm run db:seed`
runs (it stops with exit code 2 otherwise). Tasks marked done, people made Active and log rows written during
development are ordinary data to the live code. `npm run db:seed` puts the sample company back
and empties the log.
