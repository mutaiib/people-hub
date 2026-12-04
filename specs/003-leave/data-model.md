# Data Model: Leave (Phase 3)

**Feature**: `specs/003-leave` | **Date**: 2026-12-04

Phase 3 adds **no table, no column, no index and no database function**. Its one migration only
removes rights (`contracts/database.md`). It uses six of the nine tables
from `specs/001-foundation/data-model.md`. This file says how phase 3 reads and writes them.

## Tables used

| Table | Read | Written |
|---|---|---|
| `leave_types` | cards, apply form, settings, rule checks | add (insert), edit (update) |
| `leave_allocations` | cards, rule checks | "set days for everyone" (insert or update, many rows) |
| `leave_requests` | cards, history, Approvals, rule checks | apply (insert); approve, reject, cancel (update) |
| `holidays` | working-day counts, settings | add (insert), change (update), remove (delete) |
| `employees` | who asked, their manager, role and status; names. `getEmployeeFacts` now also reads `status` (`contracts/permissions.md`, "Exited people") | never |
| `activity_log` | never | one row per saved change (insert) |

Not touched: `departments`, `onboarding_tasks`, `policy_documents`.

## Worked-out values (never stored)

| Value | How |
|---|---|
| Working days of a request | Days from `start_date` to `end_date`, both included, that are not Saturday, not Sunday and not in `holidays`. A half day is 0.5 if its one day is a working day, else 0 |
| Year of a request | The year of `start_date` |
| Allocated (person, type, year) | Their `leave_allocations.days` for that type and year. If no row: the type's `days_per_year`. If that is empty: no limit |
| Used | Sum of working days of their `approved` requests of that type in that year |
| Pending | The same for `pending` requests |
| Available | Allocated − used − pending. Can be below zero. "No limit" when allocated is no limit |

`numeric` columns come back from the database as text. The data layer turns `days_per_year` and
`days` into numbers on read, and nowhere else.

## `leave_requests`: what each change sets

| Change | Columns set | Notes |
|---|---|---|
| Apply | `id` (new uuid), `employee_id` (the signed-in person, from the grant), `leave_type_id`, `start_date`, `end_date`, `half_day`, `reason`; `status = 'pending'` | `decided_by`, `decided_at`, `decision_comment` stay empty |
| Approve | `status = 'approved'`, `decided_by` (the signed-in person), `decided_at` (now) | only from `pending` |
| Reject | `status = 'rejected'`, `decided_by`, `decided_at`, `decision_comment` | only from `pending`; the comment is required |
| Cancel | `status = 'cancelled'` | from `pending`; or from `approved` while today is before `start_date`. `decided_by`, `decided_at` and `decision_comment` keep their values |

No request row is ever deleted or edited in any other way.

Every query of a change runs on the write handle `tx`, one at a time, each awaited before the
next (research 6).

### Status changes (as in 001)

```text
pending ──▶ approved ──▶ cancelled (only before the start date)
pending ──▶ rejected
pending ──▶ cancelled
```

### Field rules for apply (checked on the server before saving)

| Field | Rule | Message key |
|---|---|---|
| `leave_type_id` | chosen; an existing type that is active | `leave_type_required`, `leave_type_not_available` |
| `start_date` | a real calendar date as `YYYY-MM-DD` | `start_date_required`, `start_date_invalid` |
| `end_date` | a real calendar date; not before the start date | `end_date_required`, `end_date_invalid`, `end_before_start` |
| both dates | in the same calendar year; that year is this year or next year | `crosses_year`, `year_not_allowed` |
| `half_day` | on only when start and end are the same day | `half_day_two_dates` |
| `reason` | optional; trimmed; at most 500 characters; empty is stored as null | `reason_too_long` |

### Leave rules (pure, in `lib/domain/`)

| Rule | Refused when | Message key |
|---|---|---|
| Overlap | the dates share a day with another `pending` or `approved` request of the same person | `overlap` |
| Zero days | the request has 0 working days | `no_working_days` |
| Balance on apply | the type has a limit and the request needs more than available for its year | `over_balance` |
| Still pending | approve or reject of a request that is not `pending` | `not_pending` |
| Requester exited | approve or reject when the requester's status is `exited` | `requester_exited` |
| Balance on approve | the type has a limit and used + this request is more than allocated for its year | `approve_over_balance` |
| Reject comment | empty after trimming, or over 500 characters | `comment_required`, `comment_too_long` |
| Cancel | an `approved` request when today is on or after `start_date` | `leave_started` |
| Cancel | a `rejected` or `cancelled` request | `not_cancellable` |
| Unknown request | no such row | `not_found` |

The database still refuses, by itself: an end date before the start date; a half day over two
dates; a decision by the person who asked; a rejection with no comment (001).

## `leave_types`: what each change sets

| Change | Columns set | Notes |
|---|---|---|
| Add | `id` (new uuid), `code` (from `makeCode`), `name`, `days_per_year`, `is_paid`, `is_active = true`, `sort_order` (highest + 1) | `code` never shows on screen |
| Edit | any of `name`, `days_per_year`, `is_paid`, `is_active` | never `code` or `sort_order`. Only the changed columns |

