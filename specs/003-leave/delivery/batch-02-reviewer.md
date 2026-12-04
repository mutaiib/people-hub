VERDICT: PASS

# Batch 02: reviewer report (003-leave)

Scope: the T002a tick, the T002b file (not applied), and T007 to T014.

What I read:
- uncommitted changes only
- in `specs/003-leave/delivery/`, only the builder report
- the ticks in `tasks.md`

I did not open `.delivery/` or any `.env*.local` file. I ran no database command. I changed no code
or spec.

A note on the brief: the pure rules are in **§1** of `contracts/changes.md` ("Pure rules"), not §3,
which is "Read functions". I checked them against §1, `data-model.md` ("Field rules for apply",
"Leave rules") and `spec.md` (Clarifications, Edge cases, FR-001 to FR-012).

Reviewer: Opus 5.5. No blockers and no majors. There is one minor finding (n1), and my views on the
five questions (section 6).

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 32 files, 1112 tests |
| `npm run lint` | pass |
| T002b file against `contracts/database.md` §3 | I cut the SQL block out of section 3 and ran `diff` against `supabase/migrations/20261204044427_function_lockdown.sql`. It printed nothing, so the two are the same. There is no `create`, `grant` or `drop`, and the global line has no `in schema`. The two 001 migrations are unchanged (`git diff HEAD` is empty). The file sorts after them. |
| `LeaveMessageKey` against `contracts/routes.md`, "Messages" | I took the key column of that table and compared it by script with the type in `leave-input.ts:11-51`. Both have 40 keys and there is no difference. |
| Purity | The four modules import only `lib/domain/dates`, `lib/domain/leave-days` and types. None of them uses `Date.now`, `new Date()` or `process`. `leave-days.ts` works out the weekday with `Date.UTC`. |
| `[Rule]` on Opus | The builder report (section 1) says three fresh Opus subagents did the work, one per chain of tasks. |

### Test-first

- **T009** showed each of its 13 cases failing against a stub that throws. That is the right
  reason.
- **T007, T011 and T013** failed only with "Cannot find package" for their own new module. The
  code under test was missing, so this is the right reason under my role's rule. A bad path to a
  module that does exist would be the wrong reason, and that is not the case here.
- However, that kind of failure shows no single case red. So I checked that the tests have teeth
  in another way: I broke the code on purpose and saw whether the tests noticed.

**How I checked.** I made a copy of the repo in the scratchpad. In it I made one deliberate bug at
a time in the finished code and ran that module's tests:

| Deliberate bug | Tests that failed |
|---|---|
| Saturday counted as a working day | 6 |
| Holidays ignored | 5 |
| A half day on a non-working day still counts 0.5 | 2 |
| The end date left out of the range | 9 |
| Pending days not held (`allocated − used`) | 3 |
| An own allocation of 0 treated as none | 1 |
| The allocation's year ignored | 1 |
| Inactive types always hidden | 2 |
| No sort by `sortOrder` | 4 |
| Requests of another type counted | 1 |
| Last year allowed | 2 |
| Any half-day value counts as yes | 1 |
| A reason of exactly 500 characters refused | 2 |
| A comment of exactly 500 characters refused | 1 |
| No trimming | 7 |
| A half day allowed over two dates | 2 |

Every one was caught. Three changes passed the tests:
- **The `end < start` guard removed:** the loop already counts 0 in that case, so the change does
  not change behaviour.
- **The year taken from the end date instead of the start date:** the same thing, because
  `checkLeaveInput` keeps a request inside one year.
- **`parseYear` comparing numbers instead of text:** this one does change behaviour. See n1.

## 2. `leave-days.ts` (T007, T008)

Checked against §1, FR-010, FR-011 and the spec's edge case "Half day on a weekend or holiday".

- **`isWorkingDay`** (`:11-17`) is true when the day is not a Saturday, not a Sunday and not in
  `holidays`. The weekday comes from the date text in UTC.
- **`countWorkingDays`** (`:23-42`):
  - Both ends are included.
  - It steps one day at a time with 002's `addDays`.
  - A half day gives 0.5 when the start is a working day, and 0 otherwise.
  - An end before the start gives 0.
  - It never writes to `holidays`.
- **`yearOf`** returns the first four digits as a number.
- **Every required test is present** (`leave-days.test.ts:13-118`):
  - Each week shape: 5, 1, 3, 2, 0, 0 and 0.
  - A holiday on a Wednesday, a holiday on a Saturday, a range that is one holiday, and two
    holidays in one week.
  - A half day on a working day, on a Saturday and on a holiday.
  - Across a month end (4) and across a leap day (28 February 2028 is a Monday, so 3).
  - An end before the start, and the three `isWorkingDay` cases.
  - `yearOf('2027-01-04')`.
  - The holiday set left unchanged.

## 3. `leave-overlap.ts` (T009, T010)

