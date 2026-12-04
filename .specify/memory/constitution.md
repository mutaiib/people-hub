<!--
Sync Impact Report
- Version change: 1.0.1 → 1.1.0 (MINOR: the AI service named in the technology constraints
  changes from the Claude API to the OpenAI API; no principle changed)
- Modified principles: none. Principle VII names no AI service and reads as before.
- Modified sections:
  - Technology & Data Constraints: "AI: Claude API with tool use, called only from the server"
    now reads "AI: OpenAI API with tool use, called only from the server". "With tool use" and
    "only from the server" are kept.
  - Development Workflow & Quality Gates, Skills by stage: the HR assistant row no longer names
    the `claude-api` skill. It reads "none: plain HTTP to the OpenAI API, as the feature's
    contract says".
  - Not changed: the Models rule. Planning and task creation still run on Claude Fable. That
    rule is about the agents that write the product, not about the HR assistant's AI service.
- Added sections: none
- Removed sections: none
- Why MINOR and not PATCH: the words changed are few, but the rule they state is different (a
  different AI service), so it is more than a wording fix. Version set by the coordinator's
  ruling.
- Templates and guidance:
  ✅ .specify/templates/plan-template.md, spec-template.md, tasks-template.md (no change: none
     names an AI service)
  ✅ AGENTS.md ("Skills to use": the HR assistant line already says OpenAI over plain HTTP, no
     skill, no AI package)
  ✅ CLAUDE.md (no change: it imports AGENTS.md)
  ✅ specs/005-assistant/plan.md (Constitution Check, Complexity Tracking and Open Points 2
     updated: the breach recorded under 1.0.1 is closed)
  ✅ specs/005-assistant/research.md (section 1), delivery/prd-change.md
  ⚠ ../PeopleHub-PRD.md §6, AI row: still read "Claude API" when this report was written. The
     coordinator changes it to "OpenAI API" (specs/005-assistant/delivery/log.md, ruling 3; the
     exact line is in specs/005-assistant/delivery/prd-change.md). The Word copy,
     PeopleHub-PRD.docx, is left for the owner.
- Deferred TODOs: none
- Approval: the owner decided the AI service on 2026-12-04 (specs/005-assistant/delivery/log.md,
  owner line of 2026-12-04 23:1x). This amendment was ruled by the coordinator under the owner's
  delegated authority (same log, line dated 2026-12-05 01:0x). Not committed yet.

Earlier report (1.0.1)
- Version change: 1.0.0 → 1.0.1 (PATCH: wording of the release gate; no principle changed)
- Modified principles: none
- Modified sections: Development Workflow & Quality Gates
  - Gates: "A release merges into `main` when the phase's exit criteria pass on the live URL" could
    not be met, because Render deploys only `main`. It is now an order of four steps: checks on the
    release branch, merge into `main`, exit criteria on the live URL, then the tag. A failure is
    fixed with `hotfix/*` before tagging.
  - Branches: "every merge into it gets a tag" now reads "every release on it gets a tag once its
    checks pass", to agree with the gate.
- Added sections: none
- Removed sections: none
- Templates and guidance:
  ✅ .specify/templates/plan-template.md, spec-template.md, tasks-template.md (no change: none
     of them states the release gate)
  ✅ AGENTS.md (no change: "ships as release/X.Y.0, merged into main and develop, tagged vX.Y.0"
     still agrees)
  ✅ specs/001-foundation/plan.md (Open Points 1 marked resolved by this version)
  ✅ specs/001-foundation/tasks.md ("Owner decisions": release gate marked resolved)
- Deferred TODOs: none
- Approval: decided by the coordinator under the owner's delegated authority
  (specs/001-foundation/delivery/log.md, 2026-12-04 01:30). Not committed yet; the owner sees it
  in the phase summary.

Earlier report (1.0.0)
- Version change: template (unversioned) → 1.0.0 (first ratification)
- Principles (template slots 1–5 filled, 6–9 added):
  I. Spec-Driven Development (NON-NEGOTIABLE)
  II. Server-Enforced Permissions (NON-NEGOTIABLE)
  III. Test-First Business Rules (NON-NEGOTIABLE)
  IV. Data Integrity by Design
  V. Every Change Is Audited
  VI. Rules as Data
  VII. Grounded, Read-Only AI
  VIII. Plain Language, Usable Screens
  IX. Ship Whole Phases
