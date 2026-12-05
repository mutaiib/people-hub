<!--
  The shape of the `## Tasks` section of a module's `plan.md`.
  `/speckit-tasks` writes this section into `plan.md`. The tasks below are samples: replace them
  with real tasks from the module's spec and plan.
-->

## Tasks

**Format**: `- [ ] [ID] [P?] [Rule?] [Story?] What to do, with the file path`

- **[P]**: can run at the same time as other tasks (different files, nothing unfinished it needs)
- **[Rule]**: writes or changes permissions, sign-in, the domain rules module, a one-transaction
  write, or the HR assistant's tools, data access or answer checks, or their tests. Runs on Opus
  or Fable (see `AGENTS.md` → Models)
- **[Story]**: the user story the task belongs to (US1, US2, ...)

**Tests**: every `[Rule]` task has its tests written first and seen to fail (Principles II and
III). Screens get a browser check with screenshots.

### Setup

- [ ] T001 [Migration, setting or shared file the stories need, with its path]

### Story 1: [title] (P1)

**Done when**: [the acceptance checks this story must pass]

- [ ] T002 [P] [Rule] [US1] Write failing tests for [rule] in [path]
- [ ] T003 [Rule] [US1] Write [rule] in [path] so the tests in T002 pass
- [ ] T004 [P] [US1] Build [screen] in [path]: loading, empty, error and "no results" states
- [ ] T005 [US1] Browser check of [screen] as [roles]; save screenshots locally (Principle X)

### Story 2: [title] (P2)

**Done when**: [the acceptance checks this story must pass]

- [ ] T006 [P] [US2] [What to do, with the file path]

[One group per story, in priority order.]

### Finish

- [ ] TXXX [P] Plain-language pass on screen text, errors and empty states (`plain-language` skill)
- [ ] TXXX [P] UI review of every new screen: states, WCAG 2.2 AA, Astryx usage (`better-interface` skill)
- [ ] TXXX Check that every new read and write goes through `can()`
- [ ] TXXX Check that every write path adds an `activity_log` row in the same transaction
- [ ] TXXX (AI modules) Run the small eval set; keep the report locally (Principle X)
- [ ] TXXX One review of the module: `code-review` and `security-review` together, on Opus or Fable
- [ ] TXXX Release: release branch, deploy, one scripted live check per role, tag, screenshots and a short video

### Order and parallel work

- Setup comes first. Stories then run side by side where the plan's "Parallel work" says so.
- Within a story: rule tests, then rule code, then screens, then the browser check.
- Tasks that touch the same file run one after another.
