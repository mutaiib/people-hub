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

## Scope comes from the PRD only
- The audience for the demo (Tangentia) never adds scope. No requirement, screen, integration or
  task may give "the audience would like it" as its reason. Such ideas need a PRD change first.
- Audience research is used only in the pitch, the demo script and the README (PRD phase 5).
- Screen text uses the HR users' own words, never the audience's product names or sales terms.

## Models
- `/speckit-plan` and `/speckit-tasks` run on Fable. Their skill files set `model: fable`.
- If you are not on Fable, run them in a subagent with model `fable`, or ask the owner to type the
  command. Never run them on another model.
- `/speckit-implement` runs on Sonnet. Its skill file sets `model: sonnet`. The plan and tasks are
  detailed enough that most tasks are just following instructions.
- Tasks tagged `[Rule]` in `tasks.md` run on Opus. Implement hands each one to a subagent with
  model `opus`. Never do a `[Rule]` task on Sonnet or Haiku.
- A task is `[Rule]` if it writes or changes any of these, or their tests:
  - `can()` and the server-side guard every request passes through (Principle II).
  - How the server knows who is signed in (the demo session).
  - The domain rules module: working days, half days, overlaps, balances, reporting loops, exit
    rules, onboarding completion (Principle III).
  - Writes that must happen in one transaction: approval with its balance check, and the
    activity log row (Principles IV and V).
  - The HR assistant's tools and what data they can reach (Principle VII).
- Don't use Haiku to write code in this repo.
- `code-review` and `security-review` run on Opus or Fable, never on a weaker model than the one
  that wrote the code.
- After a Spec Kit upgrade, check that the plan and tasks skill files still have `model: fable`,
  and implement still has `model: sonnet` and its `[Rule]` step. Also check that tasks still has
  its `[Rule]` tag and analyze still has its `[Rule]` check.

## Clarify questions
- Every `/speckit-clarify` question explains itself before it asks: where it comes from, what's
  unclear, why it matters, and what each answer changes. The format is in
  `.claude/skills/speckit-clarify/SKILL.md`, step 4.
- A Spec Kit upgrade overwrites that file. Check the format is still there afterwards.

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
- HR dashboard: `dataviz`.
- HR assistant: no skill. It calls the OpenAI API (Chat Completions) over plain HTTP with `fetch`,
  as `specs/005-assistant/contracts/assistant.md` says. Do not use the `claude-api` skill for it,
  and do not add an AI package.
- Before a release: `code-review`, `security-review`, `simplify`, and `run` with a browser walkthrough
  for each role.

## How to work
- Plain English: short sentences, everyday words. Say what the user sees, not how it is built.
- Rule code is test-first: write the test, watch it fail, then write the code.
- If something fails twice, stop and explain the cause before changing more.