Checked against §1, LV-4 and the spec's edge cases "Dates that touch" and "What counts for overlap".

- **Which rows block:** only `pending` and `approved` (`:10`).
- **When two ranges share a date:** `row.startDate <= end && start <= row.endDate`, comparing the
  dates as text and with both ends included (`:22`). So ranges that only touch (the 5th and the
  6th) do not overlap, and two half days on the same date do.
- **Which row is returned:** the one with the earliest `startDate`.
- **The tests:** all 13 required cases are present.

## 4. `leave-balance.ts` (T011, T012)

Checked against §1, FR-001 to FR-004, the Clarifications on allocations and negative balances, and
the edge cases "Pending days are held", "No limit" and "Which year a request uses".

- **`allocatedDays`:** the person's own allocation if it is not null (so 0 counts), else the type's
  days per year, else null (no limit).
- **`balance`:**
  - It counts only requests of this type whose start date is in this year.
  - `used` adds up the working days of approved requests; `pending` adds up the pending ones.
  - `available` is allocated − used − pending, or null when there is no limit.
  - It may go below zero, and nothing is rounded.
- **`buildCards`:**
  - One card per type, sorted by `sortOrder`, on a copy (the input is not reordered).
  - An own allocation counts only for the same year.
  - An inactive type gets a card only when its used or pending is above 0.
- **The types:** all five are exported with the contract's shapes.
- **The tests:** every required case is present, including (18, 3, 2, 13), the 2027 request, the
  −1 case, a holiday that lowers `used`, and an inactive type with pending days.

## 5. `leave-input.ts` (T013, T014)

Checked against §1 and `data-model.md` "Field rules for apply".

**`checkLeaveInput`:**
- It trims every value and ignores keys that are not form fields.
- For one field, "required" comes before "invalid", using 002's `isCalendarDate`.
- Cross-field rules run only when both dates are real dates:
  - `end_before_start`, and otherwise `crosses_year`, go on `endDate`.
  - `year_not_allowed` goes on `startDate`, and only this year or next year is allowed (past dates
    this year are fine, as the Clarifications say).
  - `half_day_two_dates` goes on `halfDay`.
- `halfDay` is true only for exactly `on`.
- The reason can be up to 500 characters, counted as `char_length` counts them. Empty becomes null.
- It returns every error at once. It does not check whether the type is active; `decideApply`
  does that.

**`checkRejectInput`:** it trims; empty gives `comment_required`, and over 500 gives
`comment_too_long`.

**`parseYear`:** it takes the first item of an array. It gives next year only when the text equals
next year's number, and this year otherwise.

**`yearOf`:** it is now imported from `leave-days.ts`, so there is no second copy. This is the
builder's follow-up fix.

**Tests:** every required case is present. I searched for each date and value the contract names.

### Finding n1 (T013, minor)

`lib/domain/leave-input.test.ts`, the `parseYear` cases.
- **Problem:** the contract says next year is chosen "only when the value is exactly next year's
  number". No test pins down "exactly". A version using `Number(text) === nextYear` passes all 43
  tests, yet it takes `' 2027'` or `'2027.0'` as next year.
- **Fix:** add `parseYear(' 2027', today)` → 2026, and perhaps `'2027.0'` → 2026. This also
  answers builder question Q5.
- **Why it is only minor:** today's code is right. Only the test is loose.

## 6. The builder's questions: my views

These are for the planner. I decide none of them.

| # | My view |
|---|---|
| Q1 | A half day whose end is before its start gives 0. `checkLeaveInput` refuses that input first (`end_before_start`), and a half day with two dates also gets `half_day_two_dates`. So no saved request can reach this case, and either answer is safe. The form's live count (FR-009) would show 0 for it, which is harmless. |
| Q2 | The contract does not say what order two types with the same `sortOrder` take. Keeping the order they are passed in (a stable sort) is a reasonable default, and the read function's `order by` can settle it. |
| Q3 | §1 says "earliest `startDate`" and does not say what happens on a tie. Taking the first in the list is fine. Only the dates in the `overlap` message depend on it. |
| Q4 | Both errors at once fits "returns every field error at once". Each error is on its own field, and each message is true. |
| Q5 | It should not trim. This is n1. |

## 7. Deviations the builder reported

- **The failing runs used `npx vitest run <file>` instead of `npm test`,** because three subagents
  worked side by side in one tree. That is a sound reason. The full `npm test` ran at the end, and
  I ran it again.
- **Extra test cases,** such as an inactive type with approved days, and edge cases of the input.
  They are all in the batch's own new test files, and each follows from the contract's text. I do
  not count them as scope creep. They are not "tests outside the batch".
- **The T002b file is on disk but not applied.** `db:seed` will stop on this branch until it is
  applied, and `npm run db:migrate` would apply it. The coordinator should keep that in mind
  before any database command.
