# Report: the MVP delivery process

Brief: `.delivery/briefs/mvp-process-brief.md`. Branch: `chore/mvp-process`. Nothing is committed.
Only docs and process files changed. No app code, script or config changed.

## Constitution

- **New version: 2.0.0** (was 1.1.0). Ratified 2026-12-03, last amended 2026-12-05.
- **Why MAJOR:** Principles I and IX change meaning, and Principle X is new.
- Amended with `/speckit-constitution`. Its Sync Impact Report is at the top of the file.

| Principle | Change |
|---|---|
| I. Spec-Driven Development | One short spec and one plan file per module. Small questions are decided in place. The spec changes when what users see or what a rule allows changes. |
| II. Server-Enforced Permissions | Unchanged |
| III. Test-First Business Rules | Names the full list of rule code. Screens get a browser check with screenshots. |
| IV. Data Integrity by Design | Unchanged |
| V. Every Change Is Audited | Unchanged |
| VI. Rules as Data | Unchanged |
| VII. Grounded, Read-Only AI | Adds: rules live in code and tools; the server works out dates, numbers and who can see what; answers are checked before they show. |
| VIII. Plain Language, Usable Screens | Unchanged |
| IX. Ship Whole Modules (was "Ship Whole Phases") | Module 0 first; each module ships live; PRD changes go in red with a date and a reason. |
| X. Delivery (new) | Foundations first, parallel work, few hand-offs, one review per module, evals, live release, time-box, delivery log, secrets. |

Every Gitflow rule is kept. The release gate (build, merge, live check, tag) is kept.

## Files changed

| File | What changed |
|---|---|
| `.specify/memory/constitution.md` | Version 2.0.0, as above. New Sync Impact Report. |
| `.specify/templates/spec-template.md` | Short module spec: PRD IDs, stories, acceptance checks, rules. About two pages. |
| `.specify/templates/plan-template.md` | One file for plan and tasks. Constitution Check covers I to X. Sections for decisions, data changes, files, contracts, checks, parallel work, target time. |
| `.specify/templates/tasks-template.md` | Now the shape of the plan's `## Tasks` section. `[Rule]` tag kept. |
| `.claude/skills/speckit-specify/SKILL.md` | Writes the short spec. Small questions become assumptions; at most 3 go to the owner. |
| `.claude/skills/speckit-plan/SKILL.md` | Fills one plan file. Contracts only for rule code and AI tools. `model: fable` kept. |
| `.claude/skills/speckit-tasks/SKILL.md` | Writes the task list into `plan.md`. `[Rule]` tag kept, now also covers the assistant's answer checks. `model: fable` kept. |
| `.claude/skills/speckit-implement/SKILL.md` | One agent carries the module. Parallel subagents in worktrees. `[Rule]` tasks on Opus or Fable. Small decisions logged in place. `model: sonnet` kept. |
| `.claude/skills/speckit-analyze/SKILL.md` | One short read-only check of spec and plan file. `[Rule]` check kept; checks for evals, review, release and browser-check tasks added. |
| `AGENTS.md` | Process sections rewritten to match. Security, data, scope, secrets, models, clarify and Gitflow rules kept. |
| `CLAUDE.md` | One paragraph: where the process is, and the current plan. |
| `README.md` | Last section is now "How this was built" and describes the process. |
| `.delivery/roles/_common.md` | Rewritten for modules, worktrees, in-place decisions and secrets. |
| `.delivery/roles/planner.md` | Plans Module 0 and the map of modules. |
| `.delivery/roles/builder.md` | Carries one module from spec to tested code. |
| `.delivery/roles/reviewer.md` | One review per module: code, security, scope and process together. |
| `.delivery/roles/auditor.md` | Deleted. Its checks are in `reviewer.md`. |
| `.delivery/briefs/mvp-process-report.md` | This report (new). |

## Model lines in the skill files

| Skill file | Model line | Valid |
|---|---|---|
| `speckit-plan` | `model: fable` | Yes |
| `speckit-tasks` | `model: fable` | Yes |
| `speckit-implement` | `model: sonnet` | Yes |
| `speckit-specify`, `speckit-analyze` | none (they use the session's model) | Yes |

All five files still have valid frontmatter. The other Spec Kit skill files are untouched.

## Decisions I made in place (please check)

1. **Who commits.** The coordinator commits on feature branches and merges builders' branches
   into them. Merging into `develop` or `main`, tagging and pushing still need the owner to ask.
   The old line said every commit needs the owner to ask. Parallel worktrees need commits to
   merge, so I gave feature-branch commits to the coordinator.
2. **One file for plan and tasks.** It is `plan.md`, with the task list in its `## Tasks`
   section. The Spec Kit shell scripts are unchanged. Implement and analyze now call
   `check-prerequisites.sh --json` without `--require-tasks` and look for the section themselves.
3. **Modules 001 to 005** keep their separate `tasks.md`. Implement and analyze read that file
   when a module has one.
4. **Decision log = delivery log.** Both are `specs/NNN-name/delivery/log.md`.
5. **Branches for split work:** `feature/NNN-short-name-part`, cut from the module's branch.
6. **Version numbers.** Each module ships as `release/X.Y.0`. The existing mapping for PRD
   phases is kept; a later module takes the next minor version.
7. **Sync Impact Report.** The file now holds only the 2.0.0 report. The reports for 1.0.0 to
   1.1.0 are in git history. Say if you want them back in the file.
8. **Amendment date** is 2026-12-05, the date on the brief. The machine clock read 2026-12-04.
9. **Spec approval.** The coordinator approves a spec and plan for the owner. Scope questions
   and rule questions still go to the owner.

## Not done

- The `before_constitution` hook (`speckit-git-initialize`) and the `after_constitution` commit
  hook were not run. The repo exists, and the brief says not to commit.
- `speckit-clarify` and `speckit-checklist` are unchanged. The brief does not name them.
- Nothing was run to test the edited skills on a new module.
- `../PeopleHub-PRD.md` is unchanged.
