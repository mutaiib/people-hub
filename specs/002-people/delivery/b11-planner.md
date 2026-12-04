# B11: the directory shows at most 100 people (002-people, hotfix)

**Who**: planner (Fable) | **When**: 2026-12-04 | **Branch**: `hotfix/directory-speed`, in
`../people-hub-rel` | **Not committed.** Docs only. No file outside
`people-hub-rel/specs/002-people/` was touched; the 003 documents are as they were.
Asked by: coordinator. Sources: `delivery/hotfix-directory-speed-builder.md`; the owner's decision
in the 002 log (2026-12-04 13:3x, "Show first 100").

## 1. The decision, as the documents now say it

- The directory shows **at most the first 100 people who match, in name order**.
- When more than 100 match, the count line says:
  **"Showing the first 100 of 497 people. Search to find others."**
- With 100 or fewer matches nothing changes: "1 person" or "<n> people", and the whole list.
- Search and the two filters look at everyone before the cut, so anyone can be found.
- No pages, no "Show more", no new address parameter, no new screen or button.
- The cut is in the database query (`limit`), and the same query gives the total
  (`count(*) over ()`). Still one query.

The wording: it follows the count it replaces ("<n> people"), says what the person is looking at
first, and ends with the one thing to do. "Search to find others" is the owner's own phrase. No
audience terms.

## 2. Documents changed

| Document | Change |
|---|---|
| `spec.md` FR-001 | Adds: at most the first 100 by name; says how many match; search and filters still reach everyone; no pages, no "Show more" |
| `spec.md` Edge Cases, "Large directory" | The example line; a search over 100 is cut the same way; 100 or fewer is whole |
| `spec.md` US1, scenario 1 | One sentence: over 100 matches, the first 100 and the line |
| `contracts/routes.md` "Directory" | The new count line, word for word, and where it shows; "Rows" now says at most the first 100, cut after the filters |
| `research.md` 6 | "No paging" line corrected. New part "A cap of 100 rows": the cause, the decision, why a cap fits the reason paging was turned down, why 100, what is still turned down (paging, "Show more", plain HTML rows, a cut in the page). It also owns up to the old sentence that 500 rows were "well inside" 2 seconds |
| `research.md` 11 | Same addresses; T072 runs them again |
| `data-model.md` "What the directory and profile read" | At most 100 rows, with `total`; neither is stored |
| `contracts/changes.md` §4 | `listDirectory` returns `{ rows, total }`; `DIRECTORY_LIMIT` (100); one query; no match gives `{ rows: [], total: 0 }` |
| `quickstart.md` section 3 | New "Sara" line 17, at the end of her list so no line number moved: 100 rows and "…of 147 people…" with the sample company |
| `quickstart.md` sections 4 and 5 | New step 3a: the cap at 500 on the live URL, then a search and the Exited filter |
| `plan.md` | Performance Goals; the file tree (`people.ts` gains a test); Open Points 10 |
| `tasks.md` | T071 and T072; the order line; coverage rows for FR-001, SC-001, SC-008; "Show more" added to "Not built here" |

Your brief said "research.md 9". In this file section 9 is "Working or On leave today". The
paging decision is in section 6, so the change is there.

## 3. The two tasks

| Task | What | Model |
|---|---|---|
| **T071** | Tests first: `directoryCount(shown, total)` in `components/people/text.test.ts` (five cases, both sides of 100), and `listDirectory` in a new `lib/data/people.test.ts` (one query, `limit` 100, the total, no rows, a wrong grant). Then the code: `lib/data/people.ts`, `components/people/text.ts`, `components/people/directory-table.tsx`, `app/(app)/people/page.tsx` | Sonnet. Not `[Rule]`: one read and one line of text. No permission, domain rule or write changes; `parseDirectoryQuery` (rule code) is not touched |
| **T072** | After the coordinator releases the hotfix: seed 500, warm the app, `npm run measure` on the live URL (SC-008), the cap at 497 (FR-001), the timed search (SC-001), reseed. Passing it also ticks T065 | – |

Four code files change and one test file is new. Nothing else.

## 4. For the coordinator

1. **The demo will show the line.** The sample company has 150 people, 147 of them not Exited.
   So the default directory says "Showing the first 100 of 147 people. Search to find others."
   If the owner would rather the demo list be whole, the number would have to be 150 or more,
   and then the page at 500 draws 150 rows: the live figure for about 150 rows today is 0.8
   seconds (`/people?q=an`), which should still pass. I kept 100, as the owner said.
2. **147 and 497 are expected, not measured by me.** They come from the builder's 497 at size
   500 and the quickstart's "Three people show" for Exited. T071's last step confirms 147.
3. **The speed is an estimate until T072.** The builder measured about 35% less CPU with the cut
   made in the page. A cut in the query should do a little better. Nobody has measured it on the
   live server.
4. **`npm run measure` fails an address if any load is 2 seconds or more**, not only the median.
   T072 reports both for `/people`.
5. **003 is not affected.** No 003 file calls `listDirectory`. When the hotfix reaches `develop`,
   `feature/003-leave` takes it by a merge, with no 003 doc change.
6. T064 is still unticked in this folder's `tasks.md`, though 0.2.0 is live. That tick is yours.

## 5. `/speckit-analyze` on 002 after B11

Run in `../people-hub-rel`. 51 requirements (FR-001 to FR-041 with FR-014a, SC-001 to SC-009).
72 tasks (T071 and T072 added), 45 `[Rule]` (unchanged). Coverage 100%: every FR and SC has a
row in the plan's map and in the coverage table of `tasks.md` (checked by script). Constitution:
no conflict. Principle I: the spec changed before any code. Principle VIII: Astryx parts stay,
and the new line is plain language. Principle IX: this is a fix to a shipped phase, on a hotfix
branch. `[Rule]` check: T071 writes none of the things on the `AGENTS.md` list; no task lost or
gained rule work. No placeholder, no duplication.
**0 critical, 0 high, 1 medium, 3 low.**

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| C1 | Coverage | MEDIUM (carried) | SC-008, SC-001; T065, T072 | Both are still proven only on the live URL, and SC-008 failed there once | T072 is the gate. If it fails, stop and report |
| A1 | Ambiguity | LOW | quickstart "Sara" line 17; T071 | "147" is expected from the sample data, not measured | T071's browser step confirms it; change the number in both places if it differs |
| I1 | Inconsistency | LOW | `tasks.md` T064 | Unticked, though the release is done | Coordinator ticks |
| I2 | Inconsistency | LOW | `research.md` 6, "Why" | The old sentence "One page of 500 rows is well inside the 2-second target" still stands above the new part that corrects it | Left on purpose, as the record of what was believed; the new part says it was wrong |

**Next step**: nothing blocks T071.
