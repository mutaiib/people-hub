# Batch 04: reviewer verdict (003-leave)

**Who**: reviewer (Opus 5.5) | **When**: 2026-12-04 | **Tasks**: T019, T020, T021, T022 (all `[Rule]`)
**Scope**: the files `batch-04-builder.md` lists in `lib/` and `tests/`, which are `lib/domain/leave-decisions.ts` and its test,
`lib/data/leave-changes.ts` and its test, and the diff in `tests/target-source.test.ts`. Compared with
`contracts/changes.md` §1 and §2, `data-model.md` ("activity_log"), the foundation migration and
`lib/data/write.ts`. I committed nothing.

## Verdict: PASS

No blocking findings. Four small notes below. None of them needs a change before batch 05.

## What I checked

### Runs (mine)

| Check | Result |
|---|---|
| `npx vitest run` on the three changed test files | 3 files, 77 tests passed |
| `npm test` | 35 files, 1184 tests passed (same as the builder's count) |
| `npm run lint` | no findings |
| `npx tsc --noEmit` | no errors |

### My own break tests (file restored, checked with `cmp`)

| Break | Caught by |
|---|---|
| `await lockLeave(tx)` changed to `void lockLeave(tx)` | "each query on the transaction's handle is answered before the next one starts" |
| `employeeId` taken from `input.employeeId` before the grant's id | "the person is the grant's target, whatever ids the form holds" |

The builder's own break tests (T020: four; T021: `Promise.all` and un-awaited queries) are in the
report. I did not repeat them.

### Real grants in tests: OK

- Every grant that should be valid comes from `employeeTarget(SARA_ID)` then `authorize()`, with
  `@/lib/auth/session`, `@/lib/data/employees`, `@/lib/data/leave-facts`, `next/navigation` and
  React's `cache` mocked. This is the set "Grants in tests" in the contract asks for.
- The wrong-target case builds a real grant through `authorize()`, using `can` mocked once
  (`mockReturnValueOnce(true)`). It also proves `assertGrant` accepts that grant first, so the
  error can only come from the target check. This is how the contract says to do it.
- Only two grants are not real: the cast and the copy. Both are cases that must be refused. Both
  check that no query ran and that `begin` was never called (`fake.transactions` is empty).

### Every `tx` query awaited, one at a time: OK

- `applyForLeave` awaits the lock, then `loadSnapshot`, then the insert. `loadSnapshot` awaits its
  four reads in turn. There is no `Promise.all`, no array of queries, and no query left
  un-awaited.
- `tx([...])` in the holiday read is a helper call, not a query, so it runs nothing by itself.
- Every query uses `tx`. The file never imports `sql`, and the test checks every query's handle is
  the transaction's handle.
- The extra test (deviation 2) works. Its wrapper delays each answer by one timer tick and counts
  queries still waiting, so any overlap pushes the count above 1. The break test above showed it
  fails. It is the only test that catches an un-awaited lock, so it is worth keeping.

### One transaction, with its log row: OK

- All the work runs inside one `saveChange`. On a save, `saveChange` writes the one
  `activity_log` row with the same handle after the insert (`lib/data/write.ts`).
- A refusal returns `outcome: "refused"`, so `saveChange` rolls back and writes no log row.
- The tests check: one `insert into leave_requests` and one `activity_log` insert on the same
  handle, the transaction committed, `writes()` exactly 2, and the log insert is the last query.
  Five refusal cases (form, inactive type, overlap, holiday, over balance) each check: no write,
  no log row, rolled back, and the exact refusal returned.
- The log entry matches `data-model.md` "activity_log" for Apply: `leave.apply`,
  `leave_request`, the request id, `before` null, and `after` with the seven named columns. It
  holds no day count. The actor is `grant.user.id` (from `saveChange`), and the test checks it is
  Sara.

### `contracts/changes.md`, line by line

| Contract | Code | |
|---|---|---|
| §1 types `RequestRow`, `LeaveSnapshot`, `LeaveRefusal` | same fields and types | OK |
| §1 `decideApply(raw, snapshot, ctx)` signature and return | same | OK |
| §1 never reads the clock or makes ids | `today`, `newId` and `employeeId` all come from `ctx` | OK |
| §1 every refusal carries `thisYear`, `nextYear` | all five refusal paths include them (Q3: the literal reading is the right one) | OK |
| §1 steps 1–6 in order; 3–5 stop at the first refusal | same order. Tests prove the order in four places: form before type, type before overlap, overlap before zero days, zero days before balance | OK |
| §1 step 5: own allocation for that type and year, else the type's days; refuse when needed > available; `available`, `needed`, `typeName` | same; uses `allocatedDays` and `balance` from batch 02 | OK |
| §1 step 6: `pending`, empty decision fields | same | OK |
| §1 required tests (all 19 `decideApply` items) | each one is there. The snapshot is built by hand as asked: Annual 18, Sick 10, Unpaid with no limit, inactive Study, two holidays, today 2026-12-04 | OK |
| §2 `LeaveChangeResult` and the `applyForLeave(grant, input, today)` signature | same; no id parameter | OK |
| §2 step 1: id from `grantedEmployeeId(grant, 'leave.apply')` before any query | same; `grantedEmployeeId` calls `assertGrant` | OK |
| §2 step 2: lock `select pg_advisory_xact_lock(7003)` is the first query | same text; the test checks the text and that it comes first | OK |
| §2 step 3: four reads (every type; that person's allocations; that person's requests; holidays) | same; the two person reads are bound to the grant's id (the test checks `values == [SARA_ID]`) | OK |
| §2 steps 4–6 | as above | OK |
| §2 "imports `server-only`" | first line | OK |
| §2 required tests for `applyForLeave` and "each function" | all there. Approve, reject, cancel and the two-approvals case belong to T026–T029 | OK |
| T022: add `leave.ts` and `leave-changes.ts` to `PER_PERSON_FILES` | done; the test stays green | OK |

**Deviation 1 accepted.** `loadSnapshot(tx, employeeId, thisYear)` takes a year. §1 `LeaveSnapshot`
says holidays are "this year and next year", and the year must come from somewhere. Taking it from
the caller's `today` keeps the database clock out. This is right.

### Will it run against the real database? (it has not yet)

I read it against `supabase/migrations/20261203182555_foundation.sql` and the installed
`postgres` 4.2.0:

- Every column name and table name matches the migration.
- `sort_order` and `year` are `smallint`, so the driver returns numbers. `days` and
  `days_per_year` are `numeric(4,1)`, which come back as text, and the code turns them into
  numbers. The dates and `decided_at` are read with `::text`.
- Insert values are strings and booleans. The driver sends strings with no type (oid 0), so
  Postgres converts them to `date` and to the `leave_request_status` enum itself.
- The insert sets all four `check` rules' columns safely: `end_date >= start_date` and "half day
  is one day" are already checked by `checkLeaveInput`. `decided_by` and `decided_at` stay null.
- `in ${tx([a, b])}`: I traced `node_modules/postgres/src/build.js`. The word before it is `in`,
  so the `in` builder runs and gives `in ($1,$2)`. It should work.

Batch 07 is still the first real run. I found nothing that should make it fail.

## Notes (not blocking)

| # | File | Note | Suggestion |
|---|---|---|---|
| N1 | `lib/data/leave-changes.ts` (holiday read) | `extract(year from holiday_date)::text in (…)` works, but it relies on how the driver reads the `in` helper and on how Postgres turns `extract` into text. Neither has run yet. | When the file is next opened (T029), a plain range would be simpler: `holiday_date >= <1 Jan this year> and holiday_date < <1 Jan the year after next>`, with both dates sent as YYYY-MM-DD text. No helper, no cast, and it can use the unique index. Fine to leave until batch 07 shows a problem. |
| N2 | `lib/data/leave-changes.test.ts` "reads dates as YYYY-MM-DD text and the holidays of this year and next" | It only checks that "2026" and "2027" appear in the values sent. It would still pass if the filter were on the wrong column. | Acceptable: the fake can't run SQL. The real check is batch 07. |
| N3 | `lib/domain/leave-decisions.ts` step 5 | `available !== null` can't be false there: `allocated` is already known not to be null. | Harmless. Leave it or drop it. |
| N4 | `lib/data/leave-changes.ts` | A changed `today` would move the holiday years and the "this year" in refusals together, which is right. But nothing checks `today` is a real date. | Fine: the caller passes `todayInZone(...)`. Revisit only if a caller ever passes form text. |

## Questions from the builder

- **Q1** (approve's holiday years) must be answered before T029, as the builder says. It does not
  touch this batch.
- **Q2** and **Q4** do not affect this batch.
- **Q3** is settled: contract §1 says "always carries", and the code does that.

## Out of scope, not looked at

`specs/*/delivery/` other than the builder report, `.delivery/`, `.env*.local`, and any file the
builder report does not list.
