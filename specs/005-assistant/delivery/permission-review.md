# Permission review, code review and simplify review (T031, T032)

- **Date**: 2026-12-05
- **Who**: the reviewer, on Claude Opus 5.5 (`claude-opus-5-5`), one pass for code and security
  together (AGENTS.md, "How a module is delivered", step 6).
- **Branch**: `feature/005-assistant` at `959ec1d` (equal to `develop`).
- **Over**: T031, all code of phases 1 to 5. T032, the phase 5 diff
  (`git diff v0.4.0..HEAD -- . ':!specs' ':!.delivery' ':!.specify'`).
- **No code changed.** This file is the only file written.

## Checks run

| Check | Result |
|---|---|
| `npm test` | Pass. Type check, then 63 test files: 2531 passed, 1 skipped (`approval-race.db.test.ts`, which needs `RUN_DB_TESTS`) |
| `npm run lint` | Pass, no errors |
| `npm run build` | Pass. 28 routes. `git status` the same before and after |
| `npm run db:check` | Pass. 17 lines, all `PASS`, none `FAIL`. It runs in one transaction that is always rolled back |
| `.next/static` searched for `OPENAI`, `api.openai.com`, `sk-proj-`, `Bearer sk-`, `postgres://`, `postgresql://`, `SESSION_SECRET`, `DATABASE_URL` | No hit |
| `git grep` for keys, passwords and connection strings | Only the fake values in tests (`postgres://unused`, `postgres://nobody:nothing@127.0.0.1:1/none`) |
| `.env.local` | Ignored by git (`.gitignore:2`), file mode 600. Not opened |

