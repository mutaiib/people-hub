VERDICT: IN SCOPE

# Batch 09 audit: T069, n2, T063 (002-people)

Scope and process only. Out-of-scope items: **none**.

## Every change has a task

Task wording read from the last commit (`79cf769`).

| File:line | Change | Task |
|---|---|---|
| `lib/data/db.ts:17-18` | `query_timeout: 10` and a one-line comment; nothing else in the file | T069; `research.md` 10 |
| `lib/data/db.test.ts:6-9` | `postgres` mocked with `vi.mock` | T069 |
| `lib/data/db.test.ts:42-61` | Test: the options hold `prepare: false`, `max: 5`, `connect_timeout: 5`, `query_timeout: 10` | T069 |
| `components/people/exit-confirm.test.ts:30` | Both refusals also check that the confirmation text is gone | n2 (batch 08), proving T051: "no confirmation text" |
| `specs/002-people/tasks.md` | Two boxes changed from `[ ]` to `[X]` (word diff shows nothing else) | T069, T063; not judged further, as asked |

## Process

- No commit by the builder; last commit is `79cf769`.
- No new dependency, file (apart from the builder report), route, export, table, column or screen
  text. No `NEXT_PUBLIC_*` in the code diff. `max_pipeline` is not in `db.ts`.
- The builder says T069 was done by an Opus subagent, test first.
- `npm test`: 28 files, 963 tests pass. `npm run lint`: clean.
- The installed `postgres` is 4.2.0. It has `query_timeout`, in seconds, default 0. The README
  line about `max_pipeline` (1576) says what the builder quotes.
- T063: the report covers what the task asks for after B9: the four commands, one page load and one
  save as Priya, the refused-exit screen, and a final reseed. Section 4 was left to T065.

## Notes for the coordinator (not scope breaches)

1. **T069's failing run is only summarised** ("1 failed, 962 passed"). The task rules say to put
   the failing output in the report. Batch 08 had the same gap.
2. **The query hung a fifth time** (builder report, section 3). The page failed after about 10 s,
   but the database sessions stayed, holding read locks, for about 4.5 minutes. The `max_pipeline`
   lead is not verified; the builder left it as a question and changed no code for it.
3. **The first T062 re-check stopped after 4 of 7 actions** because of that hang. The report says
   the second run, from a clean seed, passed in full.
4. The report says the live site showed the test changes until each reseed.

## Not checked

`npm run build`, `npm run db:check`, anything in a browser or the database, and the failing test
run. I did not open uncommitted changes under `specs/002-people` outside `tasks.md` ticks and the
builder report.
