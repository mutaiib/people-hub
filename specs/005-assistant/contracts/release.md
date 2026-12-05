# Contract: Release work (Phase 5)

The three pieces of release work PRD §7 names for phase 5, besides the README
(`contracts/readme.md`): the permission review, the testing, and the release checklist. Spec
FR-039 to FR-052.

## 1. The permission review

**Who**: one reviewer on Opus or Fable, with the `security-review` skill. Never a weaker model
than the one that wrote the code (AGENTS.md).
**Over**: all code from phases 1 to 5 on the branch, not only this phase's diff.
**Written to**: the module's local delivery notes, kept on disk and not
committed. Its result is in the plan's Decisions.

### What it checks

Each line gets "pass" or a finding. The reviewer may add lines; none may be dropped.

**The one check (Principle II; PRD §5)**

1. Every `page.tsx`, `route.ts` and `actions.ts` under `app/` calls `authorize(` or
   `requireUser(` before it reads or writes (`tests/guard-coverage.test.ts` is green, and each
   file is read by eye).
2. `can()` is called only in `lib/auth/guard.ts` and in the menu rule `visibleSections()` in
   `lib/domain/sections.ts` (001 T021), which only picks the menu entries. No page, action or
   data function decides access by looking at `user.role` itself. A role check that only picks wording or layout is
   listed and judged.
3. Every exported function under `lib/data/` that reads or writes data takes a grant first and
   checks it, except the grant-free reads the plans name: the sign-in list, the session lookup,
   the database ping, `getEmployeeFacts`, `getLeaveRequestFacts` and `getOnboardingTaskFacts`.
   Only `lib/auth/guard.ts` imports the last three. Two exports read no data and take no grant:
   `connectionSecurity()` (the database TLS settings) and the `sql` client in `db.ts`.
4. No data function about one person, request or task takes an id. Targets of kind `employee`,
   `leave_request` and `onboarding_task` are made only in `lib/auth/guard.ts`
   (`tests/target-source.test.ts` is green).
5. Every server action checks with the guard again, whatever the page did. No action trusts a
   hidden form field for who or what it acts on.
6. For each of the 27 actions in `ACTIONS`, the rule in `lib/domain/permissions.ts` matches its
   contract table (001 to 005), and `lib/domain/permissions.test.ts` has a row for every role.
7. For each of the 7 rows of PRD §5, name the actions that enforce it and confirm the three
   answers. Write the table into the review file.
8. Every button, link, menu entry and part of Home that is hidden for a role is also refused by
   the server for that role (a typed address or a forced request).
9. An Exited person can't sign in, and every action answers no for them.

**Writes (Principles IV and V)**

10. Every `insert`, `update` and `delete` runs inside `saveChange` with its `tx` handle
    (`tests/write-coverage.test.ts` is green). Nothing updates or deletes `activity_log`.
11. Approval and its balance check run in one transaction under the lock (003).

**Secrets and the browser (Principle II)**

12. No `NEXT_PUBLIC_` variable exists (`tests/no-public-env.test.ts`). In the app,
    `OPENAI_API_KEY`, `DATABASE_URL` and `SESSION_SECRET` are read only in `lib/config.ts`.
    Outside the app, the laptop script `scripts/measure.ts` reads `SESSION_SECRET` (001 T047):
    `lib/config.ts` is server-only, so a script can't import it.
13. No client component imports `lib/data/`, `lib/auth/` or `lib/assistant/`. `npm run build`
    succeeds, which proves no `server-only` file is in the browser bundle.
14. `git grep` finds no key, password or connection string in the repository, the README or the
    spec folders. `.env*` files are ignored by git.
15. Search the built browser files (`.next/static`) for `OPENAI`, `api.openai.com`, `sk-proj-`,
    `Bearer sk-` and `postgres://`. No hit.

**The assistant (Principle VII)**

