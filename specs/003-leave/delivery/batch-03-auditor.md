VERDICT: IN SCOPE (fix round 1 re-checked: the typeOption item below is fixed; 1122 tests and lint pass)

# Batch 03 audit: T002, T015 to T017, T039, T040, n1 (003-leave)

Scope and process. Specs read from the last commit (`daddac9`). **One item**, a one-line fix.

## Out of scope: screen text that the contract does not say

**`components/leave/text.ts:126`** (`APPLY_TEXT.typeOption`, T002)

- Code gives: "Annual (13 available)".
- `contracts/routes.md`, "Apply for leave", "Leave type": "<name> (<available> available)", **for
  example "Annual (13 days available)"**.
- So `<available>` is a number of days with its word ("13 days", "1 day"). The code uses
  `formatNumber`, which drops the word.

T002 asks for every option word for word. No screen uses `typeOption` yet (the apply form is
T024), and no test covers it.

## Everything else traces to a task

| File | Task |
|---|---|
| `components/leave/text.ts`, `text.test.ts` (new) | T002 |
| `lib/data/leave.ts` (new) | T015 |
| `components/leave/balance-cards.tsx`, `year-switch.tsx`, `request-table.tsx` (new) | T016 |
| `app/(app)/my-leave/page.tsx`, `loading.tsx`, `error.tsx` | T017 |
| `app/(app)/people/[id]/leave/` (`page.tsx`, `loading.tsx`, `error.tsx`) | T039 |
| `app/(app)/people/[id]/page.tsx`: the "View leave" entry, its guard call and import | T040 |
| `lib/domain/leave-input.test.ts`: two `parseYear` cases | n1 (batch 02), under T013 |
| `specs/003-leave/tasks.md`: only T002, T015 to T017, T039, T040 ticked | process |

## Screen text, rest of it

- A script found every quoted string with a space in `text.ts` in `routes.md`, and the 34
  messages with no blanks to fill are identical. I read the 6 other messages and the template
  strings by eye; apart from the item above, they match.
- Headings, captions, empty and error texts, notices and tab titles used by the new screens match.

## The read, `getLeaveOverview`

Matches `contracts/changes.md` §3, `data-model.md` ("What each screen reads") and T015:
- Takes the person only from `grantedEmployeeId(grant, 'leave.view')`; no id parameter.
- Reads every leave type, that person's allocations for the year, all their requests (newest start
  first, with type name and decider's name), and holidays for the year shown and the years the
  requests touch.
- `numeric` values become numbers; cards come from `buildCards`, days from `countWorkingDays`.
- No phone, emergency contact or email.
- It has never run against a database. I checked its column names against the foundation
  migration by reading: they exist.

## Screens

- Guard calls on My leave and a person's leave are the ones T017 and T039 list, in order; no `id`
  goes to a data function. No "Apply for leave" button yet; a person's leave has no cancel column.
- The cancel link rule, the "Decision" texts, the year switch and the profile link rule match.

## Process

- No commit by the builder. No dependency, migration, table or column; no change to `lib/auth` or
  the rules. The two new routes' files are named in T017 and T039.
- T018 and T041 (browser checks) are not ticked.
- `npm test`: 33 files, 1120 tests pass. `npm run lint`: clean.

## Notes for the coordinator (not scope breaches)

1. **`specs/002-people/delivery/log.md` is also modified.** The builder says it belongs to another
   session. Keep it out of this batch's commit unless you mean to include it. I did not open it.
2. Builder Q2: for a half day, the `overlap` message omits "(half day)". T002 builds it from
   `start` and `end` only, so the code follows the task; whether `routes.md` means more needs a
   ruling.
3. Builder Q1 is right: `COMMON_TEXT` has no "Something went wrong" entry, though T002 says to
   reuse it. No copy of the words was made.

## Not checked

`npm run build`, anything in a browser or the database, the n1 failing run and the builder's
temporary component rendering.
