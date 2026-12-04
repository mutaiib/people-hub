# Batch 09: builder report (003-leave)

**Who**: builder (Sonnet 5.5) | **When**: 2026-12-04 | **Not committed.**

## Summary

- Catch-up 1, T059, T060 and T061 are done. T059 to T061 are ticked in `tasks.md`.
- The only behaviour change is catch-up 1. Two small cleanups came out of simplify.
- No review found a Principle IV or V violation. The permission review passed every clause.
- Four questions are parked (section 4). None blocks. **Q1 is worth a ruling before the release**:
  `spec.md` and `contracts/permissions.md` disagree on it.
- T061's log check wrote to the shared database, which also serves the live site, then reloaded
  the sample data.

## 1. Tasks done

Each ran on its own fresh Opus subagent, one after the other.

| Step | What | Result |
|---|---|---|
| Catch-up 1 (first step of T060, `[Rule]`) | A missing requester gives `not_found` with no `details`; an Exited one keeps `requester_exited` with the first name | Done, test-first |
| T059 | Permission review with `security-review` | Every clause passes. Nothing changed |
| T060 | `code-review` (high), then `simplify` | Two cleanups, 11 parking-lot lines, three questions |
| T061 | Principles IV and V | Every clause passes. Nothing changed |

Sub-agents started by the skills all ran on Opus.

## 2. Files changed (`git status --short`)

```
 M components/leave/text.ts                 (simplify S1)
 M lib/data/leave.ts                        (simplify S2)
 M lib/domain/leave-decisions.test.ts       (catch-up 1)
 M lib/domain/leave-decisions.ts            (catch-up 1)
 M specs/003-leave/delivery/log.md          (the coordinator's line, not mine)
 M specs/003-leave/delivery/parking-lot.md  (11 lines)
 M specs/003-leave/tasks.md                 (ticks T059, T060, T061)
?? specs/003-leave/delivery/batch-09-builder.md  (this report)
```

## 3. Findings and what changed

### Catch-up 1: failing output before the code change

`npx vitest run lib/domain/leave-decisions.test.ts`: 2 failed, 97 passed (99).

```
FAIL  decideApprove: steps 1 to 4, before the balance > refuses when the requester is not there, with not_found and no details
-   "formError": "not_found",
+   "formError": "requester_exited",
 ❯ lib/domain/leave-decisions.test.ts:740:80

FAIL  decideReject: steps 1 to 4, as for approve > refuses when the requester is not there, with not_found and no details
-   "formError": "not_found",
+   "formError": "requester_exited",
 ❯ lib/domain/leave-decisions.test.ts:945:69
```

Both failed for the right reason: the code still gave `requester_exited`. After the change in
`checkDecidable` they pass. Both tests now compare the whole refusal, and their names were changed
to match. Two comments in `leave-decisions.ts` were updated because they had become untrue.

### T059: permission review

Clauses, all PASS:

| Clause | Evidence |
|---|---|
| Every new page calls the guard before any data function | My leave, apply, cancel, Approvals, reject, a person's leave, the profile link and all seven settings pages |
| Each action checks again | `my-leave/actions.ts`, `approvals/actions.ts`, all six in `leave-settings/actions.ts` |
| `user.id` for My leave and apply comes from `requireUser()` | Directly, or as `gate.user.id` from `authorize()` |
| No page or action passes an employee or request id to a data function | Leave data calls take a grant; settings calls take leave type or holiday ids. `target-source` test green |
| Only `lib/auth/guard.ts` imports `lib/data/leave-facts.ts` | `guard.ts:6`; two tests only mock it |
| Every `generateMetadata` guards before reading a name | Checked page by page |
| A Manager is refused an Exited former report's leave | Passes for leave view and the profile link (`guard.test.ts:737`, `:755`). Gap on the reject page: F1 |
| `listPendingForApprover` filters with `filterDecidable` | `lib/data/leave.ts:229` |
| No read returns phone, emergency contact or email | True for the new leave reads. See F2 |
| No client component imports `lib/data/` or `lib/auth/` | Searched every `"use client"` file and `components/leave/*` |
| Nothing stores a balance or a day count | Inserts, updates, log rows and the one migration checked; no cache |

