# Batch 06: reviewer verdict (003-leave)

**Who**: reviewer (Opus 5.5) | **When**: 2026-12-04 | **Tasks**: T035, T036, T042–T045, T050, T051 (all `[Rule]`)
**Scope**: the uncommitted changes in `lib/` that `batch-06-builder.md` lists:
`lib/domain/leave-decisions.ts` and its test (adds `decideCancel`), `lib/data/leave-changes.ts` and its test (adds
`cancelLeave`), and the new `lib/domain/leave-settings.ts`, `lib/data/leave-settings-changes.ts`
and their tests. I compared them with `contracts/changes.md` §1 and §2, `data-model.md`
("activity_log"), `supabase/migrations/20261203182555_foundation.sql`, `lib/data/write.ts` and
the installed `postgres` 4.2.0. I committed nothing and changed no code.

## Verdict: PASS

No blocking findings. The "set days for everyone" statement (Q7) is correct as written, and its
casts are needed (see below). Five notes follow, none of which blocks batch 07. One of them is a
contract wording fix (Q9).

## Runs (mine)

| Check | Result |
|---|---|
| `npm test` | 37 files, 1461 tests passed (same as the builder's count; `tests/write-coverage.test.ts` included) |
| `npm run lint` | no findings |
| `npx tsc --noEmit` | no errors |

I did not repeat the builder's break tests. Their list covers each of the checks below, and each
break was caught.

## Real grants in tests: OK

- **Settings** (`leave-settings-changes.test.ts`): every grant meant to work comes from
  `authorize('leave.configure', { kind: 'none' })` as Priya, with the session and lookups mocked.
  The "another action" grant is a real `section.view` grant from `authorize()`. The cast and the
  copy are the only grants not made by `authorize()`, and both cases must be refused. All six
  functions run through the same grant cases (`describe.each(CHANGES)`): each throws before any
  query, and `begin` is never called.
- **Cancel** (`leave-changes.test.ts`): the grants come from `leaveRequestTarget()` then
  `authorize('leave.cancel', …)`. The wrong-target case uses a real grant, with `can` mocked once.
  The cast and the copy appear only in refusal cases.

## Each `tx` query awaited in turn: OK

- I read all seven change functions. Each awaits the lock, then each read, then the one write, in
  turn. Neither file has a `Promise.all`, an array of queries or a query that is not awaited. The
  `.map(` calls only turn result rows into values.
- `tx(columns, keys)` in the two edits is a helper, not a query.
- Every change function has a "one query at a time" test (the delayed-answer counter from batch
  04), and each requires `mostWaiting` to be 1.

## One transaction with its log row: OK

- All seven changes run inside one `saveChange`, with the lock `select pg_advisory_xact_lock(7003)`
  as the first query. `saveChange` writes the log row with the same handle.
- A refusal returns `refused`, and "nothing changed" returns `no_change`. Both roll back and write
  no log row. The tests check every case in `REFUSALS` and `HOLIDAY_REFUSALS`, and both edits and
  set-days for "nothing changed".
- In `addLeaveType`, `editLeaveType`, `addHoliday` and `editHoliday`, a caught `23505` returns
  `refused`. `saveChange` then throws `NotSaved` inside `begin`, so the transaction the failed
  query aborted is rolled back. Errors on other constraints, or with no constraint name, are
  passed on, and tests check this.
- Constraint names match the migration's defaults: `name text not null unique` gives
  `leave_types_name_key`, and `holiday_date date not null unique` gives
  `holidays_holiday_date_key`.
- The log rows match `data-model.md` "activity_log" row by row:
  - `leave.cancel`: `status` only, before and after.
  - `leave_type.create`: before null; after holds the six columns.
  - `leave_type.edit` and `holiday.edit`: only the changed columns, from `diffFields`.
  - `leave_allocation.set`: before holds `leave_type_id`, `year` and `previous` (`"none"` for no
    row); after holds `leave_type_id`, `year`, `days` and `people_changed`.
  - `holiday.create`: before null.
  - `holiday.delete`: before holds the date and name; after is null.

  No log row holds a day count or names a person.

## Q7: the "set days for everyone" statement

```sql
insert into leave_allocations (id, employee_id, leave_type_id, year, days)
select gen_random_uuid(), id, $1::uuid, $2::smallint, $3::numeric
from employees
where status <> 'exited'
on conflict (employee_id, leave_type_id, year) do update set days = excluded.days
```

I checked it against the migration and the driver. I found nothing that should fail:

- **The casts are needed. Keep them.** The driver sends strings and numbers with no type (oid 0;
  numbers as `'' + x`, so `20.5` goes as `'20.5'`). In an `insert … select`, a parameter in the
  select list has no column to take its type from, so Postgres would read it as `text`. Then
  `uuid`, `smallint` and `numeric` columns would refuse it. With the casts, each value gets the
  column's type. `numeric` goes into `numeric(4,1)` cleanly, because `checkAllocationInput` allows
  only 0 to 366 in steps of 0.5.
- `on conflict (employee_id, leave_type_id, year)` matches the unique rule
  `leave_allocations_one_per_year`.
- `employees.id` is the primary key, so no `(employee, type, year)` comes up twice. That rules
  out the "cannot affect row a second time" error.
- `gen_random_uuid()` is built into Postgres 13 and later, and runs once per row.
- `status <> 'exited'` uses a real value of `employee_status`. People who are still onboarding
  are included, as FR-036 asks. Exited people's rows are not touched.
- `id` and `status` can only mean `employees` columns (there is one table).
- It is one statement, however many people there are. The test runs it with 3 people and with
  200 (FR-052).
- `decideSetAllocation` reads the type and year first, and only for a type in the list it just
  loaded. So no unknown or non-UUID id reaches the `left join … on a.leave_type_id = $1` read.

The rest only a real run can show (T049, batch 07): Postgres accepting the statement and the
count it writes.

## `contracts/changes.md`, line by line

| Contract | Code | |
|---|---|---|
| §1 `decideCancel` steps 1–5 | same result for each status; `today < startDate` compared as text | OK |
| §1 cancel: `set` holds the status only; log `status` only | same; a test checks the update names none of the decision columns | OK |
| §1 `checkLeaveTypeInput`: `^\d{1,3}(\.[05])?$`, at most 366; `paid`/`unpaid`; `on` | same | OK |
| §1 `checkAllocationInput`: this year or next from `today`; days required | same | OK |
| §1 `checkHolidayInput`: this year or next; name 1–80 | same | OK |
| §1 `makeCode` | same rules; the 4 contract cases are tested | OK |
| §1 `decideAddLeaveType`: name taken (case and outer spaces ignored); always active; code; sort order = highest + 1 | same | OK |
| §1 `decideEditLeaveType`: not found; another type's name; `diffFields` on the 4 columns; `changed: false` | same; `code` and `sort_order` are never read from the form | OK |
| §1 `decideSetAllocation`: unknown type; `previous` and `people_changed`; all equal → `changed: false` | same; an empty company gives `changed: false` | OK |
| §1 add, edit and remove holiday | same; edit keeps its own date | OK |
| §1 required tests (leave-settings, decideCancel) | each contract item is there; I checked the values (`366.5`, `1,5`, `1.25`, `annual_3`, `***`, sort order 5, `20.25`, `{ "18": 3, none: 1 }`, 81 and 61 characters, and so on) | OK |
| §2 `cancelLeave(grant, today)`: id from `grantedLeaveRequestId(grant, 'leave.cancel')`; lock; load through `tx`; update `where id = … and status = <read>` | same | OK |
| §2 settings: `assertGrant(grant, 'leave.configure')` before `saveChange`; lock first | same in all six | OK |
| §2 a non-UUID id → "not found" with no query after the lock | edit type, edit holiday and remove holiday check it after the lock (case-insensitive pattern; an upper-case id is just not found) | OK |
| §2 set-days: one `insert … select … on conflict … do update`; ids from `gen_random_uuid()` | same | OK |
| §2 `removeHoliday`: `delete from holidays where id = …` through `tx` | same | OK |
| §2 `23505` on each unique rule → its message key | same | OK |
| §2 required tests (settings-changes, cancelLeave) | all there; for cancel, "decided_by is grant.user.id" is read as Q9 says | OK |

**Deviations accepted.** None of them changes what the contract asks for:

- Calling `checkAllocationInput` before loading the present days is needed to know which type
  and year to read.
- The extra exported types are fine.
- `loadHolidays` loading every year is right: a date is taken in any year.
- The `loadRequest` helper is fine, and the throw after `decideCancel` can't be reached.
- The extra cancel boundary tests are fine.

## Notes (not blocking)

| # | Where | Note | Suggestion |
|---|---|---|---|
| N1 | Contract §2, cancel (Q9) | "`decided_by` is `grant.user.id`" is listed for approve, reject **and** cancel. But §1 (`decideCancel`: "keeps `decidedBy`… out of `set`") and `data-model.md` say cancel leaves the decision fields alone. The code follows §1. | Fix the contract wording: limit that line to approve and reject. The code is right. |
| N2 | `cancelLeave` (Q10) | If the `where … and status = <read>` update matches no row, it still returns saved and logs. The app can't reach this: cancel is the only code that updates `leave_requests`, and it reads and writes under lock 7003. Approve and reject (T029) will take the same lock. | Optional, when T029 lands: add `returning id` to the update and treat zero rows as a refusal. It costs one line and keeps "no log row for no change" (FR-051) true even if a writer ever skips the lock. |
| N3 | `setAllocationForEveryone` | The people lock (7002) and the leave lock (7003) are different. A person added at the same moment, after the read and before the insert, gets the new days but is not counted in `people_changed`. Read committed lets the insert see them. | Very unlikely for a demo. No change. |
| N4 | `addLeaveType` | `leave_types_code_key` (unique `code`) is not mapped, so a collision would reach the error screen. `makeCode` reads every code under the lock, so only a write from outside the app could cause one. | No change. |
| N5 | Q6, editing a holiday | A holiday dated last year can't be renamed (`holiday_year_not_allowed`). This follows the contract, and the list screen shows only this year and next. | A product question for the owner, not a code fault. |

## The builder's questions

- **Q1** and **Q8** block T047, T053 and T054, not this batch. The field names the code uses now
  (in the header comment of `leave-settings.ts`) are a sensible default to write into the
  contract.
- **Q2**: `set` is `Partial<LeaveTypeRow>`, in camelCase as the contract's type says. The log and
  the update use column names. This is right.
- **Q3**: returning the leave type's id is fine. **Q4** and **Q5** match the contract.
- **Q7**: see above. **Q9**: see N1. **Q10**: see N2.

## Out of scope, not looked at

`specs/*/delivery/` other than the builder report, `.delivery/`, `.env*.local`, and any file the
builder report does not list.
