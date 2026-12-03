# Contract: `can()` additions for the HR assistant (Phase 5)

**Adds to**: the permission contracts of 001 to 004. Everything there still holds: the inputs,
the order of checks (Exited → no; unknown action → no; then the row), and the 24 actions.
**Lives in**: `lib/domain/permissions.ts` (pure) and `lib/types.ts` (`ACTIONS`). The guard,
`lib/auth/guard.ts`, does not change.
**Source of truth**: PRD AI-1, AI-2, AI-4, spec FR-036.

## New actions

| Action | Target | HR Admin | Manager | Employee | Source |
|---|---|---|---|---|---|
| `assistant.ask` | none | Yes | Yes | Yes | AI-1; spec FR-036 "Ask a question" |
| `assistant.read_policy` | none | Yes | Yes | Yes | AI-2; spec FR-036 "reads the leave policy for me" |
| `assistant.read_holidays` | none | Yes | Yes | Yes | AI-2; spec FR-036 "reads the holiday list for me" |

They go in `ACTIONS` in this order, right before `activity_log.view`. That makes 27 actions.

- Each rule checks the target kind first: a target that is not `none` → **no**.
- A user whose status is `exited` → **no**, by 001's first check. An `onboarding` user → yes.
- None of the three opens anything about a person.

## Unchanged actions this phase uses

| Action | Target | HR Admin | Manager | Employee | Used for |
|---|---|---|---|---|---|
| `section.view` | section `assistant` | Yes | Yes | Yes | Opening `/assistant` |
| `leave.view` | employee | All | Self and direct reports | Self | The asker's own balances: the target is always `employeeTarget(user.id)` |

`leave.view` lets an HR Admin view anyone and a Manager view a direct report. The assistant never
uses that width. The action asks only for the signed-in person's own target, and `makeToolRunner`
refuses a balance grant whose target is anyone else (`contracts/assistant.md` §3).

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
| `askAction` in `app/(app)/assistant/actions.ts` | `authorize('assistant.ask', none)`; then, only after the question is valid, a client exists and the limiter said yes: `authorize('assistant.read_policy', none)`, `authorize('assistant.read_holidays', none)`, `employeeTarget(gate.user.id)`, `authorize('leave.view', target)` |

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

- Also read `lib/data/assistant.ts` and every `.ts` file under `lib/assistant/`, when they exist,
  and fail if an exported function has a parameter named `employeeId`, `managerId`, `taskId`,
  `requestId`, `userId` or `email`. One exception, written into the test by name:
  `tryTake(userId, nowMs)` in `lib/assistant/limit.ts`, which counts questions and reads no data.

**`tests/assistant-surface.test.ts`** (new; the cases are in `contracts/assistant.md` §8)