| # | Severity | Finding | What changed |
|---|---|---|---|
| F1 | Low | An Exited person's former Manager can open `/approvals/<id>/reject` for that person's pending request, if they know its id, and see first name, type, dates and reason. Approve and reject are refused | Nothing. The contract chose this. Question Q1 |
| F2 | Low / false positive | `getProfile` returns the work email to the person's leave page | Nothing. T039 names this read; it stays on the server and only the name is used |
| F3 | False positive | Other people's records through the bound `requestId` or `holidayId` | Nothing. The id goes through the guard, or an HR-only check |
| F4 | False positive | Approving your own request | Nothing. Refused by `can()` and again inside the transaction |
| F5 | False positive | Extra posted fields reaching the database | Nothing. Fixed column lists; the person comes from the grant |
| F6 | False positive | SQL injection | Nothing. Every query is a tagged template |
| F7 | False positive | Open redirect | Nothing. Fixed paths and notices |
| F8 | False positive | The `year` value in the address | Nothing. `parseYear` allows only this year or next |
| F9 | Excluded by the skill (theoretical race) | The manager could change between the guard and the transaction | Nothing. Same point as CR2, question Q2 |
| F10 | False positive | The lockdown migration | Nothing. It only removes rights |
| F11 | False positive | `scripts/measure.ts`, `scripts/db-check.ts` | Nothing. Local input only; `db-check` rolls back |
| F12 | False positive | Catch-up 1 | Nothing. It shows less, not more |

### T060: code-review

| # | Severity | Finding | What changed |
|---|---|---|---|
| CR1 | Important | Same as F1 (`lib/auth/guard.ts:94` keeps `managerId` for an Exited requester) | Nothing. Q1 |
| CR2 | Nit | Approve and reject do not re-check, under lock 7003, that the decider is still the manager | Nothing. No doc covers it. Q2 |
| CR3 | Nit | End date before start date: the live count says "These dates have no working days" (also batch 07 reviewer R1) | Nothing. The contract asks for the count once both dates are real. Q3 |
| CR4 | Nit | The reject page shows the form for an Exited requester's request; the refusal comes only on submit and the comment is lost. Reachable only by typing the address | Nothing. The contract has no up-front state. Q4 |

### T060: simplify

| # | Finding | What changed |
|---|---|---|
| S1 | `MessageDetails` copied the `LeaveRefusal["details"]` type | **Fixed** in `components/leave/text.ts` (type only) |
| S2 | `getApplyChoices` rewrote the holiday query | **Fixed** in `lib/data/leave.ts`: it calls `loadHolidayDates` |
| S3 | `lockLeave` defined twice | Parked |
| S4 | `numeric` columns turned into numbers at about nine places | Parked |
| S5 | The cancel rule is copied in two screens | Parked (needs a new `[Rule]` export) |
| S6 | "Own allocation, else the type's days" written four times | Parked (needs a new `[Rule]` export) |
| S7 | `set` typed as `Partial<RequestRow>` forces extra checks | Parked (contract signature) |
| S8 | Settings map column names to field names and back | Parked (contract type) |
| S9 | Two reads in `lib/data/leave.ts` repeat queries | Parked |
| S10 | `listPendingForApprover` reads every year's history | Parked |
| S11 | Some reads wait in turn | Parked |
| S12 | Unused or repeated entries in `text.ts` | Parked |
| S13 | `isUniqueViolationOn` repeats 002's `isEmailTaken` | Parked |
| S14 | `applyLeaveAction` merges `thisYear` and `nextYear` | Nothing. C1 already ruled "leave it" |
| S15 | `Requester` declared twice and other matters of taste | Nothing |
| S16 | Approve and reject use two queries where one join would do | Nothing. `[Rule]` code, tiny saving |
| S17 | The reject page's `generateMetadata` repeats the guard and read | Nothing. The contract asks for it |

