# Contract: Leave rules, changes and reads (Phase 3)

The pure leave rules, how each change is saved, and what each read returns. Covers spec FR-001 to
FR-043 and FR-049 to FR-054. Table details are in `data-model.md`. Screen words are in
`contracts/routes.md`.

**Changed in 006** (`specs/006-ui-polish/spec.md`): leave across New Year is saved as one request
per year (Story 10, check 18); a late joiner gets days only for the months left (Story 9, check 4);
HR records and cancels leave for someone, approvals can be undone or carry a note, leave that has
started can end early, and several requests can be approved at once (Story 10, checks 1, 6, 13, 14;
Story 11, check 3). The code comments name the 006 tasks. Rules below that those checks replace
no longer hold.

Everything in `specs/002-people/contracts/changes.md` still holds, as built: `saveChange`,
`WriteTx` and `WorkResult` (`lib/data/write.ts`); the `saved` / `no_change` / `refused` results;
`LogEntry` and `diffFields` (`lib/domain/change-log.ts`; `diffFields` compares plain values
only); `isCalendarDate` and `addDays` (`lib/domain/dates.ts`; `addDays` throws on text that is
not a real date); `grantedEmployeeId` and `employeeTarget`; and the two coverage tests.
`saveChange` calls `assertGrant(grant, grant.action)` before it opens the transaction, so a grant
that `authorize()` did not make never reaches `work`.

All dates are `YYYY-MM-DD` text. All day counts are numbers in steps of 0.5.

## 1. Pure rules

All in `lib/domain/`, with no database, clock or network. Tests are written first and seen to
fail (Principle III).

### `leave-days.ts`

```ts
isWorkingDay(date: string, holidays: ReadonlySet<string>): boolean
countWorkingDays(start: string, end: string, halfDay: boolean, holidays: ReadonlySet<string>): number
yearOf(date: string): number
```

- A working day is not a Saturday, not a Sunday and not in `holidays`. The day of the week is
  worked out in UTC from the date text, so no time zone can shift it.
- `countWorkingDays` counts the working days from `start` to `end`, both included. With
  `halfDay` true it returns 0.5 if `start` is a working day, else 0. If `end` is before `start`
  it returns 0.

**Required tests** (`leave-days.test.ts`). Use real 2026 dates; 2 March 2026 is a Monday.

- Monday to Friday of one week → 5. One Wednesday → 1.
- Thursday to the next Monday → 3. Friday to Monday → 2.
- Saturday to Sunday → 0. One Saturday → 0. One Sunday → 0.
- A range with a holiday on a Wednesday → one fewer. A holiday on a Saturday inside the range →
  no change. A range that is one holiday on a weekday → 0.
- Two holidays in one week, Monday to Friday → 3.
- Half day on a working day → 0.5. Half day on a Saturday → 0. Half day on a holiday → 0.
- A range across a month end (30 March to 2 April 2026 → 4) and across a leap day (28 February to
  1 March 2028 → 3).
- End before start → 0. `isWorkingDay` for a Friday (true), a Saturday (false), a holiday Monday
  (false). `yearOf('2027-01-04')` → 2027.
- The holiday set passed in is not changed.

### `leave-overlap.ts`

```ts
type OverlapRow = { id: string; startDate: string; endDate: string; status: LeaveRequestStatus };
findOverlap(start: string, end: string, existing: OverlapRow[]): OverlapRow | null
```

Returns the first row (earliest `startDate`) whose status is `pending` or `approved` and which
shares at least one date with `start`..`end`. Half days get no special case.

**Required tests** (`leave-overlap.test.ts`): no rows → null; a row that ends the day before the
new start (ends 5th, new starts 6th) → null; a row that starts the day after the new end → null;
one shared day at each end → that row; the new range inside a row; a row inside the new range;
the same single day (two half days) → that row; a `rejected` row and a `cancelled` row on the
same dates → null; a `pending` row and an `approved` row → each found; two overlapping rows → the
one that starts first.

### `leave-balance.ts`

```ts
type BalanceRequest = { leaveTypeId: string; startDate: string; endDate: string; halfDay: boolean;
                        status: LeaveRequestStatus };
type Balance = { allocated: number | null; used: number; pending: number; available: number | null };
type LeaveType = { id: string; name: string; daysPerYear: number | null; isActive: boolean; sortOrder: number };
type Allocation = { leaveTypeId: string; year: number; days: number };
type Card = Balance & { leaveTypeId: string; name: string };

allocatedDays(ownAllocation: number | null, typeDaysPerYear: number | null): number | null
balance(allocated: number | null, requests: BalanceRequest[], leaveTypeId: string, year: number,
        holidays: ReadonlySet<string>): Balance
buildCards(leaveTypes: LeaveType[], allocations: Allocation[], requests: BalanceRequest[],
           year: number, holidays: ReadonlySet<string>): Card[]
```

