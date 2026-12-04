# 003 T002b and T030: builder report

Date: 2026-12-04, 08:10 to 08:19 UTC. Branch: `feature/003-leave`.

## Result

**All passed.** The migration is applied, all 17 database checks pass, the sample data reloads, and
the race test passed all 100 rounds. T001, T002b and T030 can be ticked.

## 1. Applying the migration

### First try, `npm run db:migrate`: stopped (exit 1)


```text
> people-hub@0.1.0 db:migrate
> bash scripts/db-migrate.sh

Target: aws-1-ap-southeast-1.pooler.supabase.com
Warning: --db-url is deprecated and will be removed in v4. Use --remote=<db-url> instead, or --remote=mbdnavnrexczxvkxghwe with an access token set
Target: custom Postgres (aws-1-ap-southeast-1.pooler.supabase.com:5432)
{"target":{"kind":"db-url","host":"aws-1-ap-southeast-1.pooler.supabase.com","port":5432},"_tag":"Error","error":{"code":"HostedMutationConsentRequiredError","message":"Confirmation required: Apply 1 migration (target: custom Postgres (aws-1-ap-southeast-1.pooler.supabase.com:5432)). This run can't ask because it is running in agent mode. Nothing was changed.","suggestion":"This is an agent run: ask the user before re-running with --yes."}}
```

- The Supabase tool wants a yes before it changes the shared database. It cannot ask in an agent
  run. It says nothing was changed.
- The SQL did not fail. It never ran.
- `scripts/db-migrate.sh` does not pass extra options on, so `npm run db:migrate -- --yes` would
  not help.
- I did not add `--yes` or go around the script. The tool says to ask first, and the instruction
  was to stop on any failure.

### Applied by the coordinator

The coordinator then ran `supabase db push` with `--yes` and reported:
"Applying migration 20261204044427_function_lockdown.sql... Finished". I did not run or see that
command. The checks below confirm its effect.

## 2. `npm run db:check`: 17 of 17 PASS (exit 0)

```text
PASS  the public schema has exactly the 9 tables
PASS  no column name contains balance, used or remaining
PASS  row level security is on for all 9 tables
PASS  anon, authenticated and service_role have no rights on any table
PASS  anon, authenticated and service_role have no rights on any sequence
PASS  anon, authenticated and service_role can run no function in public
PASS  anon, authenticated and service_role get no rights on new tables, sequences or functions
PASS  a function made later can't be run by PUBLIC, anon, authenticated or service_role
PASS  a table made later gives anon, authenticated and service_role no rights
PASS  a sequence made later gives anon, authenticated and service_role no rights
PASS  two employees with the same work email, in different letter case
PASS  an employee who is their own manager
PASS  a leave request decided by the person who asked
PASS  a leave request that ends before it starts
PASS  a rejected request with no comment
PASS  a template task with a due date
PASS  a checklist task without a due date
```

## 3. `npm run db:seed`: passed (exit 0, 5.0 s, limit 3 minutes)

```text
Target: aws-1-ap-southeast-1.pooler.supabase.com (project mbdnavnrexczxvkxghwe)
departments: 6
employees: 150
leave_types: 4
leave_allocations: 891
leave_requests: 20
holidays: 33
onboarding_tasks: 48
activity_log: 0
policy_documents: 1
Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1
Checksum: d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029
Time taken: 5.0 s
```

## 4. `npm run test:race`: passed (exit 0)

100 rounds in 352 s (about 6 minutes). The test prints no line per round. It checks each round and
stops at the first bad one, so a pass means every round gave exactly one approval and one
`approve_over_balance` refusal, and the database agreed. No round gave two approvals and no query
timed out. The reload at the end ran, with the same row counts and checksum as step 3.

```text
Fri Dec  4 08:12:29 AM UTC 2026

> people-hub@0.1.0 test:race
> RUN_DB_TESTS=1 node --env-file=.env.local ./node_modules/vitest/vitest.mjs run lib/data/approval-race.db.test.ts; status=$?; npm run db:seed; exit $status


 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub


 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  13:42:29
   Duration  352.24s (tests 100%)


> people-hub@0.1.0 db:seed
> tsx --env-file=.env.local scripts/seed.ts

Target: aws-1-ap-southeast-1.pooler.supabase.com (project mbdnavnrexczxvkxghwe)
departments: 6
employees: 150
leave_types: 4
leave_allocations: 891
leave_requests: 20
holidays: 33
onboarding_tasks: 48
activity_log: 0
policy_documents: 1
Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1
Checksum: d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029
Time taken: 5.4 s
exit 0
Fri Dec  4 08:18:27 AM UTC 2026
```

## Extra check: `npm test`, without writing files

T002b and T030 need it. I ran its two parts as `npx tsc --noEmit --incremental false` and
`npx vitest run`, so no build-info file was written.

- Type check: exit 0.
- Tests: 37 files passed, 1 skipped; 1551 tests passed, 1 skipped (exit 0). The skipped file is the
  one with the race test's single test.
- Another builder had unfinished changes in the folder, so this is the state at 08:18 UTC.

## Which tasks can be ticked

| Task | Tick? | Why |
|---|---|---|
| T001 | Yes | The seed it still needed has now run. Its other checks passed in batch 01 (`batch-01-builder.md`: 964 tests, lint and build clean, `db:check` 14 of 14). I did not run lint or build again. |
| T002b | Yes | Migration applied (coordinator), `db:check` passes every line, `db:seed` runs to the end, tests green. |
| T030 | Yes | Test file and `test:race` script are in place, normal tests skip it, 100 rounds passed, seed counts above. |

## Files

This report is the only file I changed. I did not edit `tasks.md`, SQL or code. `git status` also
shows the other builder's work and the two delivery logs; those are not mine.
