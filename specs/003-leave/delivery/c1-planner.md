# C1: planner answers to the parked builder questions (003-leave)

**Who**: planner (Fable 5.2) | **When**: 2026-12-04 | **Not committed.** Docs only; no app code touched.
Asked: `delivery/batch-04-builder.md` section 4 (Q1 to Q4) and `delivery/batch-06-builder.md`
section 4 (Q1 to Q10).
Files changed: `contracts/changes.md`, `contracts/routes.md`, `research.md`, `tasks.md`,
`delivery/parking-lot.md` (two lines). `spec.md`, `plan.md`, `data-model.md` and `quickstart.md`
are unchanged.

## Read first

- **T029 can start.** Approve takes the holiday years from the request, not from `now`
  (batch 04, Q1).
- **T047 and T053 can start.** The builder's field names are now the contract (batch 06, Q1).
- **T054 can start.** The remove action reads the holiday before it removes it, and takes the
  year from that (batch 06, Q8). `removeHoliday` does not change.
- **No built `[Rule]` code needs rework.** Every answer either confirms the code as built or
  changes a task that is not built yet.
- **Two gaps I found beside the questions**, fixed the same way: the cancel redirect also needs a
  year the change function does not return (T037), and the Approvals list did not say which
  holiday years it reads (T031).
- **These changes were applied without a separate owner approval step**, because the request said
  to write them. All are design details; none changes what a user sees. Section 4 lists them so
  the coordinator can strike any.

## 1. Answers: batch 04

