# Planning report: People (Phase 2)

**From**: planner2 | **Date**: 2026-12-03 | **Model**: Claude Fable 5.2
**Branch**: `feature/002-people` | **Folder**: `specs/002-people/`

## What I produced

| File | What it holds |
|---|---|
| `spec.md` | Clarifications section added (Q1 A, Q2 A, Q3 A, Q4 B, Q5 A; smaller points accepted). Every "(assumed, Qn)" and [NEEDS CLARIFICATION] marker is gone. Q4 B added FR-014 (checklist copy in the same save), FR-014a, two scenarios (US3-7, US3-8) and two edge cases |
| `checklists/requirements.md` | All items ticked |
| `plan.md` | Summary, constitution check (all nine pass), requirement map, file list, complexity notes, open points |
| `research.md` | 11 decisions with reasons and what was turned down |
| `data-model.md` | No schema change. What each change sets, field rules, the checklist copy, the log rows |
| `contracts/permissions.md` | Five new `can()` actions (17 in all) and their required tests |
| `contracts/changes.md` | `saveChange()` (the change and its log row together), the four change functions, the pure rules, the read functions, the guard addition |
| `contracts/routes.md` | Six addresses, guard calls, and every word on screen, including all messages |
| `quickstart.md` | Checks and a walkthrough per role, the log count check, speed, live checks |
| `tasks.md` | 65 tasks in 9 phases. 39 are `[Rule]`. 16 test-first pairs. One owner step (T064) |

Outside the folder I changed one thing, as allowed: `.specify/feature.json` now says
`specs/002-people`.

I did not commit, and I ignored the commit hook prompts.

## The design in six lines

- Five new permission actions; the three HR actions from phase 1 are reused as they are.
- The guard gains `employeeTarget(id)`. `authorize()` does not change, so 001's guard-coverage
  test still covers every new page and action.
- `saveChange()` is the only code that opens a transaction. Writes need a handle only it can make.
  A coverage test fails if any other file writes.
- Reporting loops, exit rules, role change, the checklist copy and the log diff are pure rules,
  tested first. One pure "decide" function per change puts them together.
- People changes take one lock, so rules are checked against the data at the moment of saving.
- No table, column, migration, package or variable is added.

## Analyze findings

I ran the `/speckit-analyze` checks over spec, plan, tasks, the contracts and the constitution:
coverage of every FR and SC, constitution principles I to IX, the `[Rule]` tags against
`AGENTS.md`, wording that differs between files, and scope. It writes no files; the findings are
here.

**Counts**: 41 functional requirements (FR-001 to FR-040, plus FR-014a), 9 success criteria, 65 tasks. Every FR and SC maps to at
least one task, except two "must not build" requirements (finding L1). Critical: 0. High: 1.
Medium: 5. Low: 6.

### Fixed during the run (no action needed)

| What I found | What I changed |
|---|---|
| Two tasks mixed rule tests and rule code in one task | Split them, so every `[Rule]` test task has its own code task (T020/T021, T048/T049) |
| `employee-input`, `directory-query` and the edit action were not tagged `[Rule]` | Tagged them. In 001, everything in `lib/domain/` and every action that changes state is `[Rule]` |
| `exitEmployee` had two different signatures in the contract and the tasks | Contract now says `exitEmployee(grant, employeeId, today)` |
| The change result had nowhere to carry the names and counts the messages need | Added `names` to the result type |
| Wrong task numbers in four cross-references | Corrected |

### Critical

None.

### High

| ID | Where | Finding | What to do |
|---|---|---|---|
| H1 | `tasks.md` T001; this worktree | Phase 2 needs all of 001 built. This worktree has 9 of 001's 55 tasks ticked and no guard, `can()`, seed or pages yet. Every phase 2 file name and function name comes from 001's plan and tasks, not from code I could read | Start phase 2 building only after 001 is finished and merged into this branch. T001 checks this and stops if not. If 001's code ends up with different names than its tasks say, tell me and I will amend the contracts |

### Medium

| ID | Where | Finding | What to do |
|---|---|---|---|
| M1 | `research.md` 2; 001 `research.md` 3 | 001 says three functions take no grant and calls the list fixed. Phase 2 adds a fourth, `getEmployeeFacts()`, for the guard only | Owner approves; planner1 adds one line to 001's research. I may not edit 001 |
| M2 | `CLAUDE.md` | It still points at `specs/001-foundation/plan.md`. `/speckit-plan` normally updates it; I may write only under `specs/002-people/` | Coordinator changes the line on this branch before building starts |
| M3 | spec US3-8, FR-034; `contracts/changes.md` §1 | "Saved together or not at all" is proved by unit tests with a fake transaction, plus Postgres's own guarantee. No automated test runs a half-failed save against a real database | Owner decides whether that is enough. A real-database test would need a new script that writes to the dev database |
| M4 | spec US1; `research.md` 6 | The spec says "they type … and the list narrows". The plan narrows the list when the person presses Search or Enter, not on each keystroke | Owner confirms. Search as you type would add browser code and no requirement asks for it |
| M5 | `tasks.md` T023, T027, T035 and others | I could not check Astryx component names: `node_modules` is not installed in this worktree. The tasks say "look it up with `npx astryx component <Name>`" and name no component | If Astryx has no table, select or date field, the builder must stop and report, not write custom ones |

### Low

