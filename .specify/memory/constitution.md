<!--
Sync Impact Report
- Version change: 1.1.0 → 2.0.0
- Why MAJOR: two principles change meaning (I and IX), one is added (X), and the workflow
  section is rewritten around modules.
- Modified principles:
  - I. Spec-Driven Development → I. Spec-Driven Development (one short spec and one plan file
    per module; small questions are decided in place; the spec changes when what users see or
    what a rule allows changes)
  - III. Test-First Business Rules → same title (names the full list of rule code; screens get
    a browser check)
  - VII. Grounded, Read-Only AI → same title (the server works out dates, numbers and
    who-can-see-what; answers are checked before they show)
  - IX. Ship Whole Phases → IX. Ship Whole Modules (Module 0 first; each module ships live;
    PRD changes are added in red with a date and a reason)
  - II, IV, V, VI, VIII: text unchanged
- Added sections: X. Delivery
- Removed sections: none
- Modified sections:
  - Technology & Data Constraints: one line added (database client settings come from
    Module 0). All other lines unchanged.
  - Development Workflow & Quality Gates: Models, Branches, Skills by stage and Gates now
    describe modules, worktrees, one review per module and the delivery log. Every Gitflow
    rule is kept.
  - Governance: the role files are named as runtime guidance.
- Templates and guidance:
  ✅ .specify/templates/spec-template.md (short spec: PRD IDs, stories, acceptance checks)
  ✅ .specify/templates/plan-template.md (plan and tasks in one file; Constitution Check I to X)
  ✅ .specify/templates/tasks-template.md (the shape of the plan's Tasks section)
  ✅ .claude/skills/speckit-specify/SKILL.md, speckit-plan/SKILL.md, speckit-tasks/SKILL.md,
     speckit-implement/SKILL.md, speckit-analyze/SKILL.md
  ✅ AGENTS.md, CLAUDE.md, README.md ("How this was built")
  ✅ .delivery/roles/_common.md, planner.md, builder.md, reviewer.md
  ✅ .specify/templates/commands/*.md (not present in this install; nothing to check)
- Deferred TODOs: none
- Approval: requested by the owner on 2026-12-05 (.delivery/briefs/mvp-process-brief.md). Not
  committed; the owner reviews it first.
- Reports for versions 1.0.0 to 1.1.0 are in this file's git history.
-->

# PeopleHub Constitution

PeopleHub is an HR system for companies with 50 to 500 staff. It covers employee records, leave,
onboarding, a dashboard with an activity log, and an HR assistant. These rules bind every person and
every agent that works on it.

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)

- A module is one part of the PRD that ships on its own. Each module has one folder,
  `specs/NNN-name`, with one short spec and one plan file.
- The spec holds user stories with acceptance checks and the PRD requirement IDs it covers (ER-,
  LV-, OB-, DA-, AI-). Keep it to about two pages.
- The plan file, `plan.md`, holds the plan and the task list. Add a `contracts/` file only for
  rule code and for AI tools.
- Work in this order: `/speckit-specify` → `/speckit-clarify` (only for a question the owner must
  answer) → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
- Write app code only for a task in an approved spec and plan. The coordinator approves them for
  the owner.
- Change the spec first when a change alters what users see or what a rule allows. Then change
  the plan, the tasks and the code.
- Decide every smaller question in place. The builder or the coordinator decides, writes one line
  in the commit message and one in the module's delivery log, and goes on.
- This applies to every agent and subagent.

*Why:* the PRD is our contract with the client. A short spec ties every line of code back to it
and takes minutes to read.

### II. Server-Enforced Permissions (NON-NEGOTIABLE)

- The server MUST check every read and every write with one function: `can(user, action, target)`.
- `can()` MUST match the role table in PRD §5 exactly.
- The UI MAY hide a button only when the server would refuse that action anyway. Hiding is never the
  check.
- Secrets MUST stay on the server. Never put a key in browser code or a `NEXT_PUBLIC_*` variable.

*Why:* HR data is personal. One check in one place is easy to test and hard to get around (§5, §6).

### III. Test-First Business Rules (NON-NEGOTIABLE)

- These rules MUST be pure functions in one domain module: working-day counts, half days, overlaps,
  balances, reporting loops, exit rules, onboarding completion and `can()`.
- Rule code is: permissions and sign-in, the domain module, writes that must happen in one
  transaction, and the HR assistant's tools and answer checks.
- Write the tests for rule code first. Run them and see them fail. Then write the code.
- Tests MUST cover both sides of every boundary: weekends, holidays, half days, zero working days,
  an exact balance, self-approval, and an employee with no manager.
- Check every screen in a browser, as each role that uses it, and save screenshots.

*Why:* leave maths is where bugs cost money and reach payroll (§6, §9). Tests go where a mistake
costs most; a browser check shows a screen works.

### IV. Data Integrity by Design

- Never store leave balances. Always compute them from allocations and requests.
- Approve a request and check its balance in one database transaction.
- Copy onboarding tasks from the template when HR adds an employee. Later template edits MUST NOT
  change a checklist already in progress.
- Store dates as calendar dates in one company time zone.
- The server MUST validate all input. The database MUST also enforce key rules: a unique work email,
  and nobody as their own manager.

*Why:* these are the four design decisions in §6 and the rules in ER-4.

### V. Every Change Is Audited

- Every create, edit, exit, approval, rejection, cancellation and task change MUST write one
  `activity_log` row in the same transaction.
- Each row records who acted, the values before and after, and the time.
- No write path may skip the log.

*Why:* HR must answer "who changed this, and when?" (DA-2).

### VI. Rules as Data

- HR MUST be able to change leave types, yearly allocations, holidays, the onboarding template and
  the leave policy as data. None of these changes may need new code.
- The client assumptions in PRD §8 (leave types, day counts, approvers) MUST live in data or
  settings, never in code.

*Why:* the client's rules will differ from our guesses. Changing data is cheap; changing code is not
(LV-7, §8).

### VII. Grounded, Read-Only AI

- The HR assistant MUST answer only through server-side tools. These read the leave policy, the
  holiday list and the asker's own balances.
- The AI sees only what its tools return for the person asking. It MUST NOT see other employees'
  data. It MUST NOT create, approve or cancel anything.
- Rules live in code and tools, never in the prompt. The server works out dates, numbers and who
  can see what.
- The server MUST check every answer before it shows.
- Every answer MUST name its source. If the sources lack the answer, the assistant says so and
  points to HR.
- The AI key stays on the server. If the AI is slow or down, the rest of the app MUST still work.
- Every AI feature ships with evals (Principle X).

*Why:* a wrong answer about leave hurts trust. Grounded answers, checks in code and no actions
keep the risk small (AI-1 to AI-4).

### VIII. Plain Language, Usable Screens

- Specs, screen text, errors, empty states and docs MUST follow the `plain-language` skill: short
  sentences, everyday words, the user's own terms. Buttons are verbs.
- Every data screen MUST have a loading, empty, error and "no results" state.
- Every screen MUST meet WCAG 2.2 AA (the web accessibility standard). It MUST pass a
  `better-interface` review before its feature merges.
- Build UI with Astryx components. Add no custom styling where Astryx has a component.

*Why:* three kinds of users, with no training, must finish fast. A manager approves in under
30 seconds; HR finds anyone in under 10 (§2).

### IX. Ship Whole Modules

- Scope comes from the PRD only: the MVP in §3 and §4. Anything marked out of scope needs a PRD or
  constitution change first.
- Add a PRD change in red, with its date and its reason. Leave the original text as it is.
- Build Module 0, the foundations, first (Principle X). Build the other modules in the order of
  the phases in PRD §7 where one needs another, and side by side where they are independent.
- Each module ends in a release on the live URL.
- If time runs short, drop a later module whole. Ship every module complete.
- Never store salary or government ID numbers.

*Why:* there is always a working product to show, and the first three phases alone are usable (§7).

### X. Delivery

- **Foundations first.** Module 0 settles the ground that later modules build on:
  - the stack;
  - the database client settings (pooler mode, prepared statements, pipelining, timeouts),
    proven by a stress test;
  - a deploy to the real host, with page speed measured there;
  - the theme and layout system;
  - sign-in and the permission check.
- **Parallel by default.** Give independent modules and screens to separate agents, each in its
  own git worktree. The coordinator merges their work.
- **Few hand-offs.** One agent carries a module from spec to tested code.
- **One review per module.** One reviewer checks code and security together, on a strong model.
  Rule code is also reviewed as it is written.
- **Evals for AI.** Run the small set before any change to a prompt, a model or a tool: about 12
  cases, one run, covering every kind of question and every safety category. Run the full set
  before a release whose model, prompt or tools changed.
- **Ship each module live.** Cut a release branch, deploy, run one scripted live check per role,
  then tag. Save screenshots and a short video for each module.
- **Time-box and report.** Each module has a target time. The coordinator reports progress and a
  revised time every hour.
- **Delivery log.** Each module keeps `specs/NNN-name/delivery/log.md`: decisions, hourly reports
  and check results.
- **Secrets.** Never print a secret or copy one into a transcript. Pass values through shell
  variables. Mask page snapshots. Keep keys in `.env.local` (file mode 600) and in the host's
  settings.

*Why:* an MVP earns trust by being live early and staying correct. Settled foundations, parallel
work and short loops save time; the checks stay where a mistake costs most.

## Technology & Data Constraints

- **App:** Next.js App Router with TypeScript in strict mode. One deployable app, no separate
  backend.
- **UI:** Astryx design system.
- **Data:** Supabase Postgres, reached only from server code. Nine tables: departments, employees,
  leave_types, leave_allocations, leave_requests, holidays, onboarding_tasks, activity_log,
  policy_documents. A plan MAY add a table only with a reason in its Complexity Tracking table.
- **Database client:** the pooler mode, prepared statements, pipelining and timeouts that Module 0
  proved. Change them only with a new stress test.
- **Schema changes:** versioned Supabase CLI migrations from day one, plus a seed with the demo users
  and sample data. Never change the live schema by hand.
- **Hosting:** Render deploys the `main` branch.
- **AI:** OpenAI API with tool use, called only from the server.
- **Sign-in:** a demo page that lists seeded users by role. Sample data only, never real people.
- **Speed:** every page loads in under 2 seconds with 500 employees.

## Development Workflow & Quality Gates

**Models.**

- A strong model (Claude Fable or Opus) plans and writes rule code. Planning (`/speckit-plan`) and
  task creation (`/speckit-tasks`) MUST run on Claude Fable (`claude-fable-5-2`). An agent on
  another model runs them in a Fable subagent.
- A fast model (Claude Sonnet) builds screens and other ordinary tasks.
- Tasks tagged `[Rule]` MUST run on Opus or Fable.
- Reviews run on Opus or Fable.

**Branches (Gitflow).**

- `main` is production. Render deploys it, and every release on it gets a `vX.Y.Z` tag once its
  checks pass (see Gates).
- `develop` collects finished modules.
- Each module gets a branch `feature/NNN-short-name`, cut from `develop`, in its own worktree. It
  merges back into `develop` with `--no-ff` once its gates pass.
- When several agents share a module, each takes a branch `feature/NNN-short-name-part`, cut from
  the module's branch, in its own worktree. The coordinator merges it back with `--no-ff`.
- Each module ships as `release/X.Y.0`. It merges into `main` and `develop` and gets a tag. PRD
  phases 1 to 4 are v0.1.0 to v0.4.0, and phase 5 is v1.0.0. A later module takes the next minor
  version.
- Urgent fixes use `hotfix/short-name`, cut from `main` and merged into `main` and `develop`.
- Nobody commits directly to `main` or `develop`.
- The coordinator commits on feature branches and merges builders' branches into them. Builders
  and reviewers leave git history alone.
- Merge into `develop` or `main`, tag or push only when the owner asks.

**Skills by stage.**

| Stage | Skills |
|---|---|
| Specs, docs, screen text | `plain-language` |
| Screens | `better-interface` (accessibility, layout, type, colour, UI polish, wording) |
| HR dashboard numbers | `dataviz` |
| HR assistant | none: plain HTTP to the OpenAI API, as the feature's contract says |
| Once per module, before its release | `code-review` and `security-review` together (permissions), `simplify`, `run` + a browser check per role |

**Gates.**

- Every plan's Constitution Check MUST cover principles I to X. Record any breach in the plan's
  Complexity Tracking table, with a reason.
- A module merges into `develop` when its tests and build pass, its screens pass their browser
  check and UI review, its one review passes, and it meets its acceptance checks.
- Render deploys only `main`, so a release reaches the live URL in this order:
  1. The release branch's production build and checks pass, against the project's one database.
  2. The release merges into `main`, and Render deploys it.
  3. One scripted check per role runs on the live URL. For a PRD phase, it covers the phase's
     exit criteria in PRD §7.
  4. The `vX.Y.0` tag goes on only when they pass. If one fails, fix it with a `hotfix/*` branch
     and check again before tagging.
- v1.0.0 ships when PRD §9 passes: every acceptance criterion on the live URL, every role checked by
  signing in as it, and all rule tests green.
- The owner sees every module's summary before it merges into `develop`.

## Governance

- This constitution overrides every other practice, guide or habit in this repository.
- Change it only through `/speckit-constitution`. Each change updates the Sync Impact Report and the
  version, and the owner approves it.
- Versions follow semver. MAJOR: remove or redefine a principle. MINOR: add a principle or section,
  or expand one materially. PATCH: wording only.
- Every plan checks compliance through its Constitution Check, and every module review checks it
  again.
- `AGENTS.md` holds runtime guidance for agents, and `CLAUDE.md` imports it. The role files in
  `.delivery/roles/` guide each delivery agent. None of them may contradict this file.

**Version**: 2.0.0 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-05
