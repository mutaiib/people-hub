# Contract: `can()` additions for the HR assistant (Phase 5)

**Adds to**: the permission contracts of 001 to 004. Everything there still holds: the inputs,
the order of checks (Exited → no; unknown action → no; then the row), and the 24 actions (18 as
built after phase 3; phase 4 adds six, ending with `home.view_company`).
**Lives in**: `lib/domain/permissions.ts` (pure) and `lib/types.ts` (`ACTIONS`). The guard,
`lib/auth/guard.ts`, does not change.
**Source of truth**: PRD AI-1, AI-2, AI-4, spec FR-036.

## New actions

| Action | Target | HR Admin | Manager | Employee | Source |
|---|---|---|---|---|---|
| `assistant.ask` | none | Yes | Yes | Yes | AI-1; spec FR-036 "Ask a question" |
| `assistant.read_policy` | none | Yes | Yes | Yes | AI-2; spec FR-036 "reads the leave policy for me" |
| `assistant.read_holidays` | none | Yes | Yes | Yes | AI-2; spec FR-036 "reads the holiday list for me" |

They go in `ACTIONS` in this order, right before `activity_log.view`. That made 27 actions in
phase 5; later modules added more (`lib/types.ts` holds the list).

- Each rule checks the target kind first: a target that is not `none` → **no**.
- A user whose status is `exited` → **no**, by 001's first check. An `onboarding` user → yes.
- None of the three opens anything about a person that the person asking, or the AI, can see.
- (D4) `assistant.ask` also opens one read for the server's own use: `listEmployeeNames(grant)`
  in `lib/data/assistant.ts`. It returns every employee's full name and nothing else. `askAction`
  calls it after the AI's last message, to check that an answer names no other employee
  (`contracts/assistant.md` §4 and §9). The names are never sent to the AI, shown or logged, and
  the surface test fails if any file but the action and the data file names the function
  (§8, check 10). No new action is added: the count stays 27.

## Unchanged actions this phase uses

| Action | Target | HR Admin | Manager | Employee | Used for |
|---|---|---|---|---|---|
| `section.view` | section `assistant` | Yes | Yes | Yes | Opening `/assistant` |
| `leave.view` | employee | All | Self and direct reports | Self | The asker's own balances: the target is always `employeeTarget(user.id)` |

`leave.view` lets an HR Admin view anyone and a Manager view a direct report. The assistant never
uses that width. The action asks only for the signed-in person's own target, and `makeToolRunner`
refuses a balance grant whose target is anyone else (`contracts/assistant.md` §3).

## Exited people (as built in phases 2 to 4)

Nothing in phase 5 changes these rules, and the assistant can't get round them.

- **An Exited person can't ask.** `getCurrentUser` returns null for them, so every guard call
  redirects to the sign-in page. `can()` also answers no for an Exited user, first of all.
- **`employeeTarget()` gives an Exited person `managerId: null`** (003, "Exited people"), and
  `leaveRequestTarget()` does the same for an Exited requester (003 amendment C3). The assistant
  only ever makes `employeeTarget(gate.user.id)`, and the signed-in person is never Exited, so
  this rule never changes the assistant's target.
- **A Manager and an Exited former report**: the Manager can't see that person's leave on the
  leave screens, and can't through the assistant either, because the assistant reads nobody but
  the asker. The fixed `other_people` reply tells a Manager "You can see a team member's leave
  from their profile in People." That stays true for the team they have now.
- **A person exited while they have the page open**: their next question is refused at step 1 of
  `askAction` and they land on the sign-in page.

## The guard, as built

- `assertGrant` accepts only a grant that `authorize()` made (002 amendment B4). A cast object or
  a copy throws. `grantedEmployeeId` calls `assertGrant` first.
- A grant and its target are frozen. The target holds the id as stored, not as typed (B1).
- The grant-free reads are six after phase 4, and the list stays at six: phase 5 adds none. Both
  new reads take a grant.
- Phase 5 adds no target kind, no `granted…Id` function and no filter to `lib/auth/guard.ts`.

## Spec FR-036, row by row

