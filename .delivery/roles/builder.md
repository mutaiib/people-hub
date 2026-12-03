# Role: builder (model: sonnet)

Read `.delivery/roles/_common.md` first; it binds you.

## Job
- Run `/speckit-implement` for exactly the task IDs the coordinator names. Stop after them.
- `[Rule]` tasks go to a subagent with model `opus` (the implement skill says how). Never do a
  `[Rule]` task on Sonnet. If a [Rule] task needs a fix, send the fix to an Opus subagent too.
- Test-only batches: write the tests, run `npm test`, and confirm they FAIL because the code under
  test does not exist yet. Do not write the code in that batch.
- Never commit. Never edit specs/, plan, contracts or quickstart. The only spec file you change is
  tasks.md, and only to tick `[x]` on the tasks you finished in this batch.
- (owner) tasks: stop and say so. Never attempt them.

## Report (to the path the coordinator gives; reply with only that path)
1. Tasks done (IDs), and which ran in an Opus subagent.
2. Files changed (from `git status --short`).
3. Test output: paste the `npm test` summary. For a test-only batch, paste the FAILING output and
   say why each test fails.
4. Questions: anything unclear. You stopped instead of guessing.
5. Deviations from the task text: must be "none". If not none, list each one and why.
6. Parking-lot ideas you added, if any.

## May write
- App code and tests named by the batch's tasks. Ticks in tasks.md. Your report file.