S1 and S2 change no behaviour and are not `[Rule]` code. Tests were 1551 passed before and after.
No review fix needed a new failing test.

### T061: Principles IV and V

| Clause | Result |
|---|---|
| `write-coverage` and `target-source` tests | PASS (39 tests) |
| Search for `.begin(`, `insert into`, `update `, `delete from` | PASS. The only `.begin(` is in `write.ts`. Every write is `await tx` inside `saveChange` in `leave-changes.ts`, `leave-settings-changes.ts` or `people-changes.ts`; other matches are comments |
| Lock 7003 is the first query | PASS (3 functions in `leave-changes.ts`, 6 in `leave-settings-changes.ts`) |
| (sync) Every `tx` query awaited before the next | PASS. No `Promise.all`, `allSettled`, `.map(` over queries or un-awaited query |
| `npm run db:check` | PASS, all 17 lines: nine tables, no balance column, the three "made later" lines |
| Quickstart section 4, "The log" | PASS, all three boxes (not ticked in `quickstart.md`) |

**Counts (SC-008)**: `activity_log` went from 0 to 10 after the 12 actions: exactly +10. The
refused apply and the unchanged edit wrote nothing, as did one extra refused submit (a missed
"Paid" choice, then retried).

| Row (newest first) | before | after | Actor |
|---|---|---|---|
| `holiday.delete` | name, holiday_date | null | Priya |
| `holiday.edit` | name | name | Priya |
| `holiday.create` | null | name, holiday_date | Priya |
| `leave_allocation.set` (one row, 147 people) | year, previous, leave_type_id | days, year, leave_type_id, people_changed | Priya |
| `leave_type.edit` | is_active | is_active | Priya |
| `leave_type.create` | null | code, name, is_paid, is_active, sort_order, days_per_year | Priya |
| `leave.cancel` | status | status | Sara |
| `leave.reject` | status, decided_at, decided_by, decision_comment | the same four | Arjun |
| `leave.approve` | status, decided_at, decided_by | the same three | Arjun |
| `leave.apply` | null | reason, status, end_date, half_day, start_date, employee_id, leave_type_id | Sara |

Every `actor_id` is the person who was signed in. No row holds a day count or a balance.

- **Sample data**: `npm run db:seed` exit 0 in 8 s; `activity_log` back to 0, 150 employees.
- **The batch plan** lists only batches 01, 05 and 10 as changing the database. T061's own text
  asks for the log check, so batch 09 changed it too.
- The app ran on the dev server already on port 3000 (this repo's). It was left running.
- Not a code finding: this laptop's clock is not synced, so `decided_at` was about 58 s later than
  the row's `created_at`.

## 4. Questions (parked, none blocks)

| # | Question | If yes |
|---|---|---|
| Q1 (F1, CR1) | Should an Exited requester's `managerId` be cleared for request pages and actions, as it is for the person's pages? `spec.md:335` says a Manager no longer sees an Exited former report's leave. `contracts/permissions.md` ("Exited people") says `leaveRequestTarget()` does not clear it. HR Admins are not affected | Contract change, then `[Rule]` guard code and tests |
| Q2 (CR2) | Should approve and reject re-check, under lock 7003, that the decider is still HR or the requester's manager? | Contract change to the decide functions, `[Rule]` |
| Q3 (CR3) | With the end date before the start date, should the live count hide or show the `end_before_start` text? | `contracts/routes.md`, "Apply for leave" |
| Q4 (CR4) | Should the reject page show the "has exited" message instead of the form? | Routes contract, and `getRequestSummary` returns the status |

## 5. Final checks

`npm test`:

```
 Test Files  37 passed | 1 skipped (38)
      Tests  1551 passed | 1 skipped (1552)
```

`npm run lint`: clean. `npm run build`: exit 0. The skipped test is the race test; `test:race`
was not run (it is in T062).

## 6. Deviations from the task text

None.

## 7. Parking-lot ideas added

11 lines in `delivery/parking-lot.md`, all from simplify (S3 to S13).