| Row of FR-036 | How it is enforced |
|---|---|
| Open HR assistant: Yes, Yes, Yes | `authorize('section.view', { kind: 'section', section: 'assistant' })` on the page |
| Ask a question: Yes, Yes, Yes | `authorize('assistant.ask', { kind: 'none' })` in `askAction` |
| Reads the leave policy for me | `authorize('assistant.read_policy', { kind: 'none' })`; `listPolicyDocuments(grant)` |
| Reads the holiday list for me | `authorize('assistant.read_holidays', { kind: 'none' })`; `listHolidaysOfYear(grant, year)` |
| Reads my own balances | `employeeTarget(user.id)`; `authorize('leave.view', target)`; `getLeaveOverview(grant, year)` |
| Reads anyone else's balances: No, No, No | No tool takes a person. `makeToolRunner` throws for a grant that is not the user's own |
| Reads any other record: No, No, No | There are three tools and no others (`tests/assistant-surface.test.ts`) |
| Changes anything: No, No, No | `lib/assistant/` imports no change function and no `saveChange` (the same test) |

## Who asks for what

| Code | Guard calls, in order |
|---|---|
| `app/(app)/assistant/page.tsx` | `authorize('section.view', assistant)` |
| `askAction` in `app/(app)/assistant/actions.ts` | `authorize('assistant.ask', none)`; then, only after the question is valid, a client exists and the limiter said yes: `authorize('assistant.read_policy', none)`, `authorize('assistant.read_holidays', none)`, `employeeTarget(gate.user.id)`, `authorize('leave.view', target)`. (D4) After an answer comes back: `listEmployeeNames(gate.grant)`, with the grant of the first call |

- `gate.user` is the user the first `authorize` returned. It never comes from the question, a
  form field or the address.
- Any of the four refuses, or `employeeTarget` returns null → the action returns `no_access`.
  The AI is not called.
- No code under `lib/assistant/` calls `authorize`. It receives grants; it can't make them.

## Required tests

**`lib/domain/permissions.test.ts`** (add rows to the data table)

- `assistant.ask`, `assistant.read_policy` and `assistant.read_holidays`, target `none`: yes for
  HR Admin, Manager and Employee. 001's completeness test fails until every role has a row for
  each.
- The same three for a user whose status is `onboarding` → yes.
- The same three for an Exited user of each role → no.
- Each of the three with a target of kind `employee` (the user's own id) → no.
- These named cases must exist (they already pass; they pin the rows of FR-036 the assistant
  relies on): `leave.view` on self → yes for each role; `section.view` `assistant` → yes for each
  role and no for an Exited user.

**`tests/target-source.test.ts`** (extend)

- Also read `lib/data/assistant.ts` and every `.ts` file under `lib/assistant/`, and fail if an
  exported function has a parameter named `employeeId`, `managerId`, `taskId`, `requestId`,
  `userId` or `email`. One exception, written into the test by name:
  `tryTake(userId, nowMs)` in `lib/assistant/limit.ts`, which counts questions and reads no data.
- **How, as the test is built** (it fails on a listed file that is missing, since 002 amendment
  B2, so no file is listed before it exists):
  1. T011 adds `userId` and `email` to the one set `ID_PARAMETERS` (it holds `employeeId`,
     `managerId`, `requestId` and, after phase 4, `taskId`). Scanner self-tests for the two new
     names come first and are seen to fail. No exported function in the per-person files of
     phases 2 to 4 has a parameter with either name (checked on 2026-12-04), so they stay green.
  2. T011 adds `lib/data/assistant.ts` to `PER_PERSON_FILES`, in the task that creates the file.
  3. T011 adds a block that reads every non-test `.ts` file under `lib/assistant/`, if the folder
     exists, with the `tryTake` exception. Files are covered as they appear.
  4. T018, the last Foundational task, adds the five names `client.ts`, `limit.ts`, `prompt.ts`,
     `run.ts` and `tools.ts` as files that must exist, so a deleted or renamed one fails.
- The same test reads every file under `app/` and `lib/` for a hand-made `employee`,
  `leave_request` or `onboarding_task` target, in any quote style. Phase 5 code writes none of
  these words, not in a type and not in a comment.

**`tests/assistant-surface.test.ts`** (new; the cases are in `contracts/assistant.md` §8)