| # | Answer | From | Docs changed |
|---|---|---|---|
| Q1 | **Approve loads the holidays of the request's own year** (and the year after, because the helper reads two). `approveLeave` calls `loadSnapshot(tx, <requester's id>, yearOf(request.startDate))`. It never takes a year from `now`. Apply keeps `yearOf(today)` | **NOT IN DOCS** (design gap). `contracts/changes.md` said only "holiday dates" for step 3 and "this year and next year" on the snapshot type. The decision follows from: the approval check counts only requests that start in the request's year (`contracts/changes.md` §1, `balance`); each request lies inside one year (`spec.md:403`, FR-014); a Pending request can outlive its dates (`spec.md:323`); counts use the current holidays (`spec.md:468`, FR-041) | `contracts/changes.md` §2, new "Which holiday years"; the snapshot type comment; one new required test for `approveLeave`. `research.md:144`. T022 (records the helper's third parameter, as built), T028, T029 |
| Q2 | **No change. One format is not needed in this phase.** A decision's log row never holds both formats: only a Pending request can be decided, so `decided_at` before is null, and after is `ctx.now` (ISO). Cancel logs `status` only. No screen in this phase shows `decided_at` | `data-model.md:141` and `:142`; `contracts/changes.md:230`; `contracts/routes.md` ("Decision" column shows the name only) | None. Phase 4's log screen formats what it reads |
| Q3 | **Yes, as built.** Every `decideApply` refusal carries `thisYear` and `nextYear` | `contracts/changes.md:185` ("A refusal from `decideApply` always carries…") | None |
| Q4 | **NOT IN DOCS, and not a doc matter.** It is a test name. Leave it | – | One line in `delivery/parking-lot.md` |

Also for T029, because Q1 leads straight to it: if no request row is found, read nothing more and
call the decide function with `null`, `null` and an empty snapshot. A request is never deleted,
so this is a guard, not a real path (`contracts/changes.md` §2, "A request that is not there").

## 2. Answers: batch 06

| # | Answer | From | Docs changed |
|---|---|---|---|
| Q1 | **The builder's names are right and are now written down**: `name`, `daysPerYear`, `isPaid` (`paid`, `unpaid`), `isActive` (`on`); `leaveTypeId`, `year`, `days`; `holidayDate`, `name`. Field errors use the same keys. Apply uses the `LeaveField` names; reject uses `comment` | Partly in docs: these are the keys of each check's `value`, with the raw values (`contracts/changes.md` §1, `leave-settings.ts`). No doc said the form fields carry those names (design gap) | `contracts/changes.md:290` ("Form field names"); `contracts/routes.md:86` (the same list beside the labels); T024, T032, T047, T048, T053 |
| Q2 | **As built.** `set` is keyed like `LeaveTypeRow` (`daysPerYear`); the log and the update use column names. The test line used the column name loosely | `contracts/changes.md:275` (`set: Partial<LeaveTypeRow>`); `data-model.md:151` ("Field names are the column names") | `contracts/changes.md:344` (the test line now names both) |
| Q3 | **The leave type's id, as built.** No caller reads it: the redirect is `?notice=days_set` | **NOT IN DOCS** (design gap) | `contracts/changes.md` §2, under `leave-settings-changes.ts` |
| Q4 | **As built**: lock first, then "not found", no further query | `contracts/changes.md` §2 required tests ("A non-UUID id → the 'not found' key and no query after the lock"). The sentence above it said "without a query", which read as stricter | `contracts/changes.md:485` (the sentence now matches the test line) |
| Q5 | **No, as built.** The input check runs first. A "taken" message shows only on a form with no other field error | **NOT IN DOCS** for settings (design gap). `decideApply` already works this way (steps 1 and 2) | `contracts/changes.md:302` ("Order") |
| Q6 | **As built.** A holiday's date must be in this year or next, on edit too. The list shows only those two years, so a last-year holiday is reached only by a typed address. Remove has no year check and still works | `spec.md:464` (FR-039); `data-model.md:131`; `contracts/changes.md:312` | None |
| Q7 | **The casts are fine.** They match the columns (`uuid`, `year smallint`, `days numeric(4,1)` in the 001 migration). The contract fixes the statement's shape, not its casts. The risk is real, though: it has not run. See section 5 | `contracts/changes.md` §2 (`setAllocationForEveryone`) | None |
| Q8 | **The action works the year out.** Add and edit: `yearOf` of the posted date. Remove: call `getHoliday(gate.grant, holidayId)` before `removeHoliday`; null → the `holiday_not_found` form error; otherwise `yearOf` of that holiday's date. `removeHoliday` and its result do not change | **NOT IN DOCS** (design gap). `contracts/routes.md:385` asks for the year; `SettingsChangeResult` has none | `contracts/routes.md:471` ("The year in a redirect"); T054 |
| Q9 | **As built.** Cancel writes `status` only. The `decided_by` clause is for approve and reject | `data-model.md:43`; `contracts/changes.md:230` and the `decideCancel` tests | `contracts/changes.md:454` (the bullet now says so); T028 |
| Q10 | **As built. No row-count check.** Every leave change holds lock 7003 from before its read to its commit, so the status can't change in between. The condition is a backstop | `research.md` 6 (one lock for every leave change) | `contracts/changes.md:437`; T029; one line in `delivery/parking-lot.md` |

**Turned down for Q8**: adding the date to `SettingsChangeResult` (changes built and reviewed
`[Rule]` code and its tests); a hidden year field in the confirm form (a value from the browser).
The cost of the chosen way: if the date is edited between the read and the removal, the redirect
shows the old year's list. Nothing wrong is saved.

## 3. Two gaps beside the questions

| Gap | Decision | Docs changed |
|---|---|---|
| `cancelLeaveAction` must add `year=` for a next-year request (`contracts/routes.md:193`), but `cancelLeave` returns only the request id. Same shape as Q8 | Call `getRequestSummary(gate.grant)` before `cancelLeave` and take `yearOf` of its start date. The grant is the action's own `leave.cancel` grant, which that read already accepts | `contracts/routes.md:471`; T037 |
| `listPendingForApprover` reads "the holidays" with no years. With the wrong years, "Available" in a row could differ from what the approval checks | The holidays of every year in which a listed request starts, as `getLeaveOverview` does (T015) | `contracts/changes.md:533`; T031 |

## 4. Every doc change, in one list

| Document | Change |
|---|---|
| `contracts/changes.md` §1 | Snapshot comment points to "Which holiday years". New "Form field names" and "Order" under `leave-settings.ts`. The `decideEditLeaveType` test line names `daysPerYear` / `isActive` for `set` |
| `contracts/changes.md` §2 | New "Which holiday years", "A request that is not there", "An update that changes no row". `decided_by` bullet split. One new `approveLeave` test (a 2025 request decided in 2026 reads 2025 and 2026). Non-UUID sentence. Which id "set days" returns |
| `contracts/changes.md` §3 | Holiday years of `listPendingForApprover` |
| `contracts/routes.md` | New section "Form field names". New bullet "The year in a redirect" under Actions |
| `research.md` 6 | "the holidays of the request's own year" |
| `tasks.md` | New "(C1)" marker in the format list. C1 text in T022 (ticked; records the code as built, no rework), T024, T028, T029, T031, T032, T037, T047, T048, T053, T054. No task added, removed, re-tagged or re-ticked |
| `delivery/parking-lot.md` | Two lines (Q4 of batch 04; Q10 of batch 06) |

## 5. What I could not check

- **None of this has run.** I read the code; I ran no test and no query.
- **"Set days for everyone" (Q7)** still has its first real run ahead of it. I suggest the
  coordinator's screen check after batch 07 includes one "Set days for everyone" save, instead of
  waiting for T049 in batch 10.
- **The holiday read in `loadSnapshot`** has the same status (batch 04 reviewer, N1 and N2). C1
  does not ask for it to be rewritten; that stays the reviewer's note for T029.

## 6. `/speckit-analyze` after C1

71 requirements (59 FR, 12 SC), 66 tasks, 34 `[Rule]`, 31 ticked. Coverage 100%: no requirement
or task was added or removed. Constitution: no conflict. `[Rule]` check: T028 and T029 keep their
tags; T024, T031, T037, T048 and T054 gain one read or one `yearOf` call and still change no rule,
guard or write, so they stay untagged, as the tasks file already rules for pages and actions.
0 critical, 0 high, 0 medium, 6 low. 0 ambiguities, 0 duplications, no placeholder left.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | `contracts/changes.md:185`; `contracts/routes.md:468` | For apply, both the rule and the action supply this year and next year for `year_not_allowed`. Both give the same numbers | Leave it. T024 may use either |
| I2 | Inconsistency | LOW | `data-model.md:141`; `lib` read of `decided_at` | A request row read back holds `decided_at` in the database's text form; a log row holds ISO. Never both in one row in this phase (Q2) | Note for phase 4's log screen |
| U1 | Underspecification | LOW | T031; `contracts/changes.md` §3 | The Approvals list's holiday years have no automated test (reads have none by contract), and no walkthrough line uses a request from an earlier year | Accept. The approval itself is tested for this case in T028 |
| U2 | Underspecification | LOW | `quickstart.md` section 4 | No walkthrough line approves a request from an earlier year | Accept. The sample data has none; T028 covers it |
| I3 | Inconsistency | LOW | `delivery/batch-plan.md` ("Questions") | It says the planner answers parked questions once, after batch 07. C1 came earlier, by the coordinator's routing | Nothing to do. Questions parked in batches 05 and 07 still get their round |
| I4 | Inconsistency | LOW | T001, T002b | Still unticked (seed and migration held back by the coordinator's decision, log 12:4x) | Known. Tick when T002b is applied |

**Next actions**: none blocks. Batch 05 (T026 to T030) and batch 07 can go ahead on the amended
tasks. The optional commit hooks before and after analyze were not run; only the coordinator
commits.
