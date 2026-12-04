# Batch 06: builder report (003-leave)

**Who**: builder (Sonnet 5.5); all eight tasks in fresh Opus subagents | **When**: 2026-12-04 | Not committed.
Asked: T035, T036 (US4 cancel), T042 to T045 (US6 leave types and days), T050, T051 (US7 holidays).
No `db:migrate`, `db:seed`, `db:check` or `test:race`. No dev server, no browser. T002b is still not applied.

## Read first

- **None of the new SQL has run against a database.** The tests use the fake transaction, and the
  build only type-checks. No screen calls these functions yet. The "set days for everyone"
  statement is the one to watch (Q7).
- **T047, T048, T053 and T054 need the form field names in Q1**, and T054 needs an answer to Q8.
- **Batch 04**: I ran the settings and holiday tasks first and cancel last. It was committed
  (`5e37864`) and reviewed PASS while this batch ran. The cancel tasks only add to its four files;
  the only lines removed there are old import and header comment lines, replaced by longer ones.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T042, T043, T044, T045 | Done, ticked | fresh Opus subagent 1 |
| T050, T051 | Done, ticked | fresh Opus subagent 2 |
| T035, T036 | Done, ticked | fresh Opus subagent 3 |

After each subagent I ran `npm test` myself (and `npm run lint` after the first and last, and
`npm run build` at the end) and read the new code. I changed no `[Rule]` code.

## 2. Files changed (`git status --short`)

```
 M lib/data/leave-changes.test.ts
 M lib/data/leave-changes.ts
 M lib/domain/leave-decisions.test.ts
 M lib/domain/leave-decisions.ts
 M specs/003-leave/tasks.md
?? lib/data/leave-settings-changes.test.ts
?? lib/data/leave-settings-changes.ts
?? lib/domain/leave-settings.test.ts
?? lib/domain/leave-settings.ts
?? specs/003-leave/delivery/batch-06-builder.md
```

## 3. Test output

### Final run (mine, after T036)

`npm test`:

```
 Test Files  37 passed (37)
      Tests  1461 passed (1461)
```

`npm run lint`: no findings. `npm run build`: passed.

Count: 1184 before; +111 (T042) = 1295; +45 (T044) = 1340; +85 (T050) = 1425; +36 (T035) = 1461.
`tests/write-coverage.test.ts` is in that run and green.

### Failing output, before the code (pasted from the subagents' reports)

`npm test` runs the type check first, so each pair was run twice: with no code, then with a
type-correct stub.

**T042** (domain, leave types and days)

```
lib/domain/leave-settings.test.ts(10,8): error TS2307: Cannot find module '@/lib/domain/leave-settings' or its corresponding type declarations.
```

Stub whose functions throw:

```
 Test Files  1 failed | 35 passed (36)
      Tests  111 failed | 1184 passed (1295)
```

Why: all 111 fail with `Error: Not built yet (T043).` By group: checkLeaveTypeInput 32,
checkAllocationInput 27, decideEditLeaveType 16, decideAddLeaveType 15, decideSetAllocation 11,
makeCode 10.

**T044** (writes, leave types and days)

```
lib/data/leave-settings-changes.test.ts(3,71): error TS2307: Cannot find module '@/lib/data/leave-settings-changes' or its corresponding type declarations.
```

Stub:

```
 Test Files  1 failed | 36 passed (37)
      Tests  45 failed | 1295 passed (1340)
```

Why: the stub does nothing but throw. Most show `Error: Not built yet (T045).`; the grant and
error cases show `expected [Function] to throw error including 'This grant was not made by
authorize(…' / 'A grant for "section.view"…' / 'Fake failure' but got 'Not built yet (T045).'`.

**T050** (holidays, domain and writes)

```
lib/data/leave-settings-changes.test.ts(4,3): error TS2305: Module '"@/lib/data/leave-settings-changes"' has no exported member 'addHoliday'.
… the same for editHoliday, removeHoliday, checkHolidayInput, decideAddHoliday, decideEditHoliday,
decideRemoveHoliday and HolidayRow (8 errors)
```

Stubs:

```
 Test Files  2 failed | 35 passed (37)
      Tests  85 failed | 1340 passed (1425)
```

Why: all 85 are new holiday tests (43 domain, 42 data), and each fails against the stubs. The
reasons the subagent pasted: 55 × `Error: Not built yet (T051)`; 1 × expected the "section.view"
grant error, 2 × expected `This grant was not made by authorize(…`, 2 × expected `Fake failure`,
all five getting the stub's message instead. Those groups add up to 60. The report does not show
the reason lines for the other 25.

