# Planning report: Onboarding and oversight (Phase 4)

**From**: planner4 | **Date**: 2026-12-04 | **Model**: Claude Fable 5.2 (`claude-fable-5-2`)
**Branch**: `feature/004-onboarding` | **Nothing is committed.**

## 1. Bottom line

The spec, plan and tasks for phase 4 are written and agree with each other. The analysis found
no critical problem. **One point needs the owner**: the reading of constitution Principle VI
(section 4, finding C1). Seven smaller points are listed for the coordinator.

## 2. What I did

| Step | Result |
|---|---|
| Clarify answers | Q1 A, Q2 A, Q3 A, Q4 A, Q5 A are in `spec.md` → Clarifications. Every "(working assumption, Qn)" is now "(Clarifications)". The checklist's last item is ticked |
| `/speckit-plan` | `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `contracts/permissions.md`, `contracts/changes.md`, `contracts/routes.md` |
| `/speckit-tasks` | `tasks.md`: 45 tasks |
| `/speckit-analyze` | Section 4 below. Read-only; two small fixes made afterwards (section 5) |

Not done, on your instruction: no git hook, no commit, no branch change. I wrote only under
`specs/004-onboarding/`, plus `.specify/feature.json` earlier. `CLAUDE.md` still points at
`specs/001-foundation/plan.md`; that line is yours to change.

## 3. The design in short

- **No second copy.** Phase 4 never inserts into `onboarding_tasks` and never reads a template
  row. 002's `addEmployee` stays the only copier. A test and a search task check this.
- **Permissions.** One rule from 001 gains a case (Q2: an HR Admin marks Manager tasks when the
  new hire has no manager). Six actions are added, one per new read: `onboarding.list`,
  `onboarding.view`, `onboarding.list_my_tasks`, `leave.list_off_week`, `leave.view_off_week`,
  `home.view_company`. That makes 24.
- **Target-bound grants.** New `onboardingTaskTarget(taskId)` and `grantedTaskId()`.
  `completeTask(grant, now)` has no id parameter. Lists are filtered by `can()` through three
  guard filters, as 003 does for Approvals.
- **One transaction.** `completeTask` runs in `saveChange()` under the people lock 7002. The
  task, the status change to Active and one `activity_log` row commit together. The last task's
  row also holds `employee_status` before and after.
- **Home.** Seven independent parts. Balances, requests and pending approvals reuse 003's reads
  and components. "Approve" on Home calls 003's `approveLeave`; only the redirect differs.
- **Headcount (`dataviz` skill).** Ranked horizontal bars, largest first, one colour, a headline
  total, every number as text in a table, bars hidden from screen readers. No pie, no legend, no
  chart package.
- **Activity log.** 50 rows a page, three filters in the address (who, kind, date range), ids
  turned into names, 15 kinds of change each with a plain label. A test fails if a logged action
  has no label.
- **Stored data.** No table, column, index or migration. Nothing to make safe for the live code.
- **No new package, no new variable, no assistant.**

## 4. `/speckit-analyze` report

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | Owner decides | `plan.md` Constitution Check, Principle VI; `spec.md` FR-004 | Principle VI says "HR MUST be able to change … the onboarding template … as data". The plan builds no template screen and records the reading "stored as data; no code change needed" (Q1, answer A, decided by the coordinator on the owner's behalf). The analysis rules say a constitution conflict can't be settled by reinterpretation, so I can't clear this myself | The owner confirms the reading, or asks for a PRD §5 row and a spec change for a template screen. Nothing else in the plan depends on it |
| F1 | Inconsistency | MEDIUM | `specs/001-foundation/contracts/permissions.md` ("An HR Admin counts here only as that person's manager (assumed)"); 004 `contracts/permissions.md` "Changed rule" | Q2 changes a rule that 001's contract still states the old way. 004's contract says it adds a case, but 001's file is now out of date. I may not write there | The coordinator adds one line to 001's contract pointing at 004, or accepts that later phases' contracts amend earlier ones, as 002 and 003 did |
| U1 | Underspecification | MEDIUM | `tasks.md` T001, T025; `plan.md` Open Point 8 | Home passes its own action to 003's `ApproveButton`. 003's contract doesn't say the button takes its action as a prop, and 003 is not built in this worktree. T025 may have to add that prop to a 003 file | T001 reports which it is. If the prop is missing, T025 adds it and changes nothing else. Approve this small touch on 003 code now |
| G1 | Coverage | MEDIUM | `spec.md` FR-016; `plan.md` Complexity Tracking | "Two saves at the same moment" has no real-database race test. Unit tests cover the rule and the lock order; two read-only queries check the data afterwards | Accept, or ask for a race test like 003's. It would write to the shared database again |
| G2 | Coverage | LOW | `spec.md` SC-012, Edge Cases "Large company"; `research.md` 12 | Speed of the log with thousands of rows is argued from the index, not measured. The sample log starts empty | Accept. Measuring it needs thousands of writes to the shared database |
| G3 | Coverage | LOW | `spec.md` FR-041, US4-10; `quickstart.md` section 4 | Paging needs more than 50 entries. It is checked on the laptop with the page size set to 3 for one run, not with 51 real entries | Accept |
| A1 | Ambiguity | LOW | `spec.md` FR-031 (Manager tasks, "people with no manager"); `plan.md` Open Point 4 | An HR Admin who is a new hire with no manager may mark their own Manager tasks. The spec names no "never your own" for tasks | Owner's choice. As written it follows the spec word for word |
| A2 | Ambiguity | LOW | `spec.md` US3-17 | "Something asks for the approval, headcount or onboarding parts of Home → refused." The parts have no address of their own. The check is: the permission tests say no, and the part is not rendered | None needed |
| I1 | Inconsistency | LOW | `contracts/routes.md` Messages (`hire_not_onboarding`) | One message is not in the spec: an open task of a person who is already Active. It can only happen with bad data. The contract gives it plain words so nothing crashes | None needed |
| I2 | Inconsistency | LOW | `tasks.md` T024 | T024 is marked [P] but needs T022 and T023. The dependency section says so | None needed |

No duplicated or conflicting requirement was found. No placeholder or `NEEDS CLARIFICATION` is
left (the plan only says that none is).

### `[Rule]` check

Tagged `[Rule]` (17): T003 to T008, T014 to T017, T020, T021, T029, T030, T040, T041, T042.

| What AGENTS.md lists | Tasks | Tagged? |
|---|---|---|
| `can()` and the guard | T003, T004, T005, T006 | Yes |
| How the server knows who is signed in | not touched | – |
| Domain rules, onboarding completion included | T007, T008, T014, T015, T020, T021, T029, T030 | Yes |
| One-transaction write with its log row | T016, T017 | Yes |
| The assistant's tools | not touched | – |
| Reviews on Opus or Fable | T040, T041, T042 | Yes |

Every `[Rule]` code task has its own test task just before it: T003 → T004, T005 → T006,
T007 → T008, T014 → T015, T016 → T017, T020 → T021, T029 → T030.

Not tagged, on purpose, as in 003: pages, parts and server actions (T011, T012, T018, T024 to
T027, T035) and the read functions (T009, T022, T033). They change no rule, no guard code and no
write; they call the guard and tested functions. T025's `approveFromHomeAction` is a second door
to 003's `approveLeave`, not a second approval rule; the permission review (T040) checks it. If
you want it on Opus anyway, tag T025.

### Coverage

| What | Count | Covered |
|---|---|---|
| Functional requirements (FR-001 to FR-051) | 51 | 51 have a row in the plan's Requirement Map and in the tasks' coverage table. FR-004 is "nothing built" |
| Success criteria (SC-001 to SC-013) | 13 | 13 |
| Acceptance scenarios (US1 to US4) | 55 | 55 are named in `quickstart.md` |
| Tasks with no requirement | 0 | T001 (prerequisites), T038 to T042 (constitution gates) and T044 (release) map to the constitution, not to an FR |

### Metrics

- Total requirements: 64 (51 FR, 13 SC)
- Total tasks: 45 (17 `[Rule]`, 1 owner step)
- Coverage: 100%
- Ambiguity count: 2 (both LOW)
- Duplication count: 0
- Critical issues: 0, with C1 waiting for the owner

### Tasks per story

| Phase | Tasks | Count |
|---|---|---|
| Setup | T001, T002 | 2 |
| Foundational | T003 to T008 | 6 |
| US1 See how every new hire is doing | T009 to T013 | 5 |
| US2 Mark a task done | T014 to T019 | 6 |
| US3 A home page for each role | T020 to T028 | 9 |
| US4 HR reads the activity log | T029 to T036 | 8 |
| Polish and release | T037 to T045 | 9 |

## 5. Changes made after the analysis

Both are small and inside `specs/004-onboarding/`:

1. `spec.md` FR-021: one over-long line re-wrapped. No word changed.
2. `quickstart.md`: a "Meera" line added so scenario US1-10 has a walkthrough line. `tasks.md`
   T013 now points at it.

## 6. Decisions for the coordinator or owner

| # | Point | Who | My recommendation |
|---|---|---|---|
| 1 | Principle VI reading (C1) | Owner | Confirm. It follows the PRD, which names no template editor |
| 2 | 001's permission contract is out of date for Q2 (F1) | Coordinator | Add a one-line pointer in 001's contract when you next touch that folder |
| 3 | `ApproveButton` may need an `action` prop (U1) | Coordinator | Allow T025 to add it if T001 finds it missing |
| 4 | No race test for the last two tasks (G1) | Coordinator | Accept |
| 5 | An HR Admin new hire with no manager marks their own Manager tasks (A1) | Owner | Accept for the MVP. The sample company has no such person |
| 6 | Tag T025 `[Rule]`? | Coordinator | Not needed; say so if you prefer Opus there |
| 7 | 003 must be built on this branch before T001 passes | Coordinator | Phase 4 starts after 003's T001 to T062 |
| 8 | `CLAUDE.md` plan pointer | Coordinator | Change it to `specs/004-onboarding/plan.md` on this branch |

## 7. Files

```text
specs/004-onboarding/
├── spec.md                      (clarified)
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md
├── contracts/permissions.md
├── contracts/changes.md
├── contracts/routes.md
├── checklists/requirements.md   (all ticked)
└── delivery/
    ├── clarify-questions.md
    ├── log.md                   (the coordinator's)
    └── planning-report.md       (this file)
```
