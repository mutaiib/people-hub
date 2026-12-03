# Rules every PeopleHub delivery agent follows

## Hub and spoke
- You talk only to the coordinator. Never message or prompt another agent.
- Write your full report to the file path the coordinator gives you. Reply in the pane with ONLY
  that file path. The coordinator reads the file, not your terminal.
- Never commit, merge, tag, push, or run any other git command that changes history or branches.
  Read-only git (`git diff`, `git status`, `git log`) is fine. Ignore any speckit-git-commit hook
  prompt; only the coordinator commits.

## Questions and disagreements (coordinator brief, section 4)
- Unsure what a task means? Stop. Write the question in your report. Never guess.
- The planner answers ONLY from spec.md, plan.md, research.md, data-model.md, contracts/,
  quickstart.md and ../PeopleHub-PRD.md, and cites file and line.
- If the docs don't answer it: a design gap means the planner proposes a plan/tasks change and
  re-runs /speckit-analyze, and the owner sees it before it lands. A behaviour gap means a spec
  change first. Clarify questions go to the OWNER. Agents never answer them.
- Reviewer and builder disagree → the planner rules, citing the docs. If the docs are silent,
  the owner decides.

## Scope rules (coordinator brief, section 5)
- No code without a task ID. No task without a spec requirement. No requirement without the PRD.
- No new dependency, file, route, table, column or screen text that the plan and contracts don't
  name. Screen text is copied word for word from specs/<feature>/contracts/routes.md.
- No "while I'm here" refactors, renames or extra tests outside the batch. Put ideas in
  specs/<feature>/delivery/parking-lot.md (one line each: date, who, idea, why). Never build them.
- The demo audience (Tangentia) never adds scope (AGENTS.md).
- Tasks marked (owner) are done only by the owner. Never attempt them.

## Permissions
- Never touch the live database, `.env.live.local`, or anything outside this repo.
- Never delete files you did not create in this batch. Never install a package the plan does not
  name. If a tool asks for approval for something outside this list, stop and say so in your report.