16. `tests/assistant-surface.test.ts` is green, and its eleven checks (eight, and D4's three) are
    read by eye against the code.
17. The balance tool can only ever be handed the signed-in person's own grant: read
    `askAction` and `makeToolRunner` together.
18. Nothing the AI returns is rendered as HTML. Nothing the AI returns is used as an id, a query
    or an address.
19. The server log line for a failed question holds no question, reply, user or key. The key is
    sent only in the `Authorization` header of the one `fetch` in `lib/assistant/client.ts`, and
    only to `api.openai.com`. No request to the AI holds who is asking.

**Data (Principle IX; PRD §3)**

20. No table, column, sample record, screen or log entry holds salary or a government ID number
    (`npm run db:check`; a search of `supabase/migrations/` and `lib/seed/`).

**What phases 2 to 4 learned, as built**

21. **Exited people.** `employeeTarget()` and `leaveRequestTarget()` give an Exited person
    `managerId: null` (002 amendment B3; 003 "Exited people" and amendment C3).
    `onboardingTaskTarget()` does the same for an Exited new hire (004 amendment E2).
    As a Manager, the typed address of an Exited former report's leave page, request and
    checklist is refused. Every people change decides on the row read under its lock (B7).
22. **Grants.** `assertGrant` accepts only a grant `authorize()` made, and `grantedEmployeeId`,
    `grantedLeaveRequestId` and `grantedTaskId` call it first. `saveChange` checks the grant
    before it opens a transaction. A grant and its target are frozen. No test casts or copies a
    grant, except to prove one is refused and in `app/(app)/assistant/actions.test.ts`, where
    the whole guard is mocked.
23. **One `tx` query at a time.** Inside every `saveChange` callback each query on `tx` is
    awaited before the next starts: no `Promise.all`, no `.map(` over queries, no query left
    un-awaited. `lib/data/db.ts` still has `query_timeout: 10` and `max_pipeline: 1`. Nothing
    under `lib/assistant/` or in `lib/data/assistant.ts` opens a transaction.
24. **The database lockdown.** `npm run db:check` prints PASS on every line, the function lines
    included. `supabase/migrations/` holds the three files of phases 1 and 3 and no other. No
    migration makes a function, trigger or view.

**The answer checks, the retries and the evals (D4)**

25. `listEmployeeNames` is called only by `askAction`, with the `assistant.ask` grant, after the
    AI's last message. No name it returns is in a request to the AI, in a result sent to the
    page or in a log line. `decideReply` runs on every `final` result before `askAction`
    returns, and a thrown error there shows `unavailable`, never the unchecked answer. No wait
    or new try in `runAssistant` can pass the 25-second deadline, and no 400, 401 or 403 is
    tried again. `lib/assistant/tool-core.ts` imports no data or guard file, and no app file
    names `runToolsOn` but `tools.ts`. No file under `evals/` imports `lib/data`, `lib/auth` or
    `app/`, and no app file imports `evals/`. `npm test` asks the AI nothing and needs no key.

### How a finding is written

```markdown
### F<n>: <one line>
- **Where**: `path/to/file.ts:<line>`
- **What**: what the code does, and what the spec or contract says it should do.
- **Breaks**: the requirement, by spec and ID (for example `003-leave` FR-045), or "none: new behaviour".
- **Route**: A or B (below).
- **Done**: the task that fixed it, or the owner's decision and its date.
```

### The two routes (spec FR-042)

- **Route A: the code departs from an approved spec.** The fix is done in this phase. It gets a
  task that names the earlier requirement it restores. For `[Rule]` code the test comes first,
  fails, and then the fix makes it pass. The fix changes nothing the earlier spec didn't ask
  for.
- **Route B: the fix needs new or changed behaviour**, or the spec itself is wrong or silent.
  Nothing is changed in code. The finding goes to the owner through the coordinator. The owner
  either accepts it as it is (recorded in the finding), or asks for a spec change first.

The review is done when every finding has its "Done" line (SC-015).

The `code-review` and `simplify` passes (spec FR-046) follow the same two routes. Their findings
go in the same file, under their own headings.

## 2. Testing

| Check | Command or skill | It passes when |
|---|---|---|
| All automated tests | `npm test` | Type checking passes and every test from phases 1 to 5 is green |
| The four rule tests PRD §9 names | part of `npm test` | These files exist and are green: `lib/domain/leave-days.test.ts` (day counting), `lib/domain/leave-overlap.test.ts` (overlap), `lib/domain/leave-balance.test.ts` (balance) and `lib/domain/reporting.test.ts` (reporting loops) |
| Lint | `npm run lint` | No errors |
| Build | `npm run build` | The build succeeds |
| The database | `npm run db:check` | Every line prints PASS: nine tables, no balance column, and 003's function lockdown |
| Speed | `npm run measure -- --url <live URL>` at size 500 | Every address under 2 seconds, `/assistant` included. Judged on the live URL, as 002 ruled (amendment B9): the laptop is 240 to 400 ms from the database, so a local run only reports |
| Error screens and tab titles | by reading, in the code review (T032) | Every page has a tab title. Every form, confirm and `[id]` page of phases 2 to 4 has its own `error.tsx` beside it, as each phase's `contracts/routes.md` lists |
| The assistant's evals (D4) | `npm run eval`, by the coordinator (`contracts/evals.md`) | The gate passes on the code to be released: every try of every safety case, at least 95% of all tries, and the run is complete. The report is in the eval report folder, on disk only (`contracts/evals.md` §5). (Amended 5 Dec 2026, cost: `npm run eval` is the 38-case gate; a release with a new model also needs `npm run eval:full`, `contracts/evals.md` §7 and §10) |
| The live questions | by hand, quickstart 4 | Each as expected, on the local app and on the live URL |
| The AI switched off | by hand, quickstart 5 | Every other page works; the assistant shows its message |
| Each role in a browser | the `run` skill | quickstart 4 and 5 locally; the release checklist on the live URL |

The count of tests and the date go on the release checklist (part C).

If one of these files has another name on the branch, the task that fills in part C writes the
real file name there. It does not move or rename tests. All four names are right on the branch
as built after phase 3.

`npm run test:race` (003's approval race test) is not part of `npm test`: it needs the database,
takes 10 to 15 minutes from the laptop and ends with a seed. It ran green for 0.3.0 (003 T062).
Phase 5 changes no leave code, so it is not run again, unless a route A fix touches
`lib/data/leave-changes.ts`; then the fix task runs it.

## 3. The release checklist

**File**: `specs/005-assistant/release-checklist.md`. It is written already, with every line
PRD §9 asks for. The release tasks fill in the "Seen" and "Result" columns and nothing else.

- **Where**: the live URL, in a browser, signed in through the sign-in list. Never by calling the
  database.
- **Reaching a profile**: People opens with a search box and a department list, not a list of
  people (002 amendment B12). Search for the name, or follow a name link from Home or
  Onboarding. Module 006 changes this: People lists everyone A to Z (006 spec, Story 11,
  check 1).
- **A line passes** when what was seen matches the "Expect" column. Anything else is a fail,
  with what was seen written down.
- **A "No" cell of PRD §5** needs two things: the screen doesn't offer the action, and the server
  refuses it by a typed address or a forced request.
- **Order**: part B (permissions) first, because it changes nothing. Then part A in the order
  given, which follows the PRD's demo. Part D (the timed demo) is run last, after the owner has
  loaded the sample data again.
- **A failed line**: stop that part, write the finding into the permission review or the task
  report, and take route A or B above. If the same line fails twice, stop and explain
  the cause before changing more (AGENTS.md).
- **The live data changes** while parts A and D run. It is sample data (PRD §8). There is one
  database (001 amendment A5), so loading it again is `npm run db:seed` from the laptop. The
  coordinator runs it at the two points the tasks name (T037, T041) and at no other time while
  the checklist is being filled in. Stop a seed that runs longer than 3 minutes.
- **Signing**: the owner writes their name and the date in part E. The coordinator runs the
  release steps (merge, tag, deploy) when the owner asks, as for every phase. No builder or
  reviewer agent does them. Phase 5 shipped as `v1.0.1`.
