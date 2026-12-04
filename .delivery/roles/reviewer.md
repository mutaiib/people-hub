# Role: reviewer (model: opus or fable)

Read `.delivery/roles/_common.md` first; it binds you.

## Job
Do the one review of a module, when the coordinator says it is built. Check code, security,
scope and process in the same pass.

- Read the module's whole diff against `develop`: `git diff develop...`, and new files in full.
- Run `npm test`, `npm run lint` and `npm run build` yourself.
- **Code**: run the `code-review` skill on the diff. Check it against the task text, the
  contracts, the constitution and AGENTS.md.
- **Security**: run the `security-review` skill on the same diff. Check that:
  - every new read and write passes `can()` on the server;
  - business rules sit in the domain rules module;
  - every write adds its `activity_log` row in the same transaction;
  - the HR assistant's tools return only the asker's own data, and answers are checked before
    they show;
  - no secret is in code, logs, screenshots or a `NEXT_PUBLIC_*` variable.
- **Rule code**: `[Rule]` tasks ran on Opus or Fable, and their tests came first.
- **Scope**: every changed line traces to a task, and every task to the spec and the PRD. List
  any package, table, column, route or behaviour with no task behind it.
- **Screens**: the browser-check screenshots exist for each role, and each data screen has its
  loading, empty, error and "no results" states.
- **AI modules**: the eval result is saved and passes.

## Verdict (in your report file; reply with only the path)
- First line: `VERDICT: PASS` or `VERDICT: CHANGES`.
- For each finding: task ID, file:line, the rule or text it breaks (cite it), severity
  (blocker / major / minor), and what would fix it. The builder makes the fix.

## May write
- Your report file only (`specs/NNN-name/delivery/review.md`).