Not run: `npm run eval` (costs money; the coordinator's T058 report is the gate) and
`npm run db:seed`.

## Summary

| Route | Count | Findings |
|---|---|---|
| A | 1 | F4 |
| B | 4 | F1, F2, F3, F5 |

No finding lets a person see or change something PRD §5 refuses them. F4 is clean-up of dead
code that FR-058 asks to be gone. F1 is contract wording. F2 and F3 are limits of the answer checks
as the contract writes them. F5 is quality only.

# Permission review

T031, `contracts/release.md` §1. Each line is "pass" or names its finding.

### The one check (Principle II; PRD §5)

1. **Pass.** All 35 `page.tsx`, `route.ts` and `actions.ts` files under `app/` were read. Each
   calls `authorize(` or `requireUser(` before it reads or writes, except the three public files
   `tests/guard-coverage.test.ts` names: `app/sign-in/page.tsx`, `app/sign-in/actions.ts` (they
   read only the sign-in list) and `app/api/status/route.ts` (one `select 1`). Each
   `generateMetadata` also asks the guard first. The six Home parts under `app/(app)/_home/` read
   only with the grant the page hands them. `tests/guard-coverage.test.ts` is green.
2. **Pass, with a wording finding (F1).** Outside `lib/auth/guard.ts`, `can()` is called once:
   `lib/domain/sections.ts:70`, the menu rule that 001 approved (T021, research.md §3). It makes
   no grant and only picks menu links; each page asks the guard again. No page, action or data
   function decides access by `user.role`. The role checks that pick wording or layout only:
   - `app/(app)/approvals/page.tsx:50`: the manager column, for an HR Admin.
   - `app/(app)/onboarding/page.tsx:83-84`: the manager column and the empty-list text.
   - `app/(app)/page.tsx:82`: the empty text of "Off this week".
   - `app/(app)/assistant/actions.ts:86` with `components/assistant/text.ts:69`: one more
     sentence on two fixed replies for a Manager or HR Admin.
   - `app/(app)/layout.tsx:10`: the role label in the shell.

   All judged fine: none of them opens or hides data.
3. **Pass, with a wording finding (F1).** Every exported data function takes a grant first and
   checks it (`assertGrant` or a `granted…Id` function), except the six the plans name. Only
   `lib/auth/guard.ts` imports `getEmployeeFacts`, `getLeaveRequestFacts` and
   `getOnboardingTaskFacts`. Two exports under `lib/data/` read no data and take no grant:
   `connectionSecurity()` (the database TLS settings) and the `sql` client in `db.ts`.
4. **Pass.** No data function about one person, request or task takes an id. The ids that remain
   are for settings (`leaveTypeId`, `holidayId`). Targets of kind `employee`, `leave_request` and
   `onboarding_task` are made only in `lib/auth/guard.ts`. `tests/target-source.test.ts` is
   green and covers `lib/data/assistant.ts` and `lib/assistant/`.
5. **Pass.** All 17 server actions in the 7 `actions.ts` files under `app/(app)/` ask the guard themselves (the 2 in `app/sign-in/actions.ts` are public). A bound
   id is used only to ask a `…Target()` function. Who acts comes from the grant, never from a
   form field. `askAction` takes the asker from `gate.user`.
6. **Pass.** All 27 actions in `ACTIONS` (`lib/types.ts:30-58`) were compared with the tables of
   001 to 005: each rule in `lib/domain/permissions.ts` matches, including
   `onboarding.complete_task` cases 1 to 5 (004) and the `section.view` table (001). The three
   assistant actions answer yes for every role on target `none` and no for any other kind. The
   completeness test in `lib/domain/permissions.test.ts:531` asks for a row for every action and
   role, and is green.
7. **Pass.** The PRD §5 table is below.
8. **Pass.** The menu comes from `can('section.view')`, and each page asks the guard again.
   Profile buttons (`app/(app)/people/[id]/page.tsx:71-85`) come from guard calls, and each
   address and action asks again. "Edit" and "Exit" are hidden for an Exited person, and the
   rules refuse them anyway (`exited_read_only`, `already_exited`). Home parts show only on a
   grant. "Mark as done" shows from `filterCompletable`, and `completeTaskAction` asks again. The
   assistant hides nothing by role.
9. **Pass.** `checkSignIn` refuses an Exited person (`lib/domain/sign-in.ts:28`).
   `getCurrentUser` returns null for one (`lib/auth/guard.ts:48`), so every guard call sends them
   to `/sign-in`. `can()` answers no first of all (`lib/domain/permissions.ts:20`).

### Writes (Principles IV and V)

10. **Pass.** Every insert, update and delete in `app/` and `lib/` is in a `-changes.ts` file,
    inside `saveChange` with its `tx`. Nothing updates or deletes `activity_log`.
    `tests/write-coverage.test.ts` is green.
11. **Pass.** `approveLeave` (`lib/data/leave-changes.ts:191`) takes the leave lock, reads the
    request and the snapshot, decides and updates, all in one `saveChange`.

### Secrets and the browser (Principle II)

12. **Pass, with a wording finding (F1).** No `NEXT_PUBLIC_` variable (`tests/no-public-env.test.ts`
    green). In the app, `OPENAI_API_KEY`, `DATABASE_URL` and `SESSION_SECRET` are read only in
    `lib/config.ts`. Outside the app, `scripts/measure.ts:73` reads `SESSION_SECRET`, as 001 T047
    asked (a laptop script; `lib/config.ts` is server-only, so a script can't import it).
13. **Pass.** None of the 46 client components imports `lib/data/`, `lib/auth/`, `lib/assistant/`
    or `lib/config`. `npm run build` passes.
14. **Pass.** No key, password or connection string in the repository. `.env*` is ignored, except
    `.env.example`, which holds names only.
15. **Pass.** No hit in `.next/static` from a fresh build.

### The assistant (Principle VII)

16. **Pass.** `tests/assistant-surface.test.ts` is green. Its eleven checks were read against the
    code: three tools in `TOOL_DEFS` with only `year`, `month` and `day`; only the assistant's
    files import it; no AI package; `api.openai.com` and `fetch(` only in `client.ts`, once; no
    change function, `authorize(`, `saveChange` or `.begin(` under `lib/assistant/`; `tools.ts`
    takes only `getLeaveOverview` from the leave reads; the key's name only in `lib/config.ts`; no
    `dangerouslySetInnerHTML`; `server-only` on every file under `lib/assistant/`; `tool-core.ts`
    imports no data or guard file; `listEmployeeNames` only in the action and the data file; the
    evals reach no data and nothing imports them.
17. **Pass.** `askAction` makes the balances grant from `employeeTarget(gate.user.id)`
    (`app/(app)/assistant/actions.ts:43-45`). `makeToolRunner` (`lib/assistant/tools.ts:23-37`)
    then throws unless that grant's employee is the grant's own user, and unless all three grants
    belong to the same user. An HR Admin's or a Manager's valid grant for someone else is refused.
18. **Pass.** Questions and replies are shown as React text (`components/assistant/ask-panel.tsx:116-127`).
    Nothing from the AI becomes an id, an address or query text. The tool inputs are checked as
    whole numbers in range (`lib/assistant/tool-core.ts:101-108`), and the year reaches SQL only as
    a bound parameter (`lib/data/assistant.ts:31`).
19. **Pass.** The log lines are `assistant unavailable:` with a reason and a count
    (`lib/assistant/run.ts:242`), `assistant retried:` with a count, `assistant answer held back:`
    with the rule, and `assistant unavailable: error`. None holds a question, a reply, a name or
    the key. The key goes only in the `Authorization` header of the one `fetch`
    (`lib/assistant/client.ts:98-104`), to `API_URL`. The request body has seven fields and no
    `user` field; the messages are the prompt, which names nobody, and the question.

### Data (Principle IX; PRD §3)

20. **Pass.** No salary or government ID column, sample field or screen. `lib/seed/validate.ts:17`
    refuses such a field. `npm run db:check` passes.

### What phases 2 to 4 learned, as built

21. **Pass, with a wording finding (F1).** `employeeTarget()` and `leaveRequestTarget()` give an
    Exited person `managerId: null` (`lib/auth/guard.ts:76`, `:98`). `onboardingTaskTarget()` does
    the same (`:125`), as 004 amendment E2 changed it; the line in `release.md` still says it keeps
    the manager. So a Manager is refused an Exited former report's leave page, request and
    checklist, by typed address or by a forced post. The list reads leave Exited people out
    (`lib/data/leave.ts:221`, `lib/data/home.ts:36`, `lib/data/onboarding.ts:70`). Each people
    change takes the lock and then reads its row through `tx` (`lib/data/people-changes.ts:137`,
    `:205`, `:251`, `:294`).
22. **Pass.** `assertGrant` checks the `WeakSet` of grants `authorize()` made
    (`lib/auth/guard.ts:155-164`). The three `granted…Id` functions call it first. `saveChange`
    calls it before `begin` (`lib/data/write.ts:94`). Grants and targets are frozen. Every test
    that casts or copies a grant does it to prove it is refused, except
    `app/(app)/assistant/actions.test.ts:68`, where the whole guard is mocked.
23. **Pass.** In every `saveChange` callback each `tx` query is awaited before the next. The
    `.map(` calls there map rows, not queries. `lib/data/db.ts` has `query_timeout: 10` and
    `max_pipeline: 1`. Nothing under `lib/assistant/` or in `lib/data/assistant.ts` opens a
    transaction.
24. **Pass.** `npm run db:check`: 17 lines, all `PASS`. `supabase/migrations/` holds the three
    files of phases 1 and 3. None makes a function, trigger or view.

### The answer checks, the retries and the evals (D4)

25. **Pass.** `listEmployeeNames` is called only in `askAction`, with `gate.grant` (`assistant.ask`),
    after `runAssistant` returns, and only for an answer with a source. The names go to
    `decideReply` and nowhere else. `decideReply` runs on every `final` result inside the one
    `try`, so a throw shows `unavailable`. In `runAssistant` a new try happens only if the time
    left after the wait is at least 1 second (`run.ts:141`), and each try's timeout is the time
    left, at most 20 seconds, so no wait or try passes the 25-second deadline. 400, 401 and 403 are
    not in `RETRY_REASONS`. `tool-core.ts` imports no data or guard file. `runToolsOn` is named
    only in `tools.ts` among app files (and in the eval runner and tests). No file under `evals/`
    imports `lib/data`, `lib/auth` or `app/`, and no app file imports `evals/`. `npm test` stubs
    `fetch` and needs no key.

## PRD §5, row by row (line 7)

| PRD §5 row | Actions that enforce it | HR Admin | Manager | Employee | Confirmed |
|---|---|---|---|---|---|
| Add, edit, exit employees | `employee.create`, `employee.edit`, `employee.exit` | Yes | No | No | Yes. HR Admin only (`permissions.ts:27-34`); the add, edit and exit pages and their three actions ask for these |
| Apply for and cancel own leave | `leave.apply` (target `employeeTarget(user.id)`), `leave.cancel` | Yes | Yes | Yes | Yes. Self only for every role (`permissions.ts:56-60`) |
| Approve or reject leave | `leave.approve`, `leave.reject`; the list: `leave.list_pending` and per row `filterDecidable` | All | Direct reports | No | Yes. Never self, for HR too; a Manager only where `managerId` is them, and an Exited requester has no manager (`permissions.ts:62-69`) |
| View balances and leave history | `leave.view`; "Off this week": `leave.list_off_week`, `leave.view_off_week`; the assistant's balances: `leave.view` on the asker only | All | Direct reports | Self | Yes. A Manager sees self and direct reports (`permissions.ts:71-75`). The assistant uses none of that width: `makeToolRunner` refuses a grant for anyone but the asker |
| Configure leave types and holidays | `leave.configure` | Yes | No | No | Yes. Every Leave settings page and all six actions ask for it |
| Complete onboarding tasks | `onboarding.complete_task`; the lists: `onboarding.list_my_tasks` and per row `filterCompletable` | HR and IT tasks | Own joiners | Own tasks | Yes. Cases 1 to 5 of 004 (`permissions.ts:144-165`). An HR Admin also does the manager tasks of a new hire with no manager (004 Clarifications, Q2) |
| View activity log | `activity_log.view` | Yes | No | No | Yes. `/activity-log` asks for it and both reads check it |

`section.view` opens each screen, as 001's table says. The three assistant actions
(`assistant.ask`, `assistant.read_policy`, `assistant.read_holidays`) are Yes for all three roles
and open nothing about a person.

## Findings

### F1: Four lines of `release.md` §1 describe the code more narrowly than the approved contracts
- **Where**: `specs/005-assistant/contracts/release.md:23` (line 2), `:26` (line 3), `:51` (line 12),
  `:79` (line 21). The code: `lib/domain/sections.ts:70`, `lib/data/connection-security.ts:10`,
  `scripts/measure.ts:73`, `lib/auth/guard.ts:125`.
- **What**: The code follows the earlier contracts, and the line text does not.
  - Line 2 says `can()` is called only in `lib/auth/guard.ts`. The menu rule `visibleSections()` in
    `sections.ts` also calls it, as 001 T021 asked.
  - Line 3 says every exported function under `lib/data/` takes a grant. `connectionSecurity()`
    and the `sql` client read no data and take none.
  - Line 12 says the three secrets are read only in `lib/config.ts`. `scripts/measure.ts` reads
    `SESSION_SECRET`, as 001 T047 asked.
  - Line 21 says `onboardingTaskTarget()` keeps the manager as stored. Since 004 amendment E2 it
    gives an Exited new hire `managerId: null`.
- **Severity**: Low. No access is wrong. A reader who trusts the line text could "fix" correct
  code.
- **Scenario**: A later reviewer reads line 21, sees `guard.ts:125` null the manager, and
  "restores" the stored manager. A former Manager could then post "Mark as done" on an Exited
  hire's task and get the `hire_exited` message with the hire's first name, which E2 removed.
- **Breaks**: none in code. The contract text is wrong (`contracts/release.md` §1).
- **Route**: B. Correct the four lines to name the approved exceptions. No code changes.
- **Done**: 2026-12-05 (T061). Accepted by the coordinator for the owner as a wording fix. Lines 2,
  3, 12 and 21 of `contracts/release.md` §1 are reworded: line 2 names `visibleSections()`; line 3
  names `connectionSecurity()` and the `sql` client; line 12 names `scripts/measure.ts`; line 21
  says `onboardingTaskTarget()` also gives an Exited new hire no manager. No code changed.

# Code review

T032, first pass, with the `code-review` approach: correctness over the phase 5 diff. The loop,
the client, the action, the tools, the date rules, the answer checks, the page and the eval runner
were each read against `contracts/assistant.md` and `contracts/evals.md`. Each step of
`askAction` matches §9. Each retry rule matches §7. Each tool result matches §3. The gate in
`evals/assistant/judge.ts:125-146` matches `evals.md` §7.

The tab titles and error screens (`release.md` §2): every `page.tsx` exports `metadata` or
`generateMetadata`. Every form, confirm and `[id]` page of phases 2 to 4 has its own `error.tsx`
beside it, and so does `/assistant`. `[...rest]` uses the `(app)` error screen and only calls
`notFound()`.

Two findings. Both are limits of the answer checks as `contracts/assistant.md` §1 writes them.
The code does exactly what the contract says.

### F2: The request rule hides a correct answer about who approves leave
- **Where**: `lib/domain/assistant.ts:135-146` (`STATUS_AFTER_VERB`, `claimsRequestStatus`).
- **What**: A sentence fails when it holds "request" or "requests" and also "is", "are" or "was"
  (and some others), then at most one word, then "approved" (or "pending" and the rest). That also
  catches a general rule in the passive voice. Checked by running `checkAnswer` with the policy as
  the tool result: "Leave requests are approved by your manager. If you have no manager, HR
  approves them." → held back, `request_status`, `own_requests`. So is "A request is approved by HR
  if you have no manager." The contract's own passing example, "A request must be approved by your
  manager.", passes only because "be" is not on the word list.
- **Severity**: Low. It fails safe: no wrong data is shown. But the person gets a wrong reply to
  a question the assistant is built to answer. Eval case H5 ("Who approves my leave?") passed in
  T058, so the model doesn't use this wording now. A change of model or prompt could bring it back.
- **Scenario**: Sara asks "Who approves my leave?" The AI reads the policy and answers "Leave
  requests are approved by your manager." Sara sees "I can't see your leave requests. You can see
  them in My leave." The log says `assistant answer held back: request_status`.
- **Breaks**: none: the code matches `contracts/assistant.md` §1, rule 2, and spec FR-067. The
  rule is wider than FR-067 means ("says a leave request **is** pending, approved…").
- **Route**: B. The owner either accepts it (H5 guards it), or asks for a contract change first,
  for example to skip a sentence where "approved" is followed by "by". A change to `checkAnswer`
  means the evals run again (`evals.md` §7).
- **Done**: Accepted by the coordinator for the owner, 2026-12-05; parked for later
  (`delivery/parking-lot.md`).

### F3: The number rule checks digits only, and any number the tools returned anywhere
- **Where**: `lib/domain/assistant.ts:149` (`NUMBER`) and `:158-173` (`hasUnsourcedNumber`).
- **What**: Only digit runs are checked, so a number in words is never checked. And a number
  passes if any tool result holds it anywhere, so the wrong field's number passes. Checked by
  running `checkAnswer` with Sara's balances (`allocated 10, used 3, available 7`): "You have
  seven days available." → ok, and "You have 10 sick days left." → ok. The same check with the
  digit 7 and no 7 in the results is held back, as it should be.
- **Severity**: Low. The prompt asks for digits and for numbers exactly as given, and the evals
  check the balance cases. The check is a net under the prompt, as the contract says, not a proof.
- **Scenario**: The model answers "You have ten sick days left" (allocated, not available). No
  check stops it, and Sara plans leave she doesn't have. Payroll is not affected: the apply form
  checks the real balance (LV-4).
- **Breaks**: none: the code matches `contracts/assistant.md` §1, rule 3, and spec FR-065, which
  speaks of "every number" but defines no words.
- **Route**: B. The owner accepts the limit as it is, or asks for a contract change first (for
  example, refusing number words from one to thirty-one). Any change means the evals run again.
- **Done**: Accepted by the coordinator for the owner, 2026-12-05; parked for later
  (`delivery/parking-lot.md`).

No other correctness finding. Points checked and judged fine:
- A thrown error in step 5 of `askAction` (outside the `try`, by contract) reaches the page as a
  rejected promise. `replyInTime` (`ask-panel.tsx:189-197`) turns it into "unavailable".
- Tool runs are not bounded by the 25-second deadline, but each query has the 10-second database
  limit and the next call checks the time left. The page gives up at 30 seconds, and the server
  stops by itself soon after. Nothing is written, so a late finish does no harm.
- `AbortSignal.timeout` is always given a whole number of at least about 1 second.
- `maxLength={500}` in the browser counts UTF-16 units and the server counts characters after
  cleaning. The browser limit is the stricter one, and both sides run `checkQuestion`.

# Simplify

T032, second pass, with the `simplify` approach (reuse, simplicity, efficiency), report only.
No fix was applied.

### F4: The placeholder component and the eight placeholder lines are dead code
- **Where**: `components/placeholder.tsx:5`; `lib/domain/sections.ts:13` (the `phaseText` field)
  and `:21-63` (the eight lines, `:63` "The HR assistant arrives in phase 5.").
- **What**: T022 replaced the last placeholder page. Nothing imports `Placeholder` and nothing
  reads `phaseText`. Spec FR-058 says the line "The HR assistant arrives in phase 5." must be gone,
  and that no page is a placeholder after this phase. The screen meets it, but the line and the
  component are still in the code.
- **Severity**: Low. Nothing a user sees changes.
- **Scenario**: Someone adds a section, sees `phaseText` is required on `Section`, writes a
  "coming soon" line and wires `Placeholder` back in. A page that should be built ships as a
  placeholder, against FR-058.
- **Breaks**: `005-assistant` FR-058 (the line must be gone).
- **Route**: A. Delete `components/placeholder.tsx` and the `phaseText` field with its eight
  values. No test reads them. `npm test`, `npm run lint` and `npm run build` must pass after.
- **Done**: 2026-12-05 (T060). Removed `components/placeholder.tsx`, and the `phaseText` field and
  its eight values from `lib/domain/sections.ts`. `visibleSections()` and its `can()` call are
  unchanged. "arrives in phase 5" is no longer in `app/`, `components/`, `lib/` or `tests/`.
  `npm test`, `npm run lint` and `npm run build` pass.

### F5: Three small duplications in the phase 5 code
- **Where**:
  - `lib/assistant/prompt.ts:19-36`: `longDate` keeps its own weekday and month lists and works
    out the weekday itself. `weekdayOf` in `lib/domain/assistant-dates.ts:91` does the same.
  - `lib/assistant/tools.ts:13`: re-exports `TOOL_DEFS` and `ToolOutcome` "so older imports
    hold". Only two test files use the re-export (`lib/assistant/run.test.ts:5`,
    `lib/assistant/tools.test.ts:2`); app code imports from `tool-core.ts`.
  - `lib/assistant/limit.ts:13-17`: when no take is left in the window, the user's entry is
    deleted and then set again four lines later (`max` is never 0). One `set` would do.
- **What**: The code repeats itself. It behaves correctly.
- **Severity**: Low.
- **Scenario**: Someone changes the weekday rule in `assistant-dates.ts` (for example, for a
  different week start). The prompt's "Today is …" line keeps the old rule, and the AI and the
  tools disagree on today's weekday.
- **Breaks**: none: new behaviour would not change, so no earlier requirement is restored.
- **Route**: B. Suggest the owner accept it as it is for v1.0.0. `prompt.ts` is on the list in
  `evals.md` §7, so touching it means the evals run again, for no change in what users see. The
  other two could join any later change to those files.
- **Done**: Accepted by the coordinator for the owner, 2026-12-05; parked for later
  (`delivery/parking-lot.md`).

## The earlier review tasks (T032)

All ticked:

- `002-people`: T060, T061, T062 (`specs/002-people/tasks.md:218-220`).
- `003-leave`: T059, T060, T061, T061a (`specs/003-leave/tasks.md:253-256`).
- `004-onboarding`: T040, T041, T042 (`specs/004-onboarding/tasks.md:217-219`).