**T035** (cancel)

```
lib/data/leave-changes.test.ts(3,25): error TS2305: Module '"@/lib/data/leave-changes"' has no exported member 'cancelLeave'.
lib/domain/leave-decisions.test.ts(4,3): error TS2305: Module '"@/lib/domain/leave-decisions"' has no exported member 'decideCancel'.
```

Stubs:

```
 Test Files  2 failed | 35 passed (37)
      Tests  36 failed | 1425 passed (1461)
```

Why: 5 grant tests expected the guard's error (for example `A grant for "leave.reject" was used
where only [leave.cancel] is allowed.`) and got `cancelLeave is not built yet (T036).`; 16 other
`cancelLeave` tests failed with that message; 15 `decideCancel` tests with `decideCancel is not
built yet (T036).`

### Break tests (each file restored afterwards)

| Pair | Breaks tried | Result |
|---|---|---|
| T042 to T045 | lock not awaited, `Promise.all`, lock removed, update not awaited, UUID check removed, constraint name not checked, grant check removed, camelCase columns, upsert per person, 8 rule changes | All caught. One (adding `code` to the edit column list) survived because `set` never holds `code`, so it changes nothing |
| T050, T051 | delete not awaited, `Promise.all`, lock removed (add and remove), constraint name not checked | All caught |
| T035, T036 | lock not awaited, update not awaited, lock removed, status condition removed, `<` to `<=` | All caught |

### Grants and one query at a time

Every valid grant comes from `authorize()` (`leave.configure`, or `leaveRequestTarget()` then
`authorize('leave.cancel', …)`). Casts and copies appear only in cases that must be refused. Each
of the seven new change functions has a "one query at a time" test. I searched both data files:
no `Promise.` and no `.map(` over queries (the `.map(` hits turn result rows into values).

## 4. Questions (parked; none blocks this batch)

| # | Question | What the code does now |
|---|---|---|
| Q1 | **Before T047 and T053.** No document names the settings forms' fields | `name`, `daysPerYear`, `isPaid` (`paid`/`unpaid`), `isActive` (`on`), `leaveTypeId`, `year`, `days`, `holidayDate`. Field errors use the same keys |
| Q2 | `decideEditLeaveType` returns `set` typed `Partial<LeaveTypeRow>` (camelCase), but the test line says "`set` and log hold only `days_per_year`" | `set` is `{ daysPerYear }`; the log and the update use column names |
| Q3 | Which id does `setAllocationForEveryone` return? | The leave type's id |
| Q4 | A non-UUID id on edit or remove | Lock first, then "not found", no further query |
| Q5 | Can `type_name_taken` or `holiday_date_taken` show beside other field errors? | No. It is checked only once the form is valid |
| Q6 | A holiday dated last year can't be edited, not even its name (`holiday_year_not_allowed`). The list shows only this year and next | The full check applies on edit |
| Q7 | The "set days" upsert casts its values (`::uuid`, `::smallint`, `::numeric`) | Untested against a real database; first real run is T049 / batch 07 |
| Q8 | **Before T054.** The redirect after a holiday change needs the holiday's year. Remove gets no date, and the result is only `{ ok, id, changed }` | Nothing yet. The action could call `getHoliday` (T052) before `removeHoliday` |
| Q9 | Contract §2 lists "`decided_by` is `grant.user.id`" with cancel, but `data-model.md` says cancel leaves the decision fields as they are | Cancel writes `status` only; the log's actor is `grant.user.id` |
| Q10 | If cancel's update matches no row (status changed without the lock) | Still returns saved and logs. Every leave change takes lock 7003, so the app can't reach this |

## 5. Deviations from the task text

| Deviation | Why |
|---|---|
| T045: `setAllocationForEveryone` also calls `checkAllocationInput` before `decideSetAllocation` | It needs the type and year to know which present days to load |
| T043, T051: extra exported types `SettingsField`, `SettingsFieldErrors`, `LeaveTypeInput`, `AllocationInput`, `HolidayInput` | The task names only `LeaveTypeRow`, `SettingsRefusal`, `HolidayRow` |
| T051: `loadHolidays` reads holidays of every year | The task says "load holidays"; this catches a taken date in any year |
| T036: private helper `loadRequest(tx, requestId)`, and one check after the decision that cannot throw (for the type checker) | T029 can reuse the helper |
| T035: a few boundary cases beyond the contract's list | Pending and approved requests around today |

## 6. Parking-lot ideas added

None.

Stopped after T051 (with T035 and T036 run last). The optional "commit before implement" and
"commit after implement" hooks were not run (builders never commit).
