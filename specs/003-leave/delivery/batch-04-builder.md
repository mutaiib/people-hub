# Batch 04: builder report (003-leave)

**Who**: builder (Sonnet 5.5); all four tasks in fresh Opus subagents | **When**: 2026-12-04 | Not committed.
Asked: T019, T020, T021, T022 (US2 apply: the rule, then the change function).
No `db:migrate`, `db:seed`, `db:check` or `test:race`. No dev server, no browser. T002b is still not applied.

## Read first

- **`applyForLeave` has not run against a database.** Its tests use the fake transaction, and the
  build only type-checks the SQL. No screen calls it yet (T024). Its first real run is in batch 07.
- **Q1 should be answered before batch 05 starts** (T029). It does not block this batch.
- The two `delivery/log.md` files show as changed. Not mine.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T019, T020 | Done, ticked | fresh Opus subagent 1 |
| T021, T022 | Done, ticked | fresh Opus subagent 2 |

After each subagent I read the code and ran `npm test` and `npm run lint` myself (and `npm run build`
after T022). I changed no `[Rule]` code.

## 2. Files changed (`git status --short`)

```
 M specs/002-people/delivery/log.md
 M specs/003-leave/delivery/log.md
 M specs/003-leave/delivery/parking-lot.md
 M specs/003-leave/tasks.md
 M tests/target-source.test.ts
?? lib/data/leave-changes.test.ts
?? lib/data/leave-changes.ts
?? lib/domain/leave-decisions.test.ts
?? lib/domain/leave-decisions.ts
?? specs/003-leave/delivery/batch-04-builder.md
```

`specs/002-people/delivery/log.md` and `specs/003-leave/delivery/log.md` are not mine.

## 3. Test output

### Final run (mine, after T022)

`npm test`:

```
 Test Files  35 passed (35)
      Tests  1184 passed (1184)
```

`npm run lint`: no findings. `npm run build`: compiled, TypeScript passed, 13/13 static pages.

1122 before this batch; 1166 after T020 (44 new); 1184 after T022 (16 new in
`leave-changes.test.ts`, 2 new file checks in `target-source.test.ts`).

### T019 failing, before the code (subagent 1's output)

Run 1, test file only. `npm test` stops at the type check:

```
lib/domain/leave-decisions.test.ts(7,8): error TS2307: Cannot find module '@/lib/domain/leave-decisions' or its corresponding type declarations.
```

Run 2, with a stub: real types, `decideApply` returns `{ ok: false, fieldErrors: {} }`:

```
 ❯ lib/domain/leave-decisions.test.ts (44 tests | 43 failed)
 Test Files  1 failed | 33 passed (34)
      Tests  43 failed | 1123 passed (1166)
     15 AssertionError: expected false to be true                       (each "→ ok" case)
     12 AssertionError: expected { ok: false, fieldErrors: {} } to deeply equal { ok: false, …   (full refusal with details)
      5 AssertionError: expected {} to deeply equal { startDate: 'no_working_days' }
      4 AssertionError: expected {} to deeply equal { startDate: 'overlap' }
      1 AssertionError: expected {} to deeply equal { leaveTypeId: 'over_balance' }
      1 AssertionError: expected {} to deeply equal { Object (leaveTypeId) }
      1 AssertionError: expected undefined to deeply equal { start: '2026-06-08', …(3) }
      4 Error: expected ok, got a refusal: {"ok":false,"fieldErrors":{}}
```

Why: each test expects a certain row and log, or a certain message key with its details. The stub
gives neither. The one test that passed on the stub is "does not change the snapshot".

With the code in, the subagent broke it four ways (`>` to `>=` in the balance check; allocation
year ignored; zero-days check skipped; inactive types allowed): 6, 1, 6 and 2 tests failed. File
restored (checked with `cmp`).

### T021 failing, before the code (subagent 2's output)

Run 1, no module yet:

```
lib/data/leave-changes.test.ts(3,31): error TS2307: Cannot find module '@/lib/data/leave-changes' or its corresponding type declarations.
```

Run 2, with a type-correct stub that returns `{ ok: false, fieldErrors: {} }` and does nothing:

```
 × a grant for another action throws before any query
 × a grant whose target is not an employee throws before any query
 × a grant forged with a cast: throws before any query, and begin is never called
 × a copy of a real grant: throws before any query, and begin is never called
 × a good request: the lock is the first query, and every query ran through the transaction's handle
 × a refused form: the lock is the first query, and every query ran through the transaction's handle
 × after the lock it reads the four parts of the snapshot, then inserts, then logs
 × each query on the transaction's handle is answered before the next one starts
 × a good request: one insert into leave_requests and exactly one activity_log insert, through one handle
 × the person is the grant's target, whatever ids the form holds
 × reads dates as YYYY-MM-DD text and the holidays of this year and next
 × a refusal (...) runs no insert, writes no log row ...   (5 cases: empty form, inactive type, overlap, holiday, over balance)
AssertionError: promise resolved "{ ok: false, fieldErrors: {} }" instead of rejecting      (the 4 grant tests)
AssertionError: expected [] to have a length of 1 but got +0                              (no transaction opened)
AssertionError: expected -1 to be +0                                                      (no lock query)
TypeError: Cannot read properties of undefined (reading 'text')                           (no snapshot read)
AssertionError: expected { ok: false, fieldErrors: {} } to deeply equal { ok: false, fieldErrors: { startDate: "overlap" }, details: {...} }
 Test Files  1 failed | 34 passed (35)
      Tests  16 failed | 1166 passed (1182)
```

Why: the stub never checks the grant, opens no transaction, takes no lock, reads and writes
nothing, and never reaches the rules. No test passed on it.

With the code in, the subagent started two reads together (`Promise.all`), then left the lock and
the insert un-awaited. The "one query at a time" test caught each, then the file was restored. It
catches an un-awaited query because its wrapper answers one timer tick later.

### Grants

Every valid grant in `leave-changes.test.ts` comes from `authorize()`. The only cast and the only
copy are the two cases that must be refused.

## 4. Questions (parked; none blocks this batch)

| # | Question | What the code does now |
|---|---|---|
| Q1 | **Before T029.** Which holiday years does approve load? `approveLeave` gets only `now` (a UTC time), and `LeaveSnapshot` says "this year and next year". A request still pending from last year, approved in January, would be counted without its own year's holidays | Apply takes the years from `today` |
| Q2 | `decided_at` is read as `decided_at::text` (like `2026-11-02 09:00:00+00`); `ctx.now` is ISO. Reject logs the old value "as it was". Should both be one format? | Apply never uses it |
| Q3 | The contract says every `decideApply` refusal carries `thisYear` and `nextYear` | Taken literally: field errors, type, overlap, zero days and balance refusals all carry them |
| Q4 | The id-scanner test names in `tests/target-source.test.ts` say "employeeId or managerId" but it also checks `requestId` | Not renamed |

## 5. Deviations from the task text

| Deviation | Why |
|---|---|
| T022: the private helper is `loadSnapshot(tx, employeeId, thisYear)`, not `loadSnapshot(tx, employeeId)` | "Holiday dates of this year and next" needs a year. It comes from the caller's `today` (company date), not the database clock |
| T021: one test beyond the contract's list, "each query on the transaction's handle is answered before the next one starts" | It tests contract §2 "One query at a time", which the fake cannot show by itself |

Otherwise none.

## 6. Parking-lot ideas added

One line in `parking-lot.md`: move the "queries still waiting" counter into
`tests/helpers/fake-tx.ts`.

Stopped after T022. The optional "commit before implement" hook was not run (builders never commit).
