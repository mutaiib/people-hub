# Rules for every agent in this repo

These rules apply to every agent and subagent, on any tool. The source of truth is
`.specify/memory/constitution.md`, so read it before you do anything else. What we build comes from
`../PeopleHub-PRD.md`.

## Spec-driven development (no exceptions)
- A module is one part of the PRD that ships on its own. It has one folder, `specs/NNN-name`.
- Each module has one short spec (`spec.md`, about two pages): user stories, acceptance checks,
  rules, and the PRD requirement IDs it covers (ER-, LV-, OB-, DA-, AI-).
- Each module has one plan file (`plan.md`). It holds the plan and the task list.
- Add a `contracts/` file only for rule code and for AI tools.
- Order: `/speckit-specify` → `/speckit-clarify` (only for a question the owner must answer) →
  `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
- Write app code only inside `/speckit-implement`, for tasks in the current module's plan file.
- Change the spec first when a change alters what users see or what a rule allows.

## Scope comes from the PRD only
- Every requirement, screen, integration and task traces to the PRD.
- Add a PRD change in red, with its date and its reason. Leave the original text as it is.
- The audience for the demo (Tangentia) never adds scope. An idea that comes from the audience
  needs a PRD change first.
- Use audience research only in the pitch, the demo script and the README.
- Screen text uses the HR users' own words, never the audience's product names or sales terms.

## How a module is delivered
1. **Module 0 first.** The foundations module settles the stack, the database client settings
   (pooler mode, prepared statements, pipelining, timeouts), the deploy to the real host, the
   theme and layout system, sign-in and the permission check. Prove the database settings with a
   stress test. Measure page speed on the real host. Later modules build on these.
2. **One agent carries a module** from spec to tested code. Keep hand-offs few.
3. **Parallel by default.** Independent modules and screens go to separate agents, each in its own
   git worktree. The coordinator merges.
4. **Tests first for rule code only.** Write the test, watch it fail, then write the code. Screens
   get a browser check as each role, with screenshots.
5. **Decide small questions in place.** The builder or the coordinator decides, writes one line in
   the commit message and one in the module's delivery log, and goes on.
6. **One review per module.** One reviewer checks code and security together, on Opus or Fable.
   Rule code is also reviewed as it is written.
7. **Ship each module live.** Release branch, deploy, one scripted live check per role, tag. Save
   screenshots and a short video for each module.
8. **Time-box and report.** Each module has a target time in its plan. The coordinator reports
   progress and a revised time every hour.
9. **Keep a delivery log** for each module: `specs/NNN-name/delivery/log.md`. It holds decisions
   (date, who, the choice, why), hourly reports and check results.

## Security and data (keep in every module)
- Every request passes one server-side permission check, `can(user, action, target)`
  (Principle II). The screen hides only what the server would refuse.
- Business rules live in the domain rules module, as pure functions (Principle III).
- A write and its `activity_log` row happen in one transaction. So do an approval and its balance
  check (Principles IV and V).
- The HR assistant sees only what its tools return for the person asking (Principle VII).

## Secrets
- Never print a secret or copy one into a transcript, a report or a commit.
- Pass secret values through shell variables.
- Mask page snapshots and screenshots that show a secret.
- Keep keys in `.env.local` (file mode 600) and in the host's settings. Keep them on the server:
  no key in browser code or in a `NEXT_PUBLIC_*` variable.

## AI features
- Rules live in code and tools, not in the prompt. The server works out dates, numbers and who
  can see what. The server checks each answer before it shows.
- Run the small eval set before any change to a prompt, a model or a tool: about 12 cases, one
  run, covering every kind of question and every safety category.
- Run the full eval set (`npm run eval`) before a release whose model, prompt or tools changed.
- The HR assistant calls the OpenAI API (Chat Completions) over plain HTTP with `fetch`, as
  `specs/005-assistant/contracts/assistant.md` says. Use no skill and no AI package for it. The
  `claude-api` skill is for other work.

## Models
- A strong model (Fable or Opus) plans and writes rule code. A fast model (Sonnet) builds screens
  and other ordinary tasks.
- `/speckit-plan` and `/speckit-tasks` run on Fable. Their skill files set `model: fable`.
- If you are not on Fable, run them in a subagent with model `fable`, or ask the owner to type the
  command.
- `/speckit-implement` runs on Sonnet. Its skill file sets `model: sonnet`.
- Tasks tagged `[Rule]` run on Opus or Fable. Implement hands each one to a subagent with model
  `opus`.
- A task is `[Rule]` if it writes or changes any of these, or their tests:
  - `can()` and the server-side guard every request passes through (Principle II).
  - How the server knows who is signed in (the demo session).
  - The domain rules module: working days, half days, overlaps, balances, reporting loops, exit
    rules, onboarding completion (Principle III).
  - Writes that must happen in one transaction: approval with its balance check, and the
    activity log row (Principles IV and V).
  - The HR assistant's tools, what data they can reach, and the checks on its answers
    (Principle VII).
- Write code on Sonnet, Opus or Fable only.
- `code-review` and `security-review` run on Opus or Fable, and on a model at least as strong as
  the one that wrote the code.
- After a Spec Kit upgrade, check the skill files: plan and tasks have `model: fable`; implement
  has `model: sonnet`, its `[Rule]` step and its parallel step; tasks has its `[Rule]` tag;
  analyze has its `[Rule]` check; specify writes the short spec.

## Clarify questions
- Ask the owner only what the owner must decide: scope, what users see, what a rule allows.
- Every `/speckit-clarify` question explains itself before it asks: where it comes from, what's
  unclear, why it matters, and what each answer changes. The format is in
  `.claude/skills/speckit-clarify/SKILL.md`, step 4.
- A Spec Kit upgrade overwrites that file. Check the format is still there afterwards.

## Branches (Gitflow)
- `main` = live site (Render deploys it). `develop` = finished modules. Never commit to either.
- New module: `git switch develop`, then start `/speckit-specify`. For its branch hook, set
  `GIT_BRANCH_NAME=feature/NNN-short-name`, where NNN is one more than the highest number in `specs/`.
- `feature/` is expected. Spec Kit strips it, so `feature/003-leave` uses `specs/003-leave`.
- Each module's branch lives in its own worktree. When several agents share a module, each takes
  a branch `feature/NNN-short-name-part`, cut from the module's branch, in its own worktree.
- Each module ships as `release/X.Y.0`, merged into `main` and `develop`, tagged `vX.Y.0` once
  its live checks pass.
- Fixes to the live site: `hotfix/short-name` from `main`, merged into `main` and `develop`.
- The coordinator commits on feature branches and merges builders' branches into them. Builders
  and reviewers leave git history alone.
- Merge into `develop` or `main`, tag or push only when the owner asks.

## Skills to use
- Specs, docs, screen text: `plain-language`.
- Screens: `better-interface` before a module merges.
- HR dashboard: `dataviz`.
- HR assistant: no skill (see "AI features").
- Once per module, before its release: `code-review` and `security-review` together, `simplify`,
  and `run` with a browser check for each role.

## How to work
- Plain English: short sentences, everyday words. Say what the user sees, not how it is built.
- Phrase every rule as what to do.
- If something fails twice, stop and explain the cause before changing more.