| ID | Where | Finding | What to do |
|---|---|---|---|
| L1 | FR-014a, FR-037 | "Must not build" requirements have no build task. The final walkthrough (T063) checks that `/onboarding` and `/activity-log` are still placeholders | None |
| L2 | `contracts/routes.md` (notices) | Four short notices ("Employee added." and so on) are not named in the spec. They are feedback after a save (Principle VIII) | Owner may strike them; the contract and T002 would lose four lines |
| L3 | T036, T043, T050 | Three `[Rule]` tasks write server actions and have no unit test of their own. An action only calls the guard and a tested function. They are checked by 001's guard-coverage test, the typed-address checks and the permission review (T060) | None, unless the owner wants action tests |
| L4 | T028 | The profile page decides which personal fields to load. It is not `[Rule]` under the `AGENTS.md` list, because it only calls the guard. The steps are spelled out one by one, and T060 reviews it | Owner may ask for it to run on Opus |
| L5 | 001 guard design | A grant names a person and an action, not a target. So a page could, by mistake, use a grant it got for one person to read another. Phase 2 does not change this 001 design; T060 checks every call | Consider for a later phase |
| L6 | `/people/new` | It has no loading screen of its own and shows the directory skeleton for a moment | None; T059 may add one if the UI review asks |

## Open points for the owner

1. **H1**: confirm phase 2 building waits for 001 to finish on this branch.
2. **M1**: approve the fourth grant-free read and have 001's research updated.
3. **M3**: is the fake-transaction test enough proof of "saved together or not at all"?
4. **M4**: confirm search runs on Search or Enter, not on each keystroke.
5. **Exit and the sign-in list**: exiting a sign-in user (for example Sara) removes them from the
   sign-in list until the sample data is reloaded. The database requires it. If both HR admins are
   exited, only `npm run db:seed` undoes it.
6. **Phase 4 note**: people added from phase 2 on already have their checklist. Phase 4 must not
   copy it again.

## Next step

After the owner clears H1 and the Medium points, the feature is ready for `/speckit-implement`,
starting at T001.

---

## Round 2 (after the coordinator's decisions)

**Date**: 2026-12-03 | Decisions are in `delivery/log.md`, last line. Nothing was committed.

### What I changed

| Decision | File | Change |
|---|---|---|
| M1 | `research.md` section 2 | It now says plainly that `getEmployeeFacts()` extends 001's fixed list of grant-free reads from three to four, that the list stops there, why the fourth is needed and why it is safe. 001's documents are not edited |
| L4 | `tasks.md` T028 | Tagged `[Rule]` and added to the `[Rule]` list. I also added three lines under "Test-first pairs" saying T028 has no unit test of its own and what checks it instead, so the file agrees with itself |
| L5 | `tasks.md` T060 | The permission review now has an explicit check, call by call, that no page or action uses a grant it got for one person to read or change another. It names the six data functions to check |

No other file changed.

### Analyze, second run

Same checks as before: coverage, constitution I to IX, `[Rule]` tags, wording between files, scope.

**Counts**: 41 functional requirements, 9 success criteria, 65 tasks, 40 `[Rule]` (was 39), 16
test-first pairs. Coverage is unchanged: every FR and SC has a task, except the two "must not
build" requirements (L1). Critical: 0. High: 1. Medium: 1. Low: 5.

**Status of the round 1 findings**

| ID | Status | Note |
|---|---|---|
| H1 | Open, accepted | Building waits until 001 is merged into this branch. T001 enforces it. It stays High because phase 2's names come from 001's documents, not from code |
| M1 | Closed | Recorded in `research.md` 2 |
| M2 | Accepted | The coordinator repoints `CLAUDE.md` when building starts. Not done yet |
| M3 | Closed | Unit tests plus the quickstart log-count check are enough |
| M4 | Closed, with a leftover | See N2 below |
| M5 | Accepted | The builder stops if Astryx lacks a component. `tasks.md` already says "Astryx components only" |
| L1 | Open, no action | "Must not build" requirements are checked by the walkthrough |
| L2 | Closed | Notices stay |
| L3 | Open, no action | Server action tasks have no unit test of their own |
| L4 | Closed | T028 is `[Rule]` |
| L5 | Closed for this phase | T060 checks it. The 001 grant design itself is unchanged |
| L6 | Open, no action | `/people/new` shows the directory skeleton while loading |

**New findings from this run**

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| N1 | Low | `plan.md`, Open Points 1 and 3; Complexity Tracking row 1 | These still read as questions ("please ask planner1 to add one line", "the coordinator should change it"). Both are now decided. I was told to change only three things, so I left them | Say the word and I will reword the two points as decisions. No behaviour depends on them |
| N2 | Medium | `spec.md` User Story 1 and scenario US1-2 | The spec still says "They type part of a name … and the list narrows" and "When I type 'arj'". The decision (M4) is that the list narrows on Search or Enter. The plan, contract and quickstart all say "search", so the build is not in doubt, but a reviewer could read the spec as "search as you type" | One clause in the spec: "They type … and choose Search". It is a wording change, not a behaviour change, but it is a spec edit, so the owner or coordinator must approve it first |
| N3 | Low | `tasks.md` T028 | T028 is now a `[Rule]` task with no paired test task. `AGENTS.md` says rule code is test-first. A page can't be unit-tested without a browser test tool, which the plan does not have | Accepted as written, like the action tasks (L3), unless the owner wants a page test. Its checks are T029 and T060 |

No constitution conflict. No requirement lost its coverage. No task lost or gained a dependency.

### Still open for the owner or coordinator

1. **N2**: approve the one-clause spec wording change, or leave the spec as it is.
2. **N1**: say if you want the two stale open points in `plan.md` reworded.
3. **M2**: repoint `CLAUDE.md` to `specs/002-people/plan.md` before `/speckit-implement`.
4. **H1**: start at T001 only after 001 is merged into `feature/002-people`.
