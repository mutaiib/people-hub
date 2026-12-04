# Batch 10: builder report (002-people)

Asked for: T070 only. Builder: Sonnet 5.5; T070 by a fresh Opus subagent. Nothing committed.

**T070 is done and ticked. All checks pass. No hang, no "Something went wrong", no
`QUERY_TIMEOUT`. The database ends clean: 150 employees, activity log 0 (seed 12.5 s).**

## 1. Change

| File | Change |
|---|---|
| `lib/data/db.test.ts` | New test beside T069's: the options passed to `postgres()` hold `max_pipeline: 1`, `query_timeout: 10`, `prepare: false`, `max: 5`, `connect_timeout: 5` |
| `lib/data/db.ts` | `max_pipeline: 1`, with a one-line comment naming the pooler. Nothing else |

Test first: tsc clean, 1 failed and 963 passed; the failure was the missing `max_pipeline` only.
After the change: 964 passed in 28 files.

## 2. Checks

| Command | Result |
|---|---|
| `tests/write-coverage.test.ts` | pass, 22 of 22 |
| `npm test` | pass, 964 tests (run again by the builder after the subagent) |
| `npm run lint` | pass (also run again) |
| `npm run build` | pass |
| `npm run db:check` | pass: all 14 lines |

The builder also read the diff. Build and `db:check` are the subagent's runs.

## 3. Browser, `npm run dev`, as Priya

Times are until "Loading" is gone, on the laptop's link.

| Check | Result | Time |
|---|---|---|
| Meera's profile (12 direct reports) | pass | 1.4 to 5.8 s over 9 loads, mostly 3.4 to 4.8 s |
| Meera's exit page (hung in batch 09) | pass: "12 people report to Meera. Give them a new manager first." | 1.0 to 2.9 s over 6 loads |
| One save: Meera's job title | pass: "Changes saved." | save 3.3 s; 6.9 s with the profile reload |

Server log: no `QUERY_TIMEOUT`, no errors. Afterwards no session was running a query, and the log
had the 1 row for the save.

For comparison: `/people` 1.8 to 2.4 s (batch 09 about 2 s); Sara's profile 1.3 to 1.9 s.

## 4. What `max_pipeline: 1` does (read in postgres 4.2.0)

- An ordinary query goes only to an idle connection, or waits in the queue.
- A transaction gets only an idle connection and holds it to the end.
- **Limit:** inside a transaction the package does not check `max_pipeline`. A callback that
  starts several `tx` queries at once (`Promise.all`, or returning an array) would still pipeline
  them. No app code does this today: `saveChange` is the app's only transaction and every `tx`
  query in `lib/data/write.ts` and `lib/data/people-changes.ts` is awaited in turn. No test or
  lint rule stops later code from doing it.

## 5. Not verified, and worth watching

1. **Meera's profile is slower than Sara's** (3.4 to 5.8 s against 1.3 to 1.9 s). Cause not
   known. The subagent reports each profile query takes under 1 ms inside the database, and the
   delay to the pooler varied (`select 1` from 100 to 400 ms). It was not compared with the old
   setting. These are dev-server times from the laptop, so they do not show whether SC-008 (under
   2 s) holds; T065 measures that on the live URL.
2. A few clean loads do not prove the hang is gone: it came and went before. The coordinator's
   experiment (log 09:4x) is the stronger evidence.

## 6. Questions

1. For the planner: should the limit in section 4 get a line in `research.md` 10 or the parking
   lot, so phase 3 keeps awaiting each `tx` query?

## 7. Notes

1. T064 and T065 not started.
2. The live site reads the one database, so it showed the changed job title until the reseed.
3. The optional `speckit-git-commit` hooks were not run.
4. `specs/002-people/delivery/log.md` shows as changed; that edit is not the builder's.

## 8. Files changed

```text
 M lib/data/db.test.ts                         T070 test
 M lib/data/db.ts                              T070
 M specs/002-people/tasks.md                   T070 ticked
?? specs/002-people/delivery/batch-10-builder.md
```
