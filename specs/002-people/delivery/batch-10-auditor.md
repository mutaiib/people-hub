VERDICT: IN SCOPE

# Batch 10 audit: T070 (002-people)

Scope and process only. Out-of-scope items: **none**.

## Every change has a task

Task wording read from the last commit (`d613dca`).

| File | Change | Task |
|---|---|---|
| `lib/data/db.ts:19-20` | `max_pipeline: 1` and a one-line comment that names the pooler. 2 lines added, none removed | T070; `research.md` 10 |
| `lib/data/db.test.ts:63-82` | Test beside T069's: `max_pipeline: 1`, `query_timeout: 10`, `prepare: false`, `max: 5`, `connect_timeout: 5` | T070 |
| `specs/002-people/tasks.md` | Only T070 changed from `[ ]` to `[X]` (word diff) | process |

## Builder's claim: every `tx` query in `lib/data` is awaited one at a time

**Confirmed**, by reading `write.ts` and `people-changes.ts`.

- `saveChange` (`write.ts:55`) is the only `.begin(` in `app/` and `lib/`.
- Every query sent on `tx` is awaited before the next one starts: `write.ts:57` (the work), `:62`
  (log insert); `people-changes.ts:35` (lock), `:43`, `:53`, `:60` (snapshot), `:79` (employee
  row), `:107` (reports), `:147` (insert employee), `:183` (insert checklist), `:219`, `:262`,
  `:313` (updates).
- Every helper call is awaited too: `:137-138`, `:205-207`, `:251-254`, `:294-295`.
- `tx(rows, …)`, `tx(set, …)` and `tx.json(…)` build parts of a query; they send nothing alone.
- No `Promise.all`, `.then(` or async `map` over `tx` in `lib/data`. The one `Promise.race`
  (`status.ts:21`) is outside any transaction. No transaction callback returns an array of
  queries, which the package would run together (`node_modules/postgres/src/index.js`, `fn(scoped)`
  then `Promise.all`).

This covers today's code. As the builder says, no test or lint rule stops later code from sending
several `tx` queries at once.

## Process

- No commit by the builder; last commit is `d613dca`.
- No new dependency, file (apart from the builder report), route, export, table, column or screen
  text. No `NEXT_PUBLIC_*` in the diff. Nothing from T064 or T065.
- The builder says T070 was done by an Opus subagent, test first.
- `npm test`: 28 files, 964 tests pass. `npm run lint`: clean.
- The report covers the task's browser checks (Meera's profile, her exit page, one save) and the
  final reseed.

## Notes for the coordinator (not scope breaches)

1. **The failing run is only summarised** ("1 failed, 963 passed"). The task rules say to put the
   failing output in the report. Batches 08 and 09 had the same gap.
2. **SC-008 is still open.** The builder saw Meera's profile take 1.4 to 5.8 s on the dev server,
   with no comparison against the old setting. T065 measures it on the live URL.
3. The builder's question 1 (a line about `tx` queries in `research.md` 10 or the parking lot)
   needs an answer before phase 3 adds transactions.

## Not checked

`npm run build`, `npm run db:check`, anything in a browser or the database, the failing test run,
and the claim that the package ignores `max_pipeline` inside a transaction.
