# Planning report: Leave (Phase 3)

**From**: planner3 | **Date**: 2026-12-04 | **Branch**: `feature/003-leave`
**Ran**: clarify answers into the spec, `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze`.
All on Claude Fable 5.2. Nothing is committed. No app code, test or config was written.

## 1. What I produced

All under `specs/003-leave/`.

| File | What it holds |
|---|---|
| `spec.md` | Now has a Clarifications section with the five answers (Q1 A, Q2 A, Q3 A, Q4 A, Q5 A). Every "(working assumption, Qn)" now says "(Clarifications)". No requirement changed |
| `checklists/requirements.md` | All items ticked |
| `plan.md` | Summary, constitution check (all nine pass), requirement map for FR-001 to FR-058 and SC-001 to SC-012, file list, four tracked points, eight open points |
| `research.md` | Twelve decisions, each with its reason and what was turned down |
| `data-model.md` | How phase 3 reads and writes six of the nine tables; field rules; the ten kinds of log row |
| `contracts/permissions.md` | The one new `can()` action, the change to the request target, three guard functions, their tests |
| `contracts/changes.md` | The six pure rule files, the ten change functions, the read functions, and every required test |
| `contracts/routes.md` | 10 new addresses and 4 changed, their guard calls, and every word on screen, including 40 messages |
| `quickstart.md` | Checks by command, the two-approvals test, a walkthrough per role, speed, live checks |
| `tasks.md` | 64 tasks in 10 phases |

The main choices:

- **No migration.** No table, column or index changes. So the code already live keeps working on
  the shared database (001 log, A5 and Y1).
- **Reuse.** The six leave actions from 001 are used as they are. 002's `saveChange`, grants that
  carry their target, `employeeTarget`, the form pattern and the two coverage tests are reused.
- **One new permission action**, `leave.list_pending`, for the Approvals list. The rows in the
  list are chosen by the same `can()` rule that guards the Approve button.
- **A grant for one request.** `leaveRequestTarget(id)` in the guard. Approve, reject and cancel
  take no id, so a grant for one request can't touch another.
- **Balances are never stored.** Every number is worked out from allocations, requests and
  holidays when it is shown or checked. Log rows hold no day count.
- **Approval and its balance check are one step.** Every leave change runs in `saveChange` under
  one lock. A real-database test sends two approvals at once, 100 times.
- **Minimum.** Nothing from phases 4 or 5. No home page content, no log screen, no assistant.

## 2. Tasks at a glance

| Phase | Tasks | Count | `[Rule]` |
|---|---|---|---|
| 1 Setup | T001, T002 | 2 | 0 |
| 2 Foundational: permissions, guard, days, overlap, balance, input | T003 to T014 | 12 | 12 |
| 3 US1 See my balances (P1) | T015 to T018 | 4 | 0 |
| 4 US2 Apply (P1) | T019 to T025 | 7 | 4 |
| 5 US3 Approve or reject (P1) | T026 to T034 | 9 | 5 |
| 6 US4 Cancel (P2) | T035 to T038 | 4 | 2 |
| 7 US5 A person's leave (P2) | T039 to T041 | 3 | 0 |
| 8 US6 Leave types and yearly days (P2) | T042 to T049 | 8 | 4 |
| 9 US7 Holidays (P2) | T050 to T055 | 6 | 2 |
| 10 Polish, reviews, release | T056 to T064 | 9 | 3 |
| **Total** | | **64** | **32** |

- **Test-first pairs**: 14. Every `[Rule]` code task has its own failing-test task just before it
  (listed in `tasks.md`, "Test-first pairs"). T030 is itself a test. T059 to T061 are reviews.
- **Owner step**: T063 (merge, `release/0.3.0`, deploy, tag `v0.3.0`).
- **Suggested first stop**: after T034. Apply, approve and reject then work end to end, which is
  the "full flow" in PRD §7.

## 3. Analyze findings

I checked spec, plan, research, data model, contracts, quickstart and tasks against each other,
against the constitution, and against the PRD.

**Numbers**: 58 of 58 functional requirements have at least one task. 12 of 12 success criteria
have a task. 0 tasks have no requirement. 40 of 40 message keys agree between `routes.md`,
`data-model.md` and `changes.md`. Every quickstart line a task names exists.

### Critical

None.

### High

None open. One was found and fixed before this report:

| ID | Where | Finding | What I did |
|---|---|---|---|
| H1 | `tasks.md` T034, quickstart "A decision that comes too late" line 2 | The US3 browser check used "Set days for everyone", which is not built until US6. The task could not have been finished in order | Moved that one line (US3-10) to T049 in US6. T034 keeps the rest. The rule itself is still tested in T026 and T028 |

### Medium