- `allocatedDays`: the person's own allocation if it is not null (0 counts as an allocation);
  else the type's days per year; else null. Null means "no limit".
- `balance` looks only at requests of `leaveTypeId` whose `yearOf(startDate)` is `year`.
  `used` sums `countWorkingDays` of the `approved` ones; `pending` sums the `pending` ones.
  `available` = allocated − used − pending, or null when allocated is null. It may be negative.
- `buildCards` returns one card per leave type, in `sortOrder`. It leaves out an inactive type
  unless its `used` or `pending` for that year is above 0.

**Required tests** (`leave-balance.test.ts`):

- `allocatedDays`: own 20 and type 18 → 20; own null and type 18 → 18; own 0 and type 18 → 0; own
  null and type null → null; own 5 and type null → 5.
- `balance`: allocated 18, approved 3 days and pending 2 days → 18, 3, 2, 13; no requests → 18,
  0, 0, 18; rejected and cancelled requests count for nothing; a request of another leave type
  counts for nothing; a request in 2027 counts for 2027 and not 2026; a half day counts 0.5; a
  request across a weekend and a holiday counts its working days only; allocated null → available
  null with used and pending still counted; used above allocated → a negative available
  (allocated 2, approved 3 → −1); adding a holiday inside an approved request lowers `used` by 1.
- `buildCards`: four active types → four cards in `sortOrder`; an own allocation beats the type's
  days; a person with no allocations gets each type's days; an inactive type with no days used →
  no card; an inactive type with a pending request this year → a card; allocations of another
  year are ignored.

### `leave-input.ts`

```ts
type LeaveInput = { leaveTypeId: string; startDate: string; endDate: string; halfDay: boolean;
                    reason: string | null };
checkLeaveInput(raw: Record<string, string | undefined>, today: string)
  → { ok: true; value: LeaveInput } | { ok: false; fieldErrors: Partial<Record<LeaveField, LeaveMessageKey>> }
checkRejectInput(raw) → { ok: true; comment: string } | { ok: false; fieldErrors: { comment: LeaveMessageKey } }
parseYear(value: string | string[] | undefined, today: string): { year: number; thisYear: number; nextYear: number }
```

