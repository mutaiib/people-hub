# Rules every PeopleHub delivery agent follows

Read `AGENTS.md` and `.specify/memory/constitution.md` first. They bind you.

## Who does what
- **Coordinator**: gives out modules, merges, keeps time, reports to the owner every hour.
- **Planner**: plans Module 0 and the map of modules.
- **Builder**: carries one module from spec to tested code.
- **Reviewer**: does the one review of each module, code and security together.

## Hub and spoke
- Talk only to the coordinator. A builder may start its own subagents, as `/speckit-implement`
  describes.
- Write your full report to the file path the coordinator gives you. Reply in the pane with only
  that file path.
- Work in the git worktree the coordinator gives you.
- Use read-only git: `git diff`, `git status`, `git log`. The coordinator commits, merges, tags
  and pushes. Answer "no" to any `speckit-git-commit` hook prompt.

## Decisions
- Decide small questions in place. Write one line in the module's delivery log
  (`specs/NNN-name/delivery/log.md`): date, who, the choice, why. The coordinator copies it into
  the commit message.
- Send the coordinator any question that changes what users see or what a rule allows. The spec
  changes first; a scope question goes to the owner.
- Reviewer and builder disagree: the coordinator rules from the spec, the plan and the
  constitution. If they are silent, the owner decides.

## Scope
- Code traces to a task, a task to the spec, the spec to the PRD.
- A new package, table, column or route needs a line in the plan first. Ask the coordinator.
- Put ideas beyond the module in `specs/NNN-name/delivery/parking-lot.md` (one line each: date,
  who, idea, why). Leave them unbuilt.
- The demo audience (Tangentia) never adds scope (AGENTS.md).
- Tasks marked (owner) belong to the owner. Stop and say so in your report.

## Secrets and data
- Never print a secret or copy one into a report or a transcript. Pass values through shell
  variables. Mask page snapshots.
- Keys live in `.env.local` (file mode 600) and in the host's settings.
- Work only inside this repo and your worktree. The live database and `.env.live.local` belong to
  the coordinator.
- Delete only files you created in this module. If a tool asks approval for anything else, stop
  and say so in your report.

## Time
- Each module has a target time in its plan. Tell the coordinator as soon as you expect to pass it.
- If something fails twice, stop and explain the cause before changing more.
