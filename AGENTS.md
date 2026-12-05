# Rules for every agent in this repo

These rules apply to every agent and subagent, on any tool. Read the constitution first:
`.specify/memory/constitution.md`. It holds the principles, the delivery steps, the branch rules,
the skills for each stage and the review gates. This file adds only what an agent needs to apply
them, and does not repeat them. What we build comes from `../PeopleHub-PRD.md`.

## Spec-driven development (Principle I)
- Follow the order in Principle I: `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
- Write app code only inside `/speckit-implement`, for tasks in the current module's plan file.
- Change the spec first when a change alters what users see or what a rule allows.
- Write each decision the app relies on into the module's spec or plan. The delivery log is not
  the record.

## Scope (Principle IX)
- The audience for the demo never adds scope. An idea that comes from the audience needs a PRD
  change first.
- Use audience research only in the pitch, the demo script and the README.
- Screen text uses the HR users' own words, never the audience's product names or sales terms.

## Delivery (Principle X)
- Decide small questions in place: one line in the commit message, one in the module's delivery
  log, then go on.
- Keep the delivery log at `specs/NNN-name/delivery/log.md`. Keep the module's screenshots,
  videos, QA notes and reviews in the same folder. They stay on disk and are never committed: git
  ignores `specs/*/delivery/` and `.delivery/`.
- Link to a delivery file only from another local note. A spec, plan, contract or the README
  never points to one.

## Security and data
- Principles II, IV, V and VII hold the rules: one server-side check, `can(user, action, target)`,
  for every request; a write and its `activity_log` row in one transaction; an approval and its
  balance check in one transaction; the HR assistant sees only what its tools return for the
  person asking.
- Secrets: follow the secrets rule in Principle X. Keep keys on the server, never in browser code
  or in a `NEXT_PUBLIC_*` variable (Principle II).

## HR assistant
- The HR assistant calls the OpenAI API (Chat Completions) over plain HTTP with `fetch`, as
  `specs/005-assistant/contracts/assistant.md` says. Use no skill and no AI package for it. The
  `claude-api` skill is for other work.
- Run `npm run eval:smoke` (the small set) before any change to a prompt, a model or a tool. Run
  `npm run eval` (the release gate, 38 cases) before a release whose prompt or tools changed, and
  `npm run eval:full` (all 77 cases) before a release with a new model.

## Models
- Principle III lists the rule code. Tag a task `[Rule]` if it writes or changes rule code or its
  tests.
- `/speckit-plan` and `/speckit-tasks` run on Fable. Their skill files set `model: fable`. If you
  are not on Fable, run them in a subagent with model `fable`, or ask the owner to type the
  command.
- `/speckit-implement` runs on Sonnet. Its skill file sets `model: sonnet`. It hands each `[Rule]`
  task to a subagent with model `opus`.
- Write code on Sonnet, Opus or Fable only.
- Run `code-review` and `security-review` on Opus or Fable, and on a model at least as strong as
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

## Branches
- Follow the Gitflow rules in the constitution ("Branches").
- New module: `git switch develop`, then start `/speckit-specify`. For its branch hook, set
  `GIT_BRANCH_NAME=feature/NNN-short-name`, where NNN is one more than the highest number in
  `specs/`.
- `feature/` is expected. Spec Kit strips it, so `feature/003-leave` uses `specs/003-leave`.

## How to work
- Write in plain English: short sentences, everyday words. Say what the user sees, not how it is
  built.
- Phrase every rule as what to do.
- If something fails twice, stop and explain the cause before changing more.
