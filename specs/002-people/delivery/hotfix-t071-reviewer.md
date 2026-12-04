VERDICT: PASS

# Review: hotfix T071, the directory shows the first 100 people (002 amendment B11)

**Who**: reviewer (Opus 5.5) | **When**: 2026-12-04 | **Folder**: `people-hub-rel`, branch
`hotfix/directory-speed` at b92da84, uncommitted changes. `.env*.local` not looked at.

Read: `git status`, `git diff`, the new `lib/data/people.test.ts`, the builder report
(`hotfix-t071-builder.md`), the planner note (`b11-planner.md`), spec FR-001 and US1 scenario 1,
`contracts/routes.md` "Directory", `contracts/changes.md` §4, `tasks.md` T071,
`tests/helpers/fake-tx.ts`.

## 1. Scope

Changed: `lib/data/people.ts`, `components/people/text.ts`, `components/people/directory-table.tsx`,
`app/(app)/people/page.tsx`, `components/people/text.test.ts`, `specs/002-people/tasks.md` (T071
ticked). New: `lib/data/people.test.ts` and the builder report. This matches T071's list
exactly. There is no new address parameter, button or file other than the test. `listDirectory`
has one caller (`app/(app)/people/page.tsx`). `peopleCount` is still used. Not `[Rule]`: no change
to `can()`, the guard, the session, domain rules or writes. `parseDirectoryQuery` is untouched.

## 2. Test-first: checked, not just read in the report

I made a temporary worktree at HEAD (the code before the change), copied in the two new or changed
test files, and ran them with Vitest. The worktree is removed now.

- `text.test.ts`: all 5 `directoryCount` cases fail (`directoryCount is not a function`).
- `people.test.ts`: 4 of 6 fail (count and limit in the query; rows and total; total as a number;
  no rows → `{ rows: [], total: 0 }`). 2 pass, as they should, because the old code already did
  those things: "runs one query" and "throws before any query on a grant for another action".
- That is 9 failing, the same 9 the builder reported. The builder's failure output also shows the
  old query text word for word, which matches HEAD.

The tests cover everything T071 asks for: one query; `count(*) over` and `limit` in the text; 100
in the values; three rows with `total: 250` → `{ rows, total: 250 }` and no `total` on a row;
`"250"` → `250`; no rows → `{ rows: [], total: 0 }`; a wrong grant throws before any query. The
grant comes from the real `authorize()`, with mocks set up as in `people-changes.test.ts`.

## 3. The count and the cut in the one query: correct

- `count(*) over ()` runs on every row that passes `where`, before `limit`. Postgres applies
  window functions before `LIMIT`, so `total` is everyone who matches, not the 100 shown. This is
  what the contract asks for ("how many people match the filters, before the cut").
- `limit ${DIRECTORY_LIMIT}` is sent as a bound value ($8), which Postgres accepts for `LIMIT`.
  `DIRECTORY_LIMIT = 100` is exported, as §4 says.
- The `where` and `order by` are word for word the same as before. Only one select column and
  the `limit` line were added. The joins are unchanged. Each employee has one department and at
  most one manager, so the joins add no extra rows and the count does not double.
- postgres.js returns `bigint` (`count`) as a string. `Number(found[0]?.total ?? 0)` turns it into
  a number and gives 0 when no rows come back. With no rows the table shows the empty text or the
  no-results text, as before.
- Each row is copied and `total` is deleted from the copy, so no row carries it (§4). The
  `DirectoryRow & { total: string }` type is honest about what the driver gives back.
- Still one query and one round trip. The window means every match is counted, but the old
  `order by` already had to read and sort every match, so the work is about the same. The speed
  on the live site is for T072 to measure.

## 4. Screen text: matches the contract word for word

- More than 100 match: "Showing the first 100 of <n> people. Search to find others." This is the
  same as `contracts/routes.md` "Directory" and the planner note. It is in the same place and style
  as the old count (`<Text as="p">` above the table).
- 100 or fewer: "1 person" or "<n> people", from `peopleCount` as before.
- The `total <= shown` test is right: with the cut, `total > shown` only when `shown` is 100, so the
  line always says "first 100".
- Plain words, no audience terms, no new labels.

## 5. Checks I ran in `people-hub-rel`

| Check | Result |
|---|---|
| `npm test` (tsc + Vitest) | Pass: 29 files, 975 tests |
| `npm run lint` | Pass, no output |
| `npm run build` | Pass (exit 0) |
| New tests against the old code | 9 fail, 2 pass, as expected (section 2) |

I did not repeat the browser check as Sara. The builder's table shows 100 rows and
"…of 147 people…", "arj" → "1 person", and "zzzz" → "No people match your search". Those match
quickstart section 3, "Sara", line 17.

## 6. Findings

No blocking findings.

Nits (none need a change before release):

1. `people.test.ts` checks for `count(*) over`, not `count(*) over ()`, and does not check that
   `limit` comes after `order by`. The code is right. The test would also pass a partitioned
   count. This is enough for a hotfix.
2. The builder report's `git status` block lists `hotfix-t071-builder.md` twice.

## 7. Next

Ready for the coordinator to commit and release `hotfix/directory-speed` into `main` and
`develop`. Then T072 does the speed run on the live URL (SC-008, SC-001) and the 497-person check.