- Added sections: Technology & Data Constraints; Development Workflow & Quality Gates
- Removed sections: none
- Templates and guidance:
  ✅ .specify/templates/tasks-template.md (rule and permission tests mandatory; review tasks added)
  ✅ .specify/templates/plan-template.md (no change: its gates come from this file)
  ✅ .specify/templates/spec-template.md (no change: already fits)
  ✅ .specify/templates/commands/*.md (not present in this install; nothing to check)
  ✅ AGENTS.md (runtime rules for every agent; reviewed against this file)
  ✅ CLAUDE.md (imports AGENTS.md)
  ✅ .claude/skills/speckit-plan/SKILL.md, .claude/skills/speckit-tasks/SKILL.md (model: fable)
- Deferred TODOs: none
- Source: PeopleHub PRD v1.0 (3 Dec 2026). "§" below means a PRD section.
-->

# PeopleHub Constitution

PeopleHub is an HR system for companies with 50 to 500 staff. It covers employee records, leave,
onboarding, a dashboard with an activity log, and an HR assistant. These rules bind every person and
every agent that works on it.

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)

- Every change MUST follow these steps in order: `/speckit-specify` → `/speckit-clarify` (when the
  spec has gaps) → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
- Nobody writes app code without an approved spec, plan and task list in `specs/NNN-*`.
- Every spec MUST name the PRD requirement IDs it covers (ER-, LV-, OB-, DA-, AI-).
- To change behaviour, update the spec first. Then update the plan, the tasks and the code.
- This applies to every agent and subagent. Small changes get no exception.

*Why:* the PRD is our contract with the client. Specs tie every line of code back to it.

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
- Write each rule's unit tests first. Run them and see them fail. Then write the code.
- Tests MUST cover both sides of every boundary: weekends, holidays, half days, zero working days,
  an exact balance, self-approval, and an employee with no manager.

*Why:* leave maths is where bugs cost money and reach payroll (§6, §9).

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
- Every answer MUST name its source. If the sources lack the answer, the assistant says so and
  points to HR.
- The assistant MUST NOT see other employees' data. It MUST NOT create, approve or cancel anything.
- The AI key stays on the server. If the AI is slow or down, the rest of the app MUST still work.

*Why:* a wrong answer about leave hurts trust. Grounded answers and no actions keep the risk small
(AI-1 to AI-4).

### VIII. Plain Language, Usable Screens

- Specs, screen text, errors, empty states and docs MUST follow the `plain-language` skill: short
  sentences, everyday words, the user's own terms. Buttons are verbs.
- Every data screen MUST have a loading, empty, error and "no results" state.
- Every screen MUST meet WCAG 2.2 AA (the web accessibility standard). It MUST pass a
  `better-interface` review before its feature merges.
- Build UI with Astryx components. Add no custom styling where Astryx has a component.

*Why:* three kinds of users, with no training, must finish fast. A manager approves in under
30 seconds; HR finds anyone in under 10 (§2).

### IX. Ship Whole Phases

- Run the five phases in PRD §7 in order. Each one ends in a release on the live URL.
- If time runs short, drop a later phase whole. Never ship a phase half-built.
- Scope is the MVP in PRD §3 and §4. Anything marked out of scope needs a PRD or constitution change
  first.
- Never store salary or government ID numbers.

*Why:* there is always a working product to show, and phases 1 to 3 alone are usable (§7).

## Technology & Data Constraints

- **App:** Next.js App Router with TypeScript in strict mode. One deployable app, no separate
  backend.
- **UI:** Astryx design system.
- **Data:** Supabase Postgres, reached only from server code. Nine tables: departments, employees,
  leave_types, leave_allocations, leave_requests, holidays, onboarding_tasks, activity_log,
  policy_documents. A plan MAY add a table only with a reason in its Complexity Tracking table.
- **Schema changes:** versioned Supabase CLI migrations from day one, plus a seed with the demo users
  and sample data. Never change the live schema by hand.
- **Hosting:** Render deploys the `main` branch.
- **AI:** OpenAI API with tool use, called only from the server.
- **Sign-in:** a demo page that lists seeded users by role. Sample data only, never real people.
- **Speed:** every page loads in under 2 seconds with 500 employees.

## Development Workflow & Quality Gates

**Models.** Planning (`/speckit-plan`) and task creation (`/speckit-tasks`) MUST run on Claude Fable
(`claude-fable-5-2`). An agent on another model runs them in a Fable subagent.

**Branches (Gitflow).**

- `main` is production. Render deploys it, and every release on it gets a `vX.Y.Z` tag once its
  checks pass (see Gates).
- `develop` collects finished features.
- Each spec gets a branch `feature/NNN-short-name`, cut from `develop`. It merges back into `develop`
  with `--no-ff` once its gates pass.
- Each PRD phase ships as `release/X.Y.0`. It merges into `main` and `develop` and gets a tag:
  phases 1 to 4 are v0.1.0 to v0.4.0, and phase 5 is v1.0.0.
- Urgent fixes use `hotfix/short-name`, cut from `main` and merged into `main` and `develop`.
- Nobody commits directly to `main` or `develop`.

**Skills by stage.**

| Stage | Skills |
|---|---|
| Specs, docs, screen text | `plain-language` |
| Screens | `better-interface` (accessibility, layout, type, colour, UI polish, wording) |
| HR dashboard numbers | `dataviz` |
| HR assistant | none: plain HTTP to the OpenAI API, as the feature's contract says |
| Before a release | `code-review`, `security-review` (permissions), `simplify`, `run` + a browser walkthrough per role |

**Gates.**

- Every plan's Constitution Check MUST cover principles I to IX. Record any breach in the plan's
  Complexity Tracking table, with a reason.
- A feature merges into `develop` when its tests and build pass, its UI review is done, and it meets
  its acceptance criteria.
- Render deploys only `main`, so a release reaches the live URL in this order:
  1. The release branch's production build and checks pass, against the project's one database.
  2. The release merges into `main`, and Render deploys it.
  3. The phase's exit criteria in PRD §7 are checked on the live URL.
  4. The `vX.Y.0` tag goes on only when they pass. If one fails, fix it with a `hotfix/*` branch
     and check again before tagging.
- v1.0.0 ships when PRD §9 passes: every acceptance criterion on the live URL, every role checked by
  signing in as it, and all rule tests green.
- The owner reviews every change. Agents commit only when the owner asks.

## Governance

- This constitution overrides every other practice, guide or habit in this repository.
- Change it only through `/speckit-constitution`. Each change updates the Sync Impact Report and the
  version, and the owner approves it.
- Versions follow semver. MAJOR: remove or redefine a principle. MINOR: add a principle or section,
  or expand one materially. PATCH: wording only.
- Every plan review checks compliance through its Constitution Check.
- `AGENTS.md` holds runtime guidance for agents, and `CLAUDE.md` imports it. Neither may contradict
  this file.

**Version**: 1.1.0 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-04