| ID | Where | Finding | Suggested action |
|---|---|---|---|
| M1 | `tasks.md` T030; `plan.md` Complexity Tracking; constitution "activity log rows are never edited or deleted by the app" | The race test writes to the one shared database and deletes the log rows it made. It is a test, not the app, and it runs only on request. But it is the first thing that deletes log rows | Owner to accept, or choose: (a) leave the rows and reload the sample data after, or (b) drop T030 and let SC-007 rest on unit tests and the lock's design |
| M2 | `plan.md` "Depends on"; this worktree | 002's code is not on this branch yet; only its documents are. Function names such as `saveChange`, `employeeTarget` and `getProfile` come from 002's contracts, not from code I could read | T001 checks 002 is built before anything starts. If 002's build renames anything, tell me and I will update the contracts |
| M3 | `contracts/permissions.md`; `lib/types.ts`, `lib/auth/guard.ts` | Phase 3 changes phase 1 and 2 rule code: one field on the request target, one action, three guard functions, and the fifth grant-free read. All are `[Rule]` and test-first | Owner to know. The same kind of change 002 made, recorded in Complexity Tracking |
| M4 | fixed | `year_not_allowed` and `holiday_year_not_allowed` show two years, but the refusal carried no years | Fixed: `details.thisYear` and `details.nextYear` added in `changes.md`, `routes.md` and T022 |

### Low

| ID | Where | Finding | Suggested action |
|---|---|---|---|
| L1 | `contracts/changes.md` §3 | The read functions in `lib/data/leave.ts` have no unit tests of their own. Their maths is in tested pure functions, and browser tasks check them. 002 did the same | None, unless the owner wants data-layer tests |
| L2 | `contracts/routes.md` (Apply) | The leave type list shows "available" for this year only. For a request in next year the number beside the type is this year's. The check on save uses the right year | Accept for the MVP, or drop the number from the list |
| L3 | spec FR-025 | "Exited requester" is checked by unit tests only. No browser line covers it, because exiting a sample user mid-walkthrough disturbs later steps | None |
| L4 | `tasks.md` | Pages and actions are not tagged `[Rule]`. They change no rule and no guard code. 002 tagged a few of its pages; I did not, because the instruction was that every `[Rule]` code task has its own test task, and pages have none | Say if you want them on Opus anyway |
| L5 | fixed | `research.md` 7 named `checkLeaveInput` as a client import; the task uses `isCalendarDate` | Fixed in `research.md` |
| L6 | `quickstart.md` section 4 | Self-approval by an HR Admin, and "another HR Admin can decide", can't be walked through: the second HR Admin is not on the sign-in list. Tests cover both | None |

**`[Rule]` check**: every task that writes `can()`, the guard, a leave rule or a one-transaction
write is tagged. No tagged code task lacks a test task before it.

**Constitution**: no breach. Principle IV (nothing stored; approval and check together) and
Principle V (one log row per change, same transaction) each have a rule test, a coverage test and
a review task.

**Scope**: every requirement traces to LV-1 to LV-7, PRD §5, §6 or the constitution. Nothing gives
the demo audience as its reason.

## 4. Open points

For the owner or the coordinator. The first three need an answer before the build starts.

1. **Race test on the shared database (M1).** Keep it as written, keep it but leave its log rows,
   or drop it?
2. **002 must be built on this branch first (M2).** Phase 3 can't start until then.
3. **`CLAUDE.md` still points at `specs/001-foundation/plan.md`.** I may write only under
   `specs/003-leave/`, so I did not run the agent-context update. The coordinator should point it
   at `specs/003-leave/plan.md` on this branch.
4. **"Set days for everyone" does not change the leave type's own days per year.** People added
   later get the type's number. The screen says so in one line. This follows Q1, answer A.
5. **A balance below zero has no fix-it screen.** HR uses "Set days for everyone", or the person
   cancels a request. This follows Q4, answer A.
6. **An HR Admin with no manager and no HR colleague** can't get their own leave decided. The
   sample company has two HR Admins.
7. **Notes for later phases**, nothing built now: phase 4's home page can reuse
   `listPendingForApprover` and the pure rules; phase 5's assistant should read balances through
   a `leave.view` grant for the asker. People added in phase 2 need no allocation rows.
8. **Hooks.** I skipped the `speckit-git-commit` prompts before plan and tasks, as told. I did
   not commit.

## 5. Next step

When the coordinator says the owner approves: `/speckit-implement`, starting at T001.

---

## Round 2 (2026-12-04): M1 decided

**Decision** (coordinator, `delivery/log.md`): keep the race test, but it never deletes
`activity_log` rows. It runs only on request, leaves its rows, and the run ends with
`npm run db:seed`.

**What I changed**, and nothing else:

| File | Change |
|---|---|
| `tasks.md` T030 | The test deletes nothing: no `delete` in the file, no clean-up step, and it never deletes or updates an `activity_log` row. The `test:race` script now runs the test, then always runs `npm run db:seed`, and still fails when the test fails. It runs only for T030 and T062, never inside `npm test` |
| `quickstart.md` section 3 | Rewritten to match. The old step 7 ("deletes its two requests, its allocation, its leave type and the activity log rows it made") is gone. A new first step stops the test with "Run npm run db:seed first" if its leave type is left over from an earlier run |
| `plan.md` Complexity Tracking, row 3 | "cleans up after itself" now says it deletes nothing and ends by reloading the sample data |
| `plan.md` Open Points, item 3 | Now records the decision instead of asking |

