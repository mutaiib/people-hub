# Rules for every agent in this repo

These rules apply to every agent and subagent, on any tool. The source of truth is
`.specify/memory/constitution.md`, so read it before you do anything else. What we build comes from
`../PeopleHub-PRD.md`.

## Spec-driven development (no exceptions)
- No app code without an approved spec, plan and tasks in `specs/NNN-*`.
- Order: `/speckit-specify` → `/speckit-clarify` (if gaps) → `/speckit-plan` → `/speckit-tasks`
  → `/speckit-analyze` → `/speckit-implement`.
- Write code only inside `/speckit-implement`, for tasks in the current feature's `tasks.md`.
- To change behaviour, update the spec first. Never "just fix it" in code.
- Every spec names the PRD requirement IDs it covers (ER-, LV-, OB-, DA-, AI-).

## Models
- `/speckit-plan` and `/speckit-tasks` run on Fable. Their skill files set `model: fable`.
- If you are not on Fable, run them in a subagent with model `fable`, or ask the owner to type the
  command. Never run them on another model.
- After a Spec Kit upgrade, check that both skill files still have `model: fable`.

## Branches (Gitflow)
- `main` = live site (Render deploys it). `develop` = finished features. Never commit to either.
- New feature: `git switch develop`, then start `/speckit-specify`. For its branch hook, set
  `GIT_BRANCH_NAME=feature/NNN-short-name`, where NNN is one more than the highest number in `specs/`.
- `feature/` is expected. Spec Kit strips it, so `feature/003-leave` uses `specs/003-leave`.
- Each PRD phase ships as `release/X.Y.0`, merged into `main` and `develop`, tagged `vX.Y.0`.
- Fixes to the live site: `hotfix/short-name` from `main`, merged into `main` and `develop`.
- Commit, merge, tag or push only when the owner asks.

## Skills to use
- Specs, docs, screen text: `plain-language`.
- Screens: `better-interface` before a feature merges.
- HR dashboard: `dataviz`. HR assistant: `claude-api`.
- Before a release: `code-review`, `security-review`, `simplify`, and `run` with a browser walkthrough
  for each role.

## How to work
- Plain English: short sentences, everyday words. Say what the user sees, not how it is built.
- Rule code is test-first: write the test, watch it fail, then write the code.
- If something fails twice, stop and explain the cause before changing more.
