VERDICT: IN SCOPE

# Audit: 004-onboarding batch 04 (T002, T009-T012, T018, T017 list entry)

2026-12-04. Branch `feature/004-onboarding`, HEAD `2a99654`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 04 builder report.

**Before release: rule on the Exited point below. "Mark as done" now makes it reachable.**

## What I ran

- `npm test` (database variables unset): 1891 passed, 1 skipped. `npm run lint`: clean.
- Not run: `build`, the browser, anything against the database. As the builder says, no new screen
  or query has run against the database yet.

## Scope and process

- New: `lib/data/onboarding.ts`, two pages with `loading.tsx` and `error.tsx`, `actions.ts`, six
  files in `components/onboarding/`. Changed: the Onboarding page, one link on the profile, one
  line in `tests/target-source.test.ts`.
- No rule, guard, permission, write, migration or package change. `tasks.md`: ticks only.
- T017's list line is the only `[Rule]` change; the report says an Opus subagent added it. With
  it, the open point from batch 02+03 is closed.

## Guard calls

| Page or action | Calls, in order | Result |
|---|---|---|
| `/onboarding` | `section.view`; when the user is onboarding: `employeeTarget(user.id)`, `onboarding.view`; then `onboarding.list` | As the contract |
| `/onboarding/[id]` | `employeeTarget(id)` (null: "Page not found"), `onboarding.view`; `section.view` for the back link | As the contract |
| `generateMetadata` there | The same two calls, then `getChecklist` | As the contract |
| Profile link | `onboarding.view` on the page's target, and status Onboarding | As the contract |
| `completeTaskAction` | `onboardingTaskTarget` (text only), `onboarding.complete_task`, `completeTask(grant, now)` | As the contract, with the three refusals, `revalidatePath` and both redirects |

## Ids only from grants

- `listNewHires` calls `assertGrant` first and filters with `filterNewHires(grant.user, …)`.
- `getChecklist` takes its id only from `grantedEmployeeId`.
- No page or action passes an employee or task id to a data function. No phone, emergency contact
  or email is read. No template row can be read.
- Buttons show only for open tasks that `filterCompletable` keeps, while the person is onboarding;
  the action asks the guard again.

## Tab titles, error screens, text

- `/onboarding` keeps its `metadata`. `[id]`: "<full name>'s checklist", "My checklist", "Page not
  found", and no title when refused.
- Each of the two pages has its own `error.tsx` with the contract's text, `COMMON_TEXT.tryAgain`
  and the `error`/`retry` shape.
- I compared headings, columns, labels, captions, empty texts, notices, join and status lines,
  button and screen reader labels, the profile link and the five messages with
  `contracts/routes.md`: word for word.
- The components import nothing from `lib/data` or `lib/auth`. The meter is hidden from screen
  readers and uses Tailwind for width only.
- `employee_id in …` in place of `= any(…)` returns the same rows (disclosed).

## For the coordinator (none changes the verdict)

1. **Exited new hire, still open from batches 01 and 02+03.** `contracts/permissions.md` and the
   comment in `onboardingTaskTarget` keep the manager "as `leaveRequestTarget()` does", which is
   untrue since 003 C3. With `completeTaskAction` in place, a former Manager who posts the id of a
   `manager` task of an Exited new hire gets "<first name> has left the company. Their checklist
   can't change." instead of "You don't have access to this". Nothing is saved. I did not look for
   a ruling in the delivery logs.
2. Builder question 1: "hire_not_onboarding" shows the fallback "This person is not onboarding…".
   That agrees with `contracts/routes.md` ("if it has none"). The sentence about adding the name
   from a loaded checklist has no path in the action; tidy the contract if the fallback stays.
3. Not seen on screen: meter width, the "Overdue" badge, both error screens and the skeletons.
   Leave them for the walkthrough, which should end with `npm run db:seed` (one shared database,
   also used by the live site).
