VERDICT: IN SCOPE

# Audit: hotfix T071 (002 amendment B11), scope and process

Branch `hotfix/directory-speed`, uncommitted work on top of b92da84. `.env*.local` not read.
Checked by reading the diff, status, task text, contracts, builder report and logs. I did not
re-run tests, lint, build or the browser; those results are the builder's own.

## Scope

| File | Asked for by T071 | Result |
|---|---|---|
| `lib/data/people.ts` | `DIRECTORY_LIMIT = 100`, count and limit in the one query, `{ rows, total }` | OK. `where` and `order by` unchanged |
| `components/people/text.ts` | `directoryCount` beside `peopleCount` | OK. Words match `contracts/routes.md` |
| `components/people/directory-table.tsx` | `total` prop, new count line | OK |
| `app/(app)/people/page.tsx` | pass `rows` and `total` | OK |
| `components/people/text.test.ts` | five cases | OK, the five listed |
| `lib/data/people.test.ts` (new) | the `listDirectory` tests | OK, 6 tests covering each listed point |
| `specs/002-people/tasks.md` | tick | Only change is `[ ]` to `[X]` on T071 |
| `delivery/hotfix-t071-builder.md` (new) | builder report | Process file |

- No extra screen, address parameter, button, dependency, migration or other app file.
- Requirement: FR-001 as amended by B11. The reason is SC-008 failing on the live URL, not the
  demo audience. The owner chose "Show first 100" (log 13:3x).

## Process

- Docs first: B11 (spec, plan, contracts, tasks) is committed in b92da84 before any code. The
  planner reports analyze with nothing blocking T071.
- Branch: `hotfix/*` on top of `main` 6bca276, as the Gitflow rules say.
- `[Rule]`: T071 touches nothing on the AGENTS.md list, so Sonnet 5.5 is a permitted builder.
- Test-first: the report shows 9 tests failing before the code, then 975 passing. The 2 new tests
  that passed early cover behaviour that had to stay.
- Nothing committed, merged or pushed. T072 not started. No seed or database write reported.

## Notes (none changes the verdict)

1. The builder report does not say the code was written through `/speckit-implement`. AGENTS.md
   requires it, and I found no record either way. The coordinator should confirm it.
2. The log lines for the hotfix (11:4x to 13:5x) are in the uncommitted `log.md` of the main
   `people-hub` folder, not in this branch's copy. Make sure they get committed.
3. The report's status listing shows its own file twice. Cosmetic.
4. Still open after this task: the code review that AGENTS.md asks for before a release (Opus or
   Fable), then the release, then T072 (SC-008 at 500 people is not yet measured).