- `LeaveField` is `leaveTypeId`, `startDate`, `endDate`, `halfDay` or `reason`.
- `checkLeaveInput` trims every value and applies the field rules in `data-model.md` ("Field
  rules for apply"), except "an existing type that is active", which `decideApply` checks.
  `halfDay` is true when the raw value is `on`. It returns every field error at once. Order for
  one field: required, then invalid, then the cross-field rules. `end_before_start`,
  `crosses_year` go on `endDate`; `year_not_allowed` goes on `startDate`; `half_day_two_dates`
  goes on `halfDay`. Cross-field rules are checked only when both dates are real dates.
- `checkRejectInput` trims `comment`; empty → `comment_required`; over 500 → `comment_too_long`.
- `parseYear` returns `nextYear` only when the value is exactly next year's number; anything
  else gives this year. `thisYear` is `yearOf(today)`.

**Required tests** (`leave-input.test.ts`), with `today = '2026-12-04'`:

- An empty form → `leave_type_required`, `start_date_required`, `end_date_required` together.
- `2026-02-30` as a start → `start_date_invalid`. `tomorrow` as an end → `end_date_invalid`.
- End before start → `end_before_start`. Same day → ok.
- `2026-12-30` to `2027-01-04` → `crosses_year`. `2025-12-30` to `2025-12-31` →
  `year_not_allowed`. `2028-01-03` → `year_not_allowed`. `2026-01-02` (past, this year) → ok.
  `2027-12-31` → ok.
- Half day `on` with two different dates → `half_day_two_dates`; with one date → ok and
  `halfDay` true; half day missing → false.
- Reason of 500 characters → ok; 501 → `reason_too_long`; spaces only → null; text with spaces
  around it → trimmed.
- `checkRejectInput`: empty, spaces only, 500 characters (ok), 501.
- `parseYear`: undefined → 2026; `'2027'` → 2027; `'2028'`, `'2025'`, `'abc'`, `''` → 2026; an
  array → its first item.

### `leave-decisions.ts`

One pure function per change. Each returns a refusal or exactly what to write and log.

```ts
type RequestRow = { id: string; employeeId: string; leaveTypeId: string; startDate: string;
                    endDate: string; halfDay: boolean; reason: string | null;
                    status: LeaveRequestStatus; decidedBy: string | null; decidedAt: string | null;
                    decisionComment: string | null };

type LeaveSnapshot = {
  leaveTypes: LeaveType[];          // every leave type
  allocations: Allocation[];        // the requester's own, any year
  requests: RequestRow[];           // every request of the requester
  holidays: ReadonlySet<string>;    // two years in a row: see §2, "Which holiday years"
};

type LeaveRefusal = { ok: false; fieldErrors: Partial<Record<LeaveField | 'comment', LeaveMessageKey>>;
                      formError?: LeaveMessageKey;
                      details?: { available?: number; needed?: number; typeName?: string;
                                  start?: string; end?: string; firstName?: string; year?: number;
                                  thisYear?: number; nextYear?: number } };

decideApply(raw, snapshot: LeaveSnapshot, ctx: { employeeId: string; newId: string; today: string })
  → LeaveRefusal | { ok: true; row: RequestRow; log: LogEntry }

decideApprove(request: RequestRow | null, requester: { status: EmployeeStatus; fullName: string } | null,
              snapshot: LeaveSnapshot, ctx: { deciderId: string; now: string })
  → LeaveRefusal | { ok: true; set: Partial<RequestRow>; log: LogEntry }

decideReject(request: RequestRow | null, requester: { status: EmployeeStatus; fullName: string } | null,
             raw, ctx: { deciderId: string; now: string })
  → LeaveRefusal | { ok: true; set: Partial<RequestRow>; log: LogEntry }

decideCancel(request: RequestRow | null, today: string)
  → LeaveRefusal | { ok: true; set: Partial<RequestRow>; log: LogEntry }
```

They never read the clock or make ids: `today`, `now` and `newId` are passed in. `details` holds
what a message needs. A refusal from `decideApply` always carries `details.thisYear` and
`details.nextYear` (from `ctx.today`), for the `year_not_allowed` message. Log entries are as in `data-model.md` ("`activity_log`").

**`decideApply`**, in order:

1. `checkLeaveInput(raw, ctx.today)`. Field errors → refuse with them.
2. The leave type is not in the snapshot, or not active → `leaveTypeId: 'leave_type_not_available'`.
3. `findOverlap` against `snapshot.requests` → `startDate: 'overlap'`, with `details.start` and
   `details.end` of the other request. `details` does not say whether that request is a half
   day: any shared date blocks, half day or not.
4. `countWorkingDays` is 0 → `startDate: 'no_working_days'`.
5. `allocatedDays` for the request's year (own allocation for that type and year, else the type's
   days). If not null: `balance` for that type and year. If the days needed are more than
   `available` → `leaveTypeId: 'over_balance'`, with `details.available`, `details.needed` and
   `details.typeName`.
6. Otherwise ok: `row` has `status: 'pending'` and empty decision fields.

Steps 3 to 5 stop at the first refusal.

**`decideApprove`**, in order:

1. `request` null → `formError: 'not_found'`.
2. `request.status` is not `pending` → `formError: 'not_pending'`.
3. `requester` null → `formError: 'not_found'`, with no `details` (there is no
   name for the "has exited" message; every request points at an employee row and no employee
   is ever deleted, so this is a guard). `requester.status` is `exited` →
   `formError: 'requester_exited'`, with `details.firstName`. Only an
   HR Admin reaches this refusal, or a Manager whose report exits between the guard and the
   save; the guard refuses a Manager before that (`contracts/permissions.md`, "Exited people").
   The step and its tests do not change.
4. `request.employeeId === ctx.deciderId` → `formError: 'no_access'` (the guard and the database
   refuse this too; the rule is the third check).
5. `allocatedDays` for the request's type and year. If not null: `balance` for that type and
   year; if `used` + this request's working days is more than allocated →
   `formError: 'approve_over_balance'`, with `details.firstName`, `details.typeName`,
   `details.year`, `details.available` (= allocated − used) and `details.needed`.
6. Otherwise ok: `set` = `status: 'approved'`, `decidedBy`, `decidedAt: ctx.now`.

The request's own days are in `pending` while it waits, so step 5 uses `used`, not `available`.
A request with 0 working days (a holiday was added) can be approved.