Not changed: `spec.md`, `research.md`, `data-model.md`, the three contracts, every other task,
the task count (64) and the `[Rule]` count (32). `research.md` 6 and `contracts/changes.md` §2
mention the race test but say nothing about clean-up, so they already agree.

**How it works now**: the 100 log rows that `approveLeave` writes, and the test's leave type,
allocation and two requests, stay until the reload. `npm run db:seed` empties and reloads all
nine tables, as it always has (`001-foundation/contracts/seed.md`). That is the owner's own reload
command, not the test or the app deleting log rows.

**Analyze after the change**: finding M1 is closed. No new finding. Section 3's other findings
stand as reported. In section 4, open point 1 is answered; points 2 and 3 stay as the log records
them (M2 accepted; `CLAUDE.md` repointed at build time).

**One thing to know**: between the test and the end of the reload, which is a few seconds, the
live site shows the test's rows, because there is one database. Nothing is committed.

---

## Round 3 (2026-12-04): function lockdown, routed from 001's code review

**Asked** (coordinator, `delivery/log.md`, 02:42): close 001 review findings CR9 and CR9b in 003
with the smallest change, test-first and `[Rule]`.

**First, one correction.** Phase 3 adds **no** database function. Its lock,
`pg_advisory_xact_lock`, is built into Postgres and is not in `public`. So nothing in 003 would
have been exposed. I added the lockdown anyway, as asked: it closes the gap before any later
phase adds a function, and it costs one small migration.

### What I changed

| File | Change |
|---|---|
| `contracts/database.md` (new) | The gap, five decisions, the migration's SQL word for word, why it is safe with the live code, the new `db:check` lines, and the test-first order |
| `tasks.md` | Two new tasks in Phase 1, both `[Rule]`: **T002a** widens `db:check` and must fail first; **T002b** adds the migration and applies it. No task was renumbered. T063 now says the migration is already applied at release. The "never add a migration" rule names T002b as the one exception |
| `plan.md` | Summary, Technical Context, Principle II row, constraints line, file lists, a fifth Complexity Tracking row, open points 9 and 10 |
| `research.md` 11 | Now "No table change; one migration that removes rights", with the reasons |
| `data-model.md`, `quickstart.md` | One line each |

Not changed: `spec.md`, the other three contracts, every other task. No requirement changed.

**Counts now**: 66 tasks (was 64), 34 `[Rule]` (was 32), 15 test-first pairs (was 14).

### What the migration does

It only removes rights. It creates and drops nothing.

1. PUBLIC, `anon`, `authenticated` and `service_role` can run no function in `public`.
2. Functions the migration role makes later start with no right for PUBLIC.
3. `service_role` gets no rights on tables, sequences or functions made later in `public`, and
   loses its rights on today's sequences.

No grant is added. The app connects as the role that owns everything, and an owner keeps its
rights.

### Three things I decided, for you to confirm

1. **The "later functions" line is global, not "in public schema" as the request said.** Postgres
   adds a schema-level default to the global one. A schema-level line can't take away the right
   PUBLIC gets globally: it runs without error and changes nothing. 001's builder said the same
   ("globally", batch 16, section 15). The global line covers functions this one role creates in
   any schema, which is what we want.
2. **`service_role` gets nothing in `public`** (CR9b). 001 research section 0 says the app never
   uses the Data API, so no key should open anything. Say if the owner wants it kept.
3. **`db:check` uses a probe.** Today `public` has no function, so the existing function line
   passes with nothing to look at. The script now creates one function and one table inside its
   rolled-back transaction and checks who can use them. Nothing is saved.

### Analyze after the change

No critical or high finding. 58 of 58 requirements and 12 of 12 success criteria still have
tasks. The two new tasks trace to Principle II and 001's review, not to an LV requirement; they
are listed under "Constitution checks with no FR of their own" in `tasks.md`.

| ID | Level | Finding | Suggested action |
|---|---|---|---|
| R3-1 | Medium | After T002b is applied, `npm run db:seed` and `npm run db:migrate` stop on every branch and worktree that lacks the new file (001's seed checks the newest migration). That includes 001's and 002's worktrees | Coordinator: get the migration file onto `develop` and the other worktrees soon after T002b, or time T002b for when nobody else needs to reload. T002b tells the builder to warn you first |
| R3-2 | Medium | T002b changes rights on the one shared database, which the live site uses. I judge it safe (contract section 3), but I could not test it: I may not touch the database | The red and green runs of `db:check` in T002a and T002b are the test. If the red run fails on other lines than the five listed, the builder stops |
| R3-3 | Low | `specs/001-foundation/contracts/seed.md` describes `db:check` without the new lines. I may write only under `specs/003-leave/` | Leave it, or the coordinator adds one line pointing to `003-leave/contracts/database.md` |
| R3-4 | Low | The lockdown covers objects made by the migration role only. Something made by hand in the Supabase dashboard is not covered | None. All schema changes go through migrations |

Earlier findings stand as reported. Nothing is committed.