No leave type is ever deleted.

| Field | Rule | Message key |
|---|---|---|
| `name` | trimmed; 1 to 60 characters; unique ignoring letter case | `type_name_required`, `type_name_too_long`, `type_name_taken` |
| `days_per_year` | empty (stored as null, no limit), or a number from 0 to 366 in steps of 0.5 | `days_invalid` |
| `is_paid` | `paid` or `unpaid` | `paid_required` |
| `is_active` | on or off (edit only) | – |

## `leave_allocations`: "set days for everyone"

One statement, for one leave type, one year and one number of days:

- for every employee whose status is not `exited`: insert a row (`id` new uuid, `employee_id`,
  `leave_type_id`, `year`, `days`), or, if they already have a row for that type and year, update
  its `days`.
- Exited people's rows don't change.
- If every such person already has exactly that number, nothing is written (no change).

| Field | Rule | Message key |
|---|---|---|
| leave type | an existing type (active or not) | `alloc_type_required` |
| year | this year or next year | `alloc_year_invalid` |
| days | required; a number from 0 to 366 in steps of 0.5 | `alloc_days_required`, `alloc_days_invalid` |

No allocation row is deleted. No request changes (spec FR-037).

## `holidays`: what each change sets

| Change | Columns set | Notes |
|---|---|---|
| Add | `id` (new uuid), `holiday_date`, `name` | |
| Change | `holiday_date`, `name` | only the changed columns |
| Remove | the row is deleted | the only delete in the app so far; it goes through the write handle |

| Field | Rule | Message key |
|---|---|---|
| `holiday_date` | a real calendar date in this year or next year; no other holiday on it | `holiday_date_required`, `holiday_date_invalid`, `holiday_year_not_allowed`, `holiday_date_taken` |
| `name` | trimmed; 1 to 80 characters | `holiday_name_required`, `holiday_name_too_long` |

## `activity_log`: the rows phase 3 writes

One row per saved change. `actor_id` is the signed-in person.

| Change | `action` | `entity_type` | `entity_id` | `before` | `after` |
|---|---|---|---|---|---|
| Apply | `leave.apply` | `leave_request` | request id | null | `employee_id`, `leave_type_id`, `start_date`, `end_date`, `half_day`, `reason`, `status` |
| Approve | `leave.approve` | `leave_request` | request id | `status`, `decided_by` (null), `decided_at` (null) | the same fields, new values |
| Reject | `leave.reject` | `leave_request` | request id | `status`, `decided_by`, `decided_at`, `decision_comment` (all as they were) | the same fields, new values |
| Cancel | `leave.cancel` | `leave_request` | request id | `status` | `status` |
| Add a leave type | `leave_type.create` | `leave_type` | type id | null | `code`, `name`, `days_per_year`, `is_paid`, `is_active`, `sort_order` |
| Edit a leave type | `leave_type.edit` | `leave_type` | type id | the changed fields, old values | the changed fields, new values |
| Set days for everyone | `leave_allocation.set` | `leave_allocation` | `<leave type id>:<year>` | `leave_type_id`, `year`, `previous`: how many people had each old value, for example `{ "18": 140, "none": 7 }` | `leave_type_id`, `year`, `days`, `people_changed` |
| Add a holiday | `holiday.create` | `holiday` | holiday id | null | `holiday_date`, `name` |
| Change a holiday | `holiday.edit` | `holiday` | holiday id | the changed fields, old values | the changed fields, new values |
| Remove a holiday | `holiday.delete` | `holiday` | holiday id | `holiday_date`, `name` | null |

- Field names are the column names. Ids are stored as ids; phase 4's log screen turns them into
  names.
- No row holds a day count or a balance (research 5).
- A refused change, and a save that changes nothing, write no row.
- "Set days for everyone" writes one row, not one per person (spec FR-052).

## What each screen reads

| Screen | Data |
|---|---|
| Cards (My leave, a person's leave) | all leave types; the person's allocations for the year; the person's `pending` and `approved` requests in the year; holidays in the year |
| Request list | all the person's requests, newest `start_date` first, with the leave type's name and the decider's `full_name`; holidays for their years |
| Apply form | active leave types (`id`, `name`), by `sort_order`; holiday dates for this year and next |
| Approvals | `pending` requests whose requester is not Exited, oldest `created_at` first, with the requester's `id`, `full_name` and manager's `full_name`, the type's name; then, for the people in the list, what the cards read, to work out "available" |
| Reject and cancel pages | one request: type name, dates, half day, reason, status, and the requester's `full_name` |
| Leave settings | all leave types by `sort_order`; holidays of one year by date |

A card shows for every active leave type. It also shows for an inactive type when the person has
used or pending days of it in the year shown.

## Sample data

No change. The 001 seed is enough: 4 leave types, allocations for 2026 and 2027 for everyone who
is not Exited, holidays for both years, and 20 requests with all four statuses, each inside one
year. Sara has a Pending Annual request for Arjun to decide. Vikram (no manager) tests "goes to
HR". A person added through the phase 2 screen tests "no allocation of their own".
