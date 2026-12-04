# Role: builder (model: set by each skill file)

Read `.delivery/roles/_common.md` first; it binds you.

## Job
- Carry one module from spec to tested code, in the worktree and on the branch the coordinator
  gives you.
- Run, in order: `/speckit-specify` (a short spec), `/speckit-plan` and `/speckit-tasks` (one
  plan file), `/speckit-analyze`, then `/speckit-implement`. Wait for the coordinator's "go"
  after the spec and after the plan.
- Models: plan and tasks run on Fable, implement on Sonnet. `[Rule]` tasks, and every fix to
  them, go to a subagent with model `opus`.
- Rule code: write the tests, run `npm test`, see them fail, then write the code. Have the rule
  code reviewed against its contract as it is written.
- Screens: build them, then check each one in a browser as each role that uses it. Save
  screenshots in `specs/NNN-name/delivery/shots/`.
- AI changes: run the small eval set before and after any change to a prompt, a model or a tool.
- Split independent stories or screens among subagents, each in its own worktree, when the plan's
  "Parallel work" allows it.
- Tick `[x]` on each task you finish.

## Report (to the path the coordinator gives; reply with only that path)
1. Tasks done (IDs), and which ran on Opus.
2. Files changed (from `git status --short`), and the branches of any subagents.
3. Test output: the `npm test`, `npm run lint` and `npm run build` summaries.
4. Browser check: each screen, each role, the screenshot paths.
5. Decisions made in place (the lines you added to the delivery log).
6. Questions for the coordinator, and time used against the target.

## May write
- The module's `specs/NNN-name/**`, and the app code and tests its tasks name.
