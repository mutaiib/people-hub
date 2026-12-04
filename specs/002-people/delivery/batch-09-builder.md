# Batch 09: builder report (002-people)

Asked for: T069, reviewer n2 (batch 08), then T063. Stop after T063. Builder: Sonnet 5.5; T069 by a
fresh Opus subagent. Nothing committed.

**All three are done. T069 and T063 are ticked. The hung query came back once, during the first
T062 re-check; the new 10-second limit turned it into the error screen (section 3). The database
ends clean: 150 employees, activity log 0 (seeded 09:12, 12.8 s).**

## 1. T069 (`[Rule]`, Opus)

| File | Change |
|---|---|
| `lib/data/db.test.ts` | New test: the options passed to `postgres()` hold `query_timeout: 10` beside `prepare: false`, `max: 5`, `connect_timeout: 5`. `postgres` is mocked for the whole file |
| `lib/data/db.ts` | `query_timeout: 10`, with a one-line comment. Nothing else |

- Test first: it failed only on the missing `query_timeout` (1 failed, 962 passed). After the
  change 963 passed. I re-ran `npm test` myself and read the diff.
- postgres 4.2.0 honours the option. The subagent read it in `node_modules/postgres`: the unit is
  seconds, the default is 0 (no limit), a late query rejects with `QUERY_TIMEOUT`, and `begin` and
  `commit` are limited too.

### T062 check, run again

| Run | Result |
|---|---|
| First | **Stopped after 4 of 7 actions**: the refused exit showed "Something went wrong" (section 3). The 3 rows written so far were right |
| Second, from a clean seed, whole check | **Pass**: count 0 → 5 for add, two edits, a no-change edit, a contact change, a refused exit and an exit |

The five rows: the add has no `before` and has `checklist_tasks` 8; each edit holds only the changed
field; the contact change holds `phone`; the exit holds `status` and `exit_date`; every `actor_id`
is Priya. `tests/write-coverage.test.ts` is green.

## 2. Reviewer n2

`components/people/exit-confirm.test.ts`: both refusal cases now also assert that "will no longer be
able to sign in" is not shown. The code was already right, so it passes.

## 3. The hung query, fifth time, and a likely cause

- Opening Meera's exit page left four reads of `employees` by id `active`, waiting on `ClientRead`,
  with no blocker. The same picture as batches 07 and 08.
- The app showed "Something went wrong" after about 10 s. The server logged `QUERY_TIMEOUT` twice.
- The four database sessions stayed, holding read locks on `employees` and `departments`, for about
  4.5 minutes. Stopping the server did not clear them. The seed was run only after they had gone.
  So the limit frees the page, not the database: the 3-minute seed rule is still needed.
- **New lead.** `node_modules/postgres/README.md` line 1576: "Supavisor before 2.10, the pooler
  behind Supabase's port 6543, hangs on pipelined queries in transaction mode: the queries are sent
  but their answers never arrive. Use `max_pipeline: 1` there until you are on 2.10 or later." The
  app uses that pooler and does not set `max_pipeline` (default 100). It fits what we saw. **Not
  verified**: the pooler's version was not checked and the setting was not tried. No code changed.

## 4. T063

Section 2, after T069 and n2:

| Command | Result |
|---|---|
| `npm test` | pass: type check clean, 28 files, 963 tests |
| `npm run lint` | pass |
| `npm run build` | pass |
| `npm run db:check` | pass: every line PASS |

Section 3: batch 07's run stands (`batch-07-builder.md` 5; its SC-001 line is now T065's). Repeated
here on `npm run dev`, as Priya:

| Box | Result |
|---|---|
| One page load: People | pass: 147 rows, loaded in about 2 s |
| One save: exit Sara | pass: "Sara has exited.", status Exited, exit date 4 December 2026, no buttons. The request took 7.0 s, the slowest seen |
| Refused exit, on opening: Meera | pass: "12 people report to Meera. Give them a new manager first.", one back link, no button |
| Refused exit, after the button (B8): a second tab of Sara's exit page, opened before the exit | pass: "Sara has already exited." only; no confirmation text, no button, one back link |

No page took 30 seconds. No `QUERY_TIMEOUT` in this run's server log. Section 4 was not run (T065).

## 5. Questions

1. **Before T064:** should `max_pipeline: 1` go into `lib/data/db.ts` (docs first), or does 0.2.0
   ship with the time limit only? The live app uses the same pooler, so if the lead is right, a live
   page can still fail after 10 s, and T065 says stop if it does.

## 6. Notes

1. T064 and T065 not started.
2. The live site reads the one database, so it showed the test changes until each reseed (the first
   run's test person from about 08:56 to 09:03; Sara as Exited from about 09:10 to 09:12).
3. The optional `speckit-git-commit` hooks were not run.
4. `specs/002-people/delivery/log.md` shows as changed; that edit is the coordinator's.
5. The parking lot's "hung query" line was not edited; section 3 has what to add.

## 7. Files changed

```text
 M components/people/exit-confirm.test.ts      n2
 M lib/data/db.test.ts                         T069 test
 M lib/data/db.ts                              T069
 M specs/002-people/tasks.md                   T069, T063 ticked
?? specs/002-people/delivery/batch-09-builder.md
```
