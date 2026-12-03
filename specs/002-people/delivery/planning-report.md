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

---

## Round 3 (grants carry their target)

**Date**: 2026-12-04 | **Input**: 001 `delivery/batch-09-builder.md` section 5, question 1, and
my own finding L5. Decided by the coordinator: close it before any per-person read ships.
Nothing was committed.

### The change, in short

- A grant now holds the **target** `can()` said yes to, as well as the user and the action.
  `authorize()` freezes the grant and its copy of the target. Its arguments and result shape stay
  the same, so phase 1's pages do not change.
- A new guard function, `grantedEmployeeId(grant, …actions)`, returns the person in the grant. It
  throws for the wrong action or a target that is not a person.
- Data functions about one person **take no id**. They read it from the grant. There is no id
  argument left to get wrong. This covers `getProfile`, `getContact`, `listReportsOnLeave`,
  `getEmployeeForEdit`, `editEmployee`, `exitEmployee` and `editOwnContact`.
- A target for a person is made only by `employeeTarget()`. No page writes one by hand.
- A new coverage test, `tests/target-source.test.ts`, fails if a file writes a person target by
  hand, or if a per-person data function has an id parameter.

### One thing that had to change with it

The "Working or On leave" check used a target the page built by hand: `{ employeeId: <first
direct report>, managerId: <profile person> }`. `can()` trusts the `managerId` it is given, so a
grant that carries such a target proves nothing. I changed the action so it takes the profile
person as its target and asks "may I see this person's team's status?":

| | Before | Now |
|---|---|---|
| Name | `employee.view_today_status` | `employee.view_team_today` |
| Target | one direct report, built by the page | the profile person, from `employeeTarget()` |
| HR Admin | anyone | anyone's team |
| Manager | direct reports | own team only |
| Employee | no | no |

What each role sees on screen is the same as before, and FR-030 in the spec is unchanged: a
Manager's direct reports are listed only on the Manager's own profile. The spec needed no edit.

### Files changed

| File | Change |
|---|---|
| `research.md` | New section 2a: the decision, why, what changes with it, what was turned down, and what is not done. Section 1's table row for the renamed action |
| `contracts/changes.md` | §5 "Guard additions": the new `Grant` shape, `grantedEmployeeId`, the two rules, required tests, the coverage test. §2 and §4: every per-person function loses its id argument |
| `contracts/permissions.md` | The renamed action, its new target and notes, and its named test cases |
| `contracts/routes.md` | The renamed action; one line saying every target comes from `employeeTarget()`; actions pass no id |
| `plan.md` | Summary line, file list (`guard.ts`, the new test), FR-029 map. Smallest edits only |
| `tasks.md` | Two new tasks, **T066** (failing guard tests and the coverage test) and **T067** (the guard change). Both `[Rule]`, a test-first pair, in Foundational after T006. T009, T026, T028, T041, T042, T043, T048, T049, T050, T051, T053, T055 and T060 reworded to match. Lists and coverage table updated |

I numbered the new tasks T066 and T067 so no committed task id changes. They sit in the
Foundational section and the order line says where they run.

### Analyze, third run

**Counts**: 41 functional requirements, 9 success criteria, **67 tasks**, **42 `[Rule]`**, **17
test-first pairs**. Every FR and SC still has a task (L1 excepted). No constitution conflict.
Critical: 0. High: 1. Medium: 2. Low: 6.

| ID | Severity | Status | Finding | What to do |
|---|---|---|---|---|
| H1 | High | Open, accepted | Building waits until 001 is merged into this branch | As before |
| L5 | – | **Closed** | A grant could be used for another person | Now impossible for per-person data functions. T060 checks the rule held |
| N4 | Medium | New | **This changes phase 1 code**: `lib/auth/guard.ts` (`Grant`, `authorize`) and `lib/auth/guard.test.ts`. I read the guard as built in the main checkout: the change is three small edits and `authorize()` keeps its shape. 001's own docs still describe a grant with user and action only | Coordinator: if 001's security review (its T050) wants this in 001 instead, T066 and T067 move there unchanged and 002 drops them. Either way it must land before T026 |
| N5 | Low | New | The new action name `employee.view_team_today` replaces `employee.view_today_status` everywhere in 002's docs. The round 1 and round 2 sections of this report still use the old name, as a record | None |
| N6 | Low | New | Task ids are no longer in running order: T066 and T067 run between T006 and T007 | Accepted, to keep committed ids stable. Say if you would rather renumber |
| N7 | Low | New | Two more of the 001 builder's questions stay open: a cast in app code can still forge a grant, and a kept grant never expires. `research.md` 2a records both. T060 checks for casts and stored grants by review, not by a test | Owner decides whether review is enough. The third question (a grant could be changed after it was made) is closed by the freeze |
| N2 | Medium | Open | Spec wording "they type … and the list narrows" against search on Search or Enter | Still needs a yes or no on the one-clause spec edit |
| N1, N3, L1, L3, L6 | Low | Open, no action | As in round 2 | – |

### Still open for the owner or coordinator

1. **N4**: confirm the guard change lands through 002 (T066, T067), or move it into 001.
2. **N7**: is review enough for forged and stored grants, or do you want a runtime check?
3. **N2**: the one-clause spec wording change.
4. **H1** and **M2** as before: 001 merged first; `CLAUDE.md` repointed at build start.