**The request's leave type at step 5.** A switched-off type is checked like any
other: requests already made can still be approved (spec, Edge Cases, "Leave type switched
off"), and the race test approves a request of a switched-off type (`quickstart.md` section 3).
If the type is not in the snapshot at all, there is no limit to check and step 5 passes. No
leave type is ever deleted (`data-model.md`), so that is a guard, not a real path.

**`decideReject`**: steps 1 to 4 as above. Then `checkRejectInput(raw)`; an error → refuse with
`fieldErrors.comment`. Otherwise ok: `set` = `status: 'rejected'`, `decidedBy`, `decidedAt`,
`decisionComment`.

**`decideCancel`**:

1. `request` null → `not_found`.
2. Status `pending` → ok.
3. Status `approved`: `today < request.startDate` → ok; otherwise `formError: 'leave_started'`.
4. Status `rejected` or `cancelled` → `formError: 'not_cancellable'`.
5. Ok means `set` = `status: 'cancelled'`.

**Required tests** (`leave-decisions.test.ts`), with a small hand-made snapshot (Annual 18,
Sick 10, Unpaid no limit, one inactive type; two holidays; `today = '2026-12-04'`):

- `decideApply`: a good request → a `pending` row with the employee id from `ctx`, a log entry
  with `before` null; an empty form → the three required keys; an unknown leave type and an
  inactive one → `leave_type_not_available`; overlap with a pending request and with an approved
  one → `overlap` with the other request's dates; overlap with a rejected or cancelled one → ok;
  dates that touch → ok; a weekend only → `no_working_days`; one holiday → `no_working_days`; a
  half day on a holiday → `no_working_days`; exactly the available days → ok; 0.5 more →
  `over_balance` with `available` and `needed`; pending days count against the balance (18
  allocated, 16 pending, ask 3 → refused); a no-limit type with a 30-day range → ok; a person
  with no allocation of their own uses the type's days; an own allocation of 2 beats the type's
  18; a request in 2027 uses the 2027 allocation even when 2026 is used up; a negative available
  (allocation lowered) → `over_balance` for a half day; `employeeId` in `raw` is ignored.
- `decideApprove`: null → `not_found`; an approved, rejected and cancelled request →
  `not_pending`; requester Exited → `requester_exited`; requester null → `not_found` with no
  `details`; decider is the requester → `no_access`;
  a pending request that fits → `set` with `approved`, the decider and `now`; used 16, allocated
  18, request 2 → ok (exactly the allocation); used 16.5, allocated 18, request 2 →
  `approve_over_balance` with `available` 1.5 and `needed` 2 (one request can't
  need 2.5 days, because a half day is one date); **two pending requests of 2 days with 3 days left: approve the
  first with the snapshot as it is → ok; approve the second with a snapshot where the first is
  now approved → `approve_over_balance`**; a no-limit type → ok whatever is used; an allocation
  lowered after the request was made → refused; a holiday removed after the request was made, so
  it needs one more day than is left → refused; the log holds `status`, `decided_by` and
  `decided_at` before and after.
- `decideReject`: `not_found` (also for a null requester), `not_pending`,
  `requester_exited`, `no_access` as above; no
  comment → `comment_required` and no `set`; a comment → `set` with `rejected`, the decider,
  `now` and the trimmed comment; a request over the balance can still be rejected.
- `decideCancel`: null → `not_found`; pending with a start date in the past → ok; approved,
  start tomorrow → ok; approved, start today → `leave_started`; approved, started yesterday →
  `leave_started`; rejected → `not_cancellable`; cancelled → `not_cancellable`; ok keeps
  `decidedBy`, `decidedAt` and `decisionComment` out of `set`; the log holds `status` only.

### `leave-settings.ts`

```ts
checkLeaveTypeInput(raw) → { ok: true; value: { name: string; daysPerYear: number | null; isPaid: boolean; isActive: boolean } } | field errors
checkAllocationInput(raw, today) → { ok: true; value: { leaveTypeId: string; year: number; days: number } } | field errors
checkHolidayInput(raw, today) → { ok: true; value: { holidayDate: string; name: string } } | field errors
makeCode(name: string, existingCodes: string[]): string

decideAddLeaveType(raw, existing: LeaveTypeRow[], newId: string)
  → SettingsRefusal | { ok: true; row: LeaveTypeRow; log: LogEntry }
decideEditLeaveType(current: LeaveTypeRow | null, raw, existing: LeaveTypeRow[])
  → SettingsRefusal | { ok: true; changed: false } | { ok: true; changed: true; set: Partial<LeaveTypeRow>; log: LogEntry }
decideSetAllocation(raw, leaveTypeIds: string[], current: { employeeId: string; days: number | null }[], today: string)
  → SettingsRefusal | { ok: true; changed: false } | { ok: true; changed: true; value: { leaveTypeId; year; days }; log: LogEntry }
decideAddHoliday(raw, existing: HolidayRow[], newId: string, today: string)
  → SettingsRefusal | { ok: true; row: HolidayRow; log: LogEntry }
decideEditHoliday(current: HolidayRow | null, raw, existing: HolidayRow[], today: string)
  → SettingsRefusal | { ok: true; changed: false } | { ok: true; changed: true; set: Partial<HolidayRow>; log: LogEntry }
decideRemoveHoliday(current: HolidayRow | null)
  → SettingsRefusal | { ok: true; log: LogEntry }
```

`LeaveTypeRow` = `{ id, code, name, daysPerYear, isPaid, isActive, sortOrder }`. `HolidayRow` =
`{ id, holidayDate, name }`. `SettingsRefusal` = `{ ok: false; fieldErrors; formError? }`. Field
rules and message keys are in `data-model.md`.

**Form field names.** `raw` is the form's fields as plain text. Its keys are the
keys of each check's `value`, and a field error is keyed by the same name:

| Form | Keys of `raw` | Raw values |
|---|---|---|
| Leave type (add, edit) | `name`, `daysPerYear`, `isPaid`, `isActive` | `isPaid`: `paid` or `unpaid`. `isActive`: `on` when ticked (edit only; it has no message) |
| Set days for everyone | `leaveTypeId`, `year`, `days` | `year`: the year's number as text |
| Holiday (add, edit) | `holidayDate`, `name` | `holidayDate`: `YYYY-MM-DD` |

The apply form's keys are `LeaveField` (above), and the reject form's one key is `comment`.
`contracts/routes.md` ("Form field names") gives the same list beside the labels.

**Order.** Each decide function runs its input check first and refuses with those
field errors. Only a form that passes is checked against the loaded rows (`type_name_taken`,
`alloc_type_required` for an unknown type, `holiday_date_taken`). So a "taken" message never shows
beside another field error. `decideApply` works the same way (steps 1 and 2).

- `checkLeaveTypeInput`: `daysPerYear` empty → null; otherwise it must match
  `^\d{1,3}(\.[05])?$` and be at most 366, else `days_invalid`. `isPaid` raw value is `paid` or
  `unpaid`. `isActive` is true when the raw value is `on`.
- `checkAllocationInput`: `year` must be `yearOf(today)` or the next year. `days` as above, but
  required.
- `checkHolidayInput`: the date's year must be this year or next year.
- `makeCode`: lower-case the name; turn each run of characters that are not `a`–`z` or `0`–`9`
  into one `_`; trim `_` from both ends; if the result is empty use `type`; if it is in
  `existingCodes` add `_2`, `_3`… until it is free.
- `decideAddLeaveType`: name taken (ignoring case and outer spaces) → `name: 'type_name_taken'`.
  The row gets `isActive: true` (whatever `raw` says), `code` from `makeCode`, and `sortOrder` =
  highest existing + 1 (1 when there are none).
- `decideEditLeaveType`: `current` null → `formError: 'type_not_found'`; name taken by **another**
  type → `type_name_taken`; `diffFields` on `name`, `days_per_year`, `is_paid`, `is_active`;
  nothing differs → `changed: false`.
- `decideSetAllocation`: leave type not in `leaveTypeIds` → `alloc_type_required`. `current` has
  one item per person who is not Exited, with their present allocation for that type and year
  (null when they have no row). If every item already has exactly `days` → `changed: false`. The
  log is as in `data-model.md`: `previous` counts people per old value (`"none"` for null), and
  `people_changed` is the number whose value differs.
- `decideAddHoliday` / `decideEditHoliday`: a date another holiday has → `holiday_date_taken`.
  Edit: `current` null → `formError: 'holiday_not_found'`; nothing differs → `changed: false`.
- `decideRemoveHoliday`: `current` null → `holiday_not_found`. The log has `before` = the row and
  `after` null.

**Required tests** (`leave-settings.test.ts`), with `today = '2026-12-04'`:

- Leave type input: empty name; a name of 60 (ok) and 61 characters; days empty → null; `0`,
  `18`, `0.5`, `366` → ok; `366.5`, `367`, `-1`, `1.25`, `abc`, `1,5` → `days_invalid`; paid
  missing → `paid_required`.
- `makeCode`: `Study leave` → `study_leave`; `Annual` when `annual` exists → `annual_2`, and
  `annual_3` when that exists too; `***` → `type`; `Maternity / Paternity` →
  `maternity_paternity`.
- `decideAddLeaveType`: a good input → active, the right code, sort order 5 after four types, a
  log with `before` null; `annual ` against `Annual` → `type_name_taken`; `is_active` off in
  `raw` is ignored.
- `decideEditLeaveType`: null → `type_not_found`; nothing changed → `changed: false`; days 18 →
  21 → `set` holds only `daysPerYear` and the log only `days_per_year`; days to empty → null; own
  name kept → ok; another type's name → `type_name_taken`; active off → `set` holds only
  `isActive`; `code` and `sort_order` in `raw` are ignored. (`set` is keyed like
  `LeaveTypeRow`; the log is keyed by column names, as `data-model.md` says.)
- Allocation input: no type; year 2026 and 2027 → ok; 2025, 2028, `abc` → `alloc_year_invalid`;
  days empty → `alloc_days_required`; `20`, `0`, `20.5` → ok; `20.25` → `alloc_days_invalid`.
- `decideSetAllocation`: an unknown type → `alloc_type_required`; three people at 18 and one with
  no row, new value 20 → `changed: true`, `previous` `{ "18": 3, "none": 1 }`, `people_changed`
  4; everyone already at 20 → `changed: false`; two at 20 and one at 18 → `people_changed` 1; an
  empty company → `changed: false`.
- Holiday input: no date; `2026-02-30`; a date in 2025 and in 2028 → `holiday_year_not_allowed`;
  2026 and 2027 → ok; empty name; a name of 80 (ok) and 81.
- `decideAddHoliday`: ok with a log; a taken date → `holiday_date_taken`. `decideEditHoliday`:
  null → `holiday_not_found`; a new name only → `set` holds `name`; its own date kept → ok;
  another holiday's date → `holiday_date_taken`; nothing changed → `changed: false`.
  `decideRemoveHoliday`: null → `holiday_not_found`; a row → a log with `after` null.

## 2. The change functions

Each takes a grant first and does all its work inside one `saveChange` call. Each starts its
`work` with the leave lock: `select pg_advisory_xact_lock(7003)` through `tx` (research 6). After
the lock it loads what the rule needs through `tx`, calls the pure decide function, and writes
what that returns. A refusal returns `refused`; "nothing changed" returns `no_change`.

**One query at a time.** Inside `work`, every query on `tx` is awaited before the next one
starts: `await` the lock, then each read, then each write, in turn. No `Promise.all`, no array of
queries, no query left un-awaited (research 6). The helper that loads the
snapshot awaits its four reads one after the other, as `loadSnapshot` in
`lib/data/people-changes.ts` does.

**Grants in tests.** Every test that needs a grant gets it from `authorize()`, as
`lib/data/people-changes.test.ts` does: mock `@/lib/auth/session`, `@/lib/data/employees`,
`next/navigation` and React's `cache`, and here also `@/lib/data/leave-facts`
(`getLeaveRequestFacts`); make the target with `employeeTarget()` or `leaveRequestTarget()`; call
`authorize(action, target)`. For the one case the real `can()` never allows (a `leave.approve`
grant with an employee target), wrap `can` in a mock for that test, as that file does. A cast
object or a copy is refused by `assertGrant`,
`grantedEmployeeId`, `grantedLeaveRequestId` and `saveChange` (002 `contracts/changes.md` §5).

### `lib/data/leave-changes.ts` (imports `server-only`)

```ts
type LeaveChangeResult = { ok: true; requestId: string } | LeaveRefusal;

applyForLeave(grant, input: Record<string, string | undefined>, today: string): Promise<LeaveChangeResult>
approveLeave(grant, now: string): Promise<LeaveChangeResult>
rejectLeave(grant, input, now: string): Promise<LeaveChangeResult>
cancelLeave(grant, today: string): Promise<LeaveChangeResult>
```

| Function | Grant | Who or what it acts on |
|---|---|---|
| `applyForLeave` | `leave.apply` | `grantedEmployeeId(grant, 'leave.apply')`: the signed-in person |
| `approveLeave` | `leave.approve` | `grantedLeaveRequestId(grant, 'leave.approve')` |
| `rejectLeave` | `leave.reject` | `grantedLeaveRequestId(grant, 'leave.reject')` |
| `cancelLeave` | `leave.cancel` | `grantedLeaveRequestId(grant, 'leave.cancel')` |

None has an employee id or request id parameter. The decider is `grant.user.id`.

Steps, the same for all four:

1. Read the id from the grant (this throws for a wrong grant, before any query).
2. Lock.
3. Load through `tx`: for apply, the snapshot for the signed-in person. For the other three, the
   request row by id; then, for approve and reject, the requester's `status` and `full_name`; and
   for approve, the snapshot for the requester. The snapshot is: every leave type; that person's
   allocations; that person's requests; holiday dates.
4. Call the decide function.
5. Refusal → `refused` with it. Otherwise write: apply inserts the row; the others update only
   the columns in `set`, `where id = … and status = <the status that was read>`.
6. Return `saved` with the decide function's log entry.

`now` and `today` come from the caller: `new Date().toISOString()` and
`todayInZone(COMPANY_TIME_ZONE, new Date())`.

**Which holiday years.** The private helper is
`loadSnapshot(tx, employeeId, firstYear)`. It reads the holiday dates of `firstYear` and of the
year after.

| Change | `employeeId` | `firstYear` | Why that is enough |
|---|---|---|---|
| Apply | the signed-in person | `yearOf(today)` | A new request lies in this year or next (spec FR-014) |
| Approve | the requester | `yearOf(request.startDate)` | The check counts only requests that start in the request's own year (`balance`), and each request lies inside one year |

`approveLeave` never takes the year from `now`. A request can stay Pending after its dates have
passed (spec, Edge Cases), so it may be decided in a later year. Its days must still be counted
with its own year's holidays (spec FR-041).

**A request that is not there.** If `approveLeave` or `rejectLeave` finds no row
for the grant's request, it reads nothing more. It calls the decide function with `null` for the
request and the requester and, for approve, an empty snapshot. The function refuses with
`not_found` at step 1.

**An update that changes no row.** The condition `status = <the status that was
read>` is a backstop. Every leave change holds lock 7003 from before its read to its commit, so
the status can't change in between. No function checks the number of rows changed.

**Required tests** (`lib/data/leave-changes.test.ts`, with `@/lib/data/db` mocked by 002's fake
transaction in `tests/helpers/fake-tx.ts`; grants as "Grants in tests" above):

- Each function: a grant for another action throws before any query; a grant whose target is the
  wrong kind throws; a grant forged with a cast, and a copy of a real grant, throw before any
  query and `begin` is never called.
- The lock is the first query of each function, and every query ran through the transaction's
  handle, none through the shared client.
- `applyForLeave`: the inserted row's `employee_id` is the grant's target, whatever `input`
  holds; a refusal runs no `insert` and writes no log row; a save runs one `insert into
  leave_requests` and exactly one `activity_log` insert through the same handle.
- `approveLeave`, `rejectLeave`, `cancelLeave`: the row loaded and updated is the grant's
  request; a refusal runs no `update` and writes no log row; a save runs one `update
  leave_requests` and exactly one `activity_log` insert. For `approveLeave` and `rejectLeave`,
  `decided_by` is `grant.user.id`. `cancelLeave` writes `status` only and leaves `decided_by`
  as it was (`data-model.md`, "what each change sets").
- `approveLeave`: the holiday read is for the request's own year and the year
  after, whatever `now` is. A request that starts in 2025, decided with `now` in 2026, reads
  2025 and 2026, and not 2027.
- Two approvals one after the other for two requests that together don't fit: the second, given
  rows that show the first as approved, is refused and writes nothing.

**Race test** (`lib/data/approval-race.db.test.ts`): described in `quickstart.md` section 3. It
is skipped unless `RUN_DB_TESTS` is `1`. It is in `lib/data/` and imports the client as `./db`,
because lint refuses that import anywhere else but `scripts/`. Its two grants are real ones: it
mocks only `@/lib/auth/session` (the HR Admin's id), `next/navigation` and React's `cache`, then
calls the real `leaveRequestTarget()` and `authorize('leave.approve', target)` for each request,
once, before the rounds.

### `lib/data/leave-settings-changes.ts` (imports `server-only`)

```ts
type SettingsChangeResult = { ok: true; id: string; changed: boolean } | SettingsRefusal;

addLeaveType(grant, input): Promise<SettingsChangeResult>
editLeaveType(grant, leaveTypeId: string, input): Promise<SettingsChangeResult>
setAllocationForEveryone(grant, input, today: string): Promise<SettingsChangeResult>
addHoliday(grant, input, today: string): Promise<SettingsChangeResult>
editHoliday(grant, holidayId: string, input, today: string): Promise<SettingsChangeResult>
removeHoliday(grant, holidayId: string): Promise<SettingsChangeResult>
```

All six need a grant for `leave.configure` (`assertGrant`, called before `saveChange`). A leave type id or holiday id is an
ordinary argument: these are settings, not one person's data. A value that is not a UUID is
treated as "not found": the lock is taken as always, and no query follows it.
The `id` in the result is the leave type's or the holiday's. For `setAllocationForEveryone` it
is the leave type's id; no caller reads it.

- Each: lock; load every leave type, or the holidays, through `tx`; call the decide function;
  write; return `saved` with its log.
- `setAllocationForEveryone` loads, for the chosen type and year, every person who is not Exited
  with their present allocation. On `changed: true` it runs one statement: `insert into
  leave_allocations … select … from employees where status <> 'exited' on conflict (employee_id,
  leave_type_id, year) do update set days = excluded.days`. Ids come from `gen_random_uuid()`.
- `removeHoliday` runs `delete from holidays where id = …` through `tx`.
- Error `23505` on `leave_types_name_key` → `type_name_taken`. On `holidays_holiday_date_key` →
  `holiday_date_taken`.

**Required tests** (`lib/data/leave-settings-changes.test.ts`, same fake):

- Each function: a grant for another action throws before any query; a forged grant and a copied
  grant throw before any query; the lock is the first query;
  a refusal writes nothing and no log row; a save runs its write and exactly one `activity_log`
  insert through the same handle.
- `editLeaveType` and `editHoliday`: nothing changed → no write and no log row.
- `setAllocationForEveryone`: one `insert into leave_allocations … on conflict` statement, one
  log row, whatever the number of people; everyone already at that number → no write.
- `removeHoliday`: one `delete from holidays`; the log row's `before` holds the date and name.
- `23505` on each of the two unique rules becomes its message key.
- A non-UUID id → the "not found" key and no query after the lock.

## 3. Read functions

**Live in**: `lib/data/leave.ts` (imports `server-only`). Each takes a grant first. A function
about one person or one request takes **no id**: it reads it from the grant.

| Function | Grant | Returns |
|---|---|---|
| `getLeaveOverview(grant, year)` | `leave.view` | For `grantedEmployeeId(grant, 'leave.view')`: `cards` (from `buildCards`) and `requests` (every request of that person, newest start first, each with the type's name, its working days, and the decider's full name) |
| `getApplyChoices(grant, thisYear)` | `leave.apply` | Active leave types (`id`, `name`) by sort order; holiday dates of this year and next; the signed-in person's cards for this year (for "available" beside the type) |
| `listPendingForApprover(grant)` | `leave.list_pending` | Rows the signed-in person may decide (research 3), oldest first: request id, requester's id and full name, their manager's full name or null, type name, dates, half day, reason, working days, and `available` for that type and year (null = no limit) |
| `getRequestSummary(grant)` | `leave.reject` or `leave.cancel` | For `grantedLeaveRequestId(grant, …)`: requester's full name, type name, dates, half day, reason, working days, status |
| `listLeaveTypes(grant)` | `leave.configure` | Every leave type row, by sort order |
| `getLeaveType(grant, leaveTypeId)` | `leave.configure` | One leave type row or null |
| `listHolidays(grant, year)` | `leave.configure` | Holidays of that year, by date |
| `getHoliday(grant, holidayId)` | `leave.configure` | One holiday row or null |

- Reads here use the shared `sql` client, outside any transaction. They may be started together;
  the client sends one query at a time on each connection (`max_pipeline: 1`).
- `listPendingForApprover` selects `pending` requests whose requester's status is not `exited`,
  ordered by `created_at`, then passes them through `filterDecidable(grant.user, rows)`. It works
  out `available` with `buildCards`-style maths from one extra read of the listed people's
  allocations and requests. The holidays it reads are those of every year in which a listed
  request starts, as `getLeaveOverview` does for the requests it lists. So the
  number in a row is the number the approval check will use.
- Every row `listPendingForApprover` returns is about a person whose leave the signed-in person
  may also view: a Manager's direct reports, or anyone for an HR Admin (PRD §5). So showing
  "available" there opens nothing new.
- None of these returns phone, emergency contact or email.
- And one grant-free read in `lib/data/leave-facts.ts`, used only by the guard:
  `getLeaveRequestFacts(id)` → `{ requestId, employeeId, managerId, requesterStatus }` or null
  (`contracts/permissions.md`). `requesterStatus` is the requester's `employees.status`:
  one more column in the same query, no new query.

No tests are required for the read functions beyond `tests/target-source.test.ts`. Their maths is
in the tested pure functions, and the browser tasks check what they return.
