VERDICT: IN SCOPE

# Audit: 004-onboarding batch 02+03 (T001 tick; T007, T008, T014-T017, T020, T021, T029, T030)

2026-12-04. Branch `feature/004-onboarding`, HEAD `bcc1702`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 02 builder report.

## What I ran

- `npm test` (database variables unset): 1882 passed, 1 skipped. `npm run lint`: clean.
- `write-coverage`, `target-source` and `onboarding-changes` tests: 77 passed.
- Not run: `build`, `db:check`, `db:seed`. No SQL in `completeTask` has run against a real
  database yet; its tests use the fake client.

## Scope and process

- New: `lib/domain/onboarding.ts`, `home.ts`, `activity.ts`, `lib/data/onboarding-changes.ts`,
  their tests and `tests/log-kinds.test.ts`. Changed: one line in `tests/target-source.test.ts`.
  No page, guard, permission, migration or package change.
- `tasks.md`: ticks only (T001, T007, T008, T014-T016, T020, T021, T029, T030). T017 is rightly
  open.
- Test-first on Opus: the reported failing runs are there for all four test tasks (T007, T020,
  T029 and T016 as "module not found"; T014 as 12 failed; T016 also 33 of 33 against a stub). The
  totals fit (1752 + 129 new + 1 scanner case = 1882). I did not replay them. Opus use rests on
  the report.

## T016 and T017: the one-transaction save

| Check | Result |
|---|---|
| Task id only from `grantedTaskId`, before any query; no id parameter | Yes |
| One `saveChange`; lock 7002 first (same people lock as 002) | Yes |
| Every `tx` query awaited in turn; no `Promise.all`; no shared `sql` | Yes: lock, task, hire, hire's tasks, task update, status update, then the log insert |
| Log row in the same transaction | Yes: `saveChange` inserts it on the same handle; actor is the grant's user |
| Updates | As the contract: `done_by is null` and `status = 'onboarding'` conditions |
| Refusal or unknown task | No write, no log row, rolled back |
| No `insert into onboarding_tasks`; no template row read | Yes |
| Real grants in tests | From `onboardingTaskTarget()` and `authorize()`. `can` is mocked once, for the wrong-kind case, as the task says. The one cast is the forged grant |
| Required tests in `contracts/changes.md` section 2 | All present, with a waiting-query counter that expects at most 1 |

## The pure rules

`onboarding.ts`, `home.ts` and `activity.ts` match `contracts/changes.md` section 1: signatures,
the percent rule, the six steps of `decideCompleteTask`, the log entry, the 15 `LOG_KINDS` in
order, and the filters. No clock, database or network. The required test cases I compared are all
there.

## T001 tick

The file, test, build and `db:check` evidence is in batch 01. The missing step, `db:seed`, is
reported here: 150 employees, 48 onboarding tasks, 0 log rows, 6.3 s. It rewrote the database the
live site also uses. The builder says the coordinator ruled on it; I did not check that ruling.

## For the coordinator (none changes the verdict)

1. **T017 stays open until `lib/data/onboarding.ts` is in `PER_PERSON_FILES`.** That file comes
   with T009. T009 is not `[Rule]` and neither T009 nor a later task adds the line (T040 adds only
   `home.ts` and `activity.ts`), so change the task text first, then have Opus add it right after
   T009. Until then nothing checks that file for id parameters.
2. **Still open from batch 01**: `contracts/permissions.md` (line 95) and the comment in
   `onboardingTaskTarget` (`lib/auth/guard.ts`) say the task target keeps an Exited new hire's
   manager "as `leaveRequestTarget()` does". Since 003 C3 it does not. `completeTask` now answers
   `hire_exited` with the full name, so a former Manager who knows a task id would reach that
   answer once the action is built. Rule on it before the "Mark as done" action. I did not look
   for a ruling in the delivery logs.
3. Name order uses a plain text compare ("Zara" before "de Souza"). The contract says only
   "then name". Parked by the builder.
