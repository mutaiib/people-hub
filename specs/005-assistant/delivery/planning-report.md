# Planning report: Assistant and release (Phase 5)

**From**: planner5 | **Date**: 2026-12-04 | **Model**: Claude Fable 5.2 (`claude-fable-5-2`)
**Branch**: `feature/005-assistant` | **Nothing is committed.**

## 1. Bottom line

The spec, plan and tasks for phase 5 are written and agree with each other. The analysis found
no critical problem and no untagged `[Rule]` task. Four small gaps were found and fixed in my own
documents (section 5). **Three points need the owner** (section 6): the Principle VI reading, the
model and its cost, and no fallback model. Five tasks are the owner's own, starting with the key.

One thing to know before implementing: this worktree holds the documents of 002 to 004 but not
their code. The plan is written against their contracts. T001 checks the real code first and
stops if anything is missing.

## 2. What I did

| Step | Result |
|---|---|
| Clarify answers | Q1 A, Q2 A, Q3 A, Q4 B, Q5 A are in `spec.md` → Clarifications. Every "(working assumption, Qn)" is now "(Clarifications)". Q3 records the Principle VI reading the way 004 did |
| `/speckit-plan` | `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `release-checklist.md`, and five contracts: `permissions.md`, `assistant.md`, `routes.md`, `release.md`, `readme.md` |
| `/speckit-tasks` | `tasks.md`: 43 tasks |
| `/speckit-analyze` | Section 4 below. Fixes made afterwards are in section 5 |

Not done, on your instruction: no git hook, no commit, no branch change. I wrote only under
`specs/005-assistant/`, plus `.specify/feature.json` earlier. I did not run the plan step that
updates `CLAUDE.md`; it still points at `specs/001-foundation/plan.md`, and that line is yours to
change.

## 3. The design in short

- **Surface (`claude-api` skill).** The Messages API with tool use, through the official package
  `@anthropic-ai/sdk`, in a short hand-written loop. No beta feature, no agent product, no
  streaming. Model `claude-opus-5-5` at low effort, the skill's default model.
- **Three read-only tools, and no others.** `get_leave_policy`, `get_holidays` (input: a year)
  and `get_my_leave_balances` (input: this year or next year). No tool takes a person.
- **Bound to the signed-in user by grants.** The action asks the guard for four grants, with the
  balance grant made from `employeeTarget(user.id)`. The tool runner refuses to start unless the
  balance grant is the asker's own, so even an HR Admin's valid grant for someone else is turned
  down. Balances come from 003's `getLeaveOverview`, the same read the My leave cards use.
- **Permissions.** Three new actions, all "yes" for every role that is not Exited:
  `assistant.ask`, `assistant.read_policy`, `assistant.read_holidays`. That makes 27. No existing
  rule changes.
- **The source line is PeopleHub's, not the AI's.** The server records which tools returned data
  and writes "Source: …" from that. An answer with nothing read becomes the fixed "I can't answer
  that… Please ask the HR team." reply. Refusals about other people and about changes use fixed
  wording too. This is what makes AI-2, AI-3 and AI-4 testable.
- **The AI is never told who is asking.** No name, role or id goes into a request.
- **When the AI doesn't work.** One question has 25 seconds and four rounds at most; the browser
  gives up at 30 seconds. No key, a wrong key, a timeout, a rate limit or a broken reply all
  show the same line, "The HR assistant isn't available right now…", with "Try again".
  The app starts with no key. No other page touches the assistant.
- **The key.** `ANTHROPIC_API_KEY`, optional, read in one function on the server, used in one
  file. A test fails if the name or the package shows up anywhere else.
- **Limit.** 20 questions an hour per person, kept in memory (Q4 B).
- **Nothing stored.** No table, column, index or migration. No question or reply is saved or
  logged.
- **Tests never call the AI.** A fake client replays scripted replies. `npm test` needs no key
  and no network.
- **Release work.** A 20-line permission review of the whole product; the release checklist with
  20 requirement lines, 21 permission cells, the rule tests, the timed demo and the owner's
  sign-off; a 12-section README.

## 4. `/speckit-analyze` report

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | Owner decides | `plan.md` Constitution Check, Principle VI; `spec.md` Clarifications Q3 | Principle VI says HR must be able to change the leave policy as data. The plan builds no policy screen: the text is stored as data and changed in the database, the same reading 004 took for the onboarding template | Confirm the reading, or change the PRD first. Not a blocker for building |
| U1 | Underspecification | MEDIUM, fixed | `contracts/assistant.md` §9; `tasks.md` T019 | A signed-out visitor calling the action was not covered: the redirect error could have been turned into "isn't available" | Fixed: the action lets that error through, with its own test |
| U2 | Underspecification | MEDIUM, fixed | `contracts/assistant.md` §4; `tasks.md` T011, T012 | The two new reads were `[Rule]` code with no required tests of their own | Fixed: required tests added, and T011 comes before T012 |
| F1 | Inconsistency | MEDIUM, fixed | `tasks.md` T005, T019; `contracts/assistant.md` §1, §9 | The type the action returns was left to the implementer ("put it here or there"), and T005 could start before the file it imports from existed | Fixed: the type lives in `lib/domain/assistant.ts`; T005 runs after T008 and lost its `[P]` mark |
| F2 | Inconsistency | LOW, fixed | `contracts/readme.md` section 12 | The README was told to link the PRD, which is not in the repository | Fixed: no link |
| U3 | Underspecification | MEDIUM | `tasks.md` T001, T012, T014; `plan.md` Open Point 1 | 002 to 004 are not built in this worktree, so the exact shape `getLeaveOverview` returns and how dates come back are taken from 003's contract, not from code | Accept. T001 reports both before T012 and T014 use them, and stops if they are missing |
| U4 | Underspecification | MEDIUM | `contracts/assistant.md` §6, §7; `tasks.md` "Rules for every task" | SDK class and type names come from the `claude-api` skill, not from an installed package | Accept. The tasks say: use the package's own name for the same thing and report it; never write a look-alike or call the API by hand |
| G1 | Coverage | MEDIUM | `spec.md` SC-001, SC-002, SC-004 to SC-006; `quickstart.md` 4 | Whether the AI's sentences are right is checked by hand with 44 fixed questions, not by an automated test | Accept. Tests pin the tools, the grants, the source line and the fixed replies. A wrong real answer goes back to the planner, because the prompt is contract text |
| G2 | Coverage | LOW | `spec.md` SC-008 | "Under 10 seconds" is timed by hand on one question; "never over 30" is tested | Accept |
| G3 | Coverage | LOW | `spec.md` FR-033; `research.md` 9 | The limit counts per person in memory. Signing in as each sample user in turn gets 6 × 20 questions an hour | Accept (Q4 B). The owner's spending limit is the real ceiling |
| U5 | Underspecification | LOW | `release-checklist.md` header; `contracts/readme.md` section 4 | The live URL is not written in any spec | The owner gives it in T004 |

No duplicate requirement. No leftover "NEEDS CLARIFICATION", "TODO" or "working assumption"
marker (the one hit in `spec.md` is the PRD's own phrase about leave days). No audience name in
any document.

### `[Rule]` check

16 of 43 tasks are `[Rule]`: T006 to T009, T011 to T014, T016 to T020, T031 to T033.

| What AGENTS.md lists | Tasks | Tagged |
|---|---|---|
| `can()` and the guard | T006, T007 (three new actions) | yes |
| How the server knows who is signed in | not changed in this phase | — |
| The domain rules module | T008, T009 (what a reply may show) | yes |
| One-transaction writes | none: this phase writes nothing | — |
| The assistant's tools and the data they reach | T011, T012 (reads), T013, T014 (tools), T016, T017 (loop), T018 (the test that pins the reach), T019, T020 (the action that makes the grants) | yes |
| Reviews | T031, T032, T033 | yes |

Every `[Rule]` code task has its own failing-test task just before it: T006 → T007, T008 → T009,
T011 → T012, T013 → T014, T016 → T017, T019 → T020. T018 is itself a test.

Checked and left untagged, with the reason in `tasks.md`: the settings (T003), the screen text
(T005), the limiter (T010: it counts questions and reads no data), the client wrapper (T015: no
rule in it; T018 checks where the key and the package may appear), the panel and page (T021,
T022). If you would rather be strict, tag T015; it is small.

No task is too vague for a smaller model: each names its files, its contract section and what
"done" means.

### Coverage

- 59 of 59 requirements (FR-001 to FR-059) and 18 of 18 success criteria have at least one task.
  The table is at the end of `tasks.md`; the plan's Requirement Map agrees.
- Every task maps to a requirement, a success criterion or a constitution check.
- PRD IDs covered: AI-1, AI-2, AI-3, AI-4, plus the phase 5 release work and §9. The release
  checklist re-checks all 20 PRD requirements and all 21 cells of §5 on the live URL.

### Metrics

- Requirements: 59. Success criteria: 18. Tasks: 43. Coverage: 100%.
- Critical issues: 0. Open findings: 1 for the owner (C1), 6 accepted (U3, U4, G1 to G3, U5).
- Fixed after the analysis: 4 (U1, U2, F1, F2). Ambiguities left: 0. Duplications: 0.

### Tasks per story

| Phase | Tasks | Count |
|---|---|---|
| Setup | T001 to T005 | 5 |
| Foundational | T006 to T018 | 13 |
| US1 Own balance | T019 to T023 | 5 |
| US2 Holidays and policy | T024 | 1 |
| US3 Says when it doesn't know | T025 | 1 |
| US4 Own data only, changes nothing | T026 | 1 |
| US5 Works when the AI doesn't | T027 | 1 |
| Polish | T028 to T030 | 3 |
| US6 Checked and released | T031 to T043 | 13 |

US2 to US5 are one browser check each. They build no code because the three tools ship together
in Foundational: the tool runner takes all three grants at once.

## 5. Changes made after the analysis

All in my own documents. No finding needed a spec change.

1. `contracts/assistant.md` §9 and T019: a signed-out visitor's redirect passes through the
   action; one more required test.
2. `contracts/assistant.md` §4, `plan.md` and T011: required tests for the two reads.
3. `contracts/assistant.md` §1 and §9, T008, T019: `AskResult` lives in `lib/domain/assistant.ts`.
4. `tasks.md` T005: runs after T008, no `[P]`.
5. `contracts/readme.md` section 12: no link to the PRD.

Earlier, while planning: the count of hand-asked questions was corrected from 40 to 44 everywhere.

## 6. Decisions for the coordinator or owner

**For the owner**

1. **Principle VI (C1).** Confirm that "the leave policy is stored as data, with no screen to
   edit it" is the reading you want. It matches 004. A screen needs a PRD change first.
2. **The model.** Claude Opus 5.5 at low effort: roughly one cent a question at list price, and
   about 80 hand-asked questions in the whole plan. It is one constant if you want another model.
3. **No fallback model.** If the AI declines a question, the person sees the fixed "I can't
   answer that… Please ask the HR team." reply. The `claude-api` skill would normally turn a
   fallback on. Say so if you want it.

**Owner tasks in `tasks.md`**

- T004: make the key in the Claude Console in a workspace with a monthly spending limit, put it
  in `.env.local`, and give the live URL. No agent reads, prints or copies the key.
- T034: decide any permission-review finding that would need a spec change.
- T037: merge, cut `release/1.0.0`, deploy, set the key in Render, reload live sample data.
- T041: reload live sample data before the timed demo.
- T043: read the checklist, sign it, tag `v1.0.0`.

**For the coordinator**

1. Point `CLAUDE.md` at `specs/005-assistant/plan.md` on this branch.
2. 001 to 004 must be built on this branch before T001 passes.
3. T027 and T035 ask you to edit `.env.local` (switch the key off, set a wrong one, supply a copy
   for the clean-checkout test). Implementers never open that file.
4. The live checklist changes live sample data (an exit, approvals, done tasks). It ends with a
   reload, which is an owner step.
5. If a real answer is wrong in T023 to T026, the implementer reports it and the prompt or tool
   description is changed in `contracts/assistant.md` first. Send it back to me.
6. Optional: tag T015 `[Rule]` if you want the client wrapper on Opus too.

## 7. Files

All under `specs/005-assistant/`:

- `spec.md`, `checklists/requirements.md`
- `plan.md`, `research.md`, `data-model.md`, `quickstart.md`
- `contracts/permissions.md`, `contracts/assistant.md`, `contracts/routes.md`,
  `contracts/release.md`, `contracts/readme.md`
- `release-checklist.md` (filled in by T036, T038, T039, T042 and signed by the owner)
- `tasks.md`
- `delivery/clarify-questions.md`, `delivery/planning-report.md`

Also changed: `.specify/feature.json` (points at `specs/005-assistant`).
