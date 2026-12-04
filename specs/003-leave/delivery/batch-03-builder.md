# Batch 03: builder report (003-leave)

**Who**: builder (Sonnet 5.5; the `[Rule]` fix in a fresh Opus subagent) | **When**: 2026-12-04 | Not committed.
Asked: T002, T015, T016, T017, T039, T040 and reviewer finding n1 from batch 02.
No `db:migrate`, `db:seed` or `db:check` was run. No browser walkthrough. No dev server.

## Read first

- **The new database reads have not run against a database.** `getLeaveOverview` type-checks and
  builds, but no test covers it (`contracts/changes.md` §3 asks for none). The screen check is its
  first real run. Open My leave and a person's leave, with both years.
- `specs/002-people/delivery/log.md` shows as changed. **Not mine**: it holds the hotfix lines of
  another session. `specs/003-leave/delivery/log.md` is not mine either.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T002 | Done, ticked (done first) | builder |
| T015, T016, T017 | Done, ticked | builder |
| T039, T040 | Done, ticked | builder |
| Finding n1 (test-only, on T013 `[Rule]`) | Done | fresh Opus subagent |

None of the six tasks is tagged `[Rule]`, and I found none that fits the `[Rule]` list: they add a
read, screens and one link, and change no rule, guard code or write.

T018 and T041 (browser checks) are not ticked.

## 2. Files changed (`git status --short`)

```
 M app/(app)/my-leave/page.tsx
 M app/(app)/people/[id]/page.tsx
 M lib/domain/leave-input.test.ts            (n1, Opus)
 M specs/002-people/delivery/log.md          (not mine)
 M specs/003-leave/delivery/log.md           (not mine)
 M specs/003-leave/delivery/parking-lot.md
 M specs/003-leave/tasks.md                  (ticks)
?? app/(app)/my-leave/error.tsx
?? app/(app)/my-leave/loading.tsx
?? app/(app)/people/[id]/leave/              (page.tsx, loading.tsx, error.tsx)
?? components/leave/                         (text.ts, text.test.ts, balance-cards.tsx, year-switch.tsx, request-table.tsx)
?? lib/data/leave.ts
?? specs/003-leave/delivery/batch-03-builder.md
```

## 3. Test output

`npm test`:

```
 Test Files  33 passed (33)
      Tests  1120 passed (1120)
```

1112 after batch 02, plus 6 in `components/leave/text.test.ts` and 2 for n1.
`npm run lint`: no findings. `npm run build`: compiled, TypeScript passed, 13/13 static pages;
`/my-leave` and `/people/[id]/leave` are listed as dynamic routes.

I also rendered the three new components once with a temporary test file, then deleted it. Seen:
`aria-current="page"` on the year in use; "Cancel request" on a Pending request and on an Approved
one that starts after today, not on one that starts today, a Rejected or a Cancelled one; the
three "Decision" texts; no cancel link with `showCancel` false; "No limit" on a card;
"Tuesday, 26 January 2027".

### n1: the new cases fail against the loose version (Opus subagent's output)

Two cases added: `parseYear(' 2027')` and `parseYear('2027.0')` give this year. In a scratch copy,
`parseYear` was changed to `Number(text) === nextYear`:

```
 ❯ lib/domain/leave-input.test.ts (45 tests | 2 failed)
     × " 2027" (not exactly next year's number) → this year
     × "2027.0" (not exactly next year's number) → this year
      Tests  2 failed | 43 passed (45)
```

Against the real code: 45 of 45 pass. `lib/domain/leave-input.ts` is unchanged. This also settles
batch 02's question Q5.

## 4. Questions (none blocks; for the planner's round after batch 07)

| # | Question | What the code does now |
|---|---|---|
| Q1 | T002 says to reuse "Something went wrong" from `COMMON_TEXT`, but `COMMON_TEXT` has no such entry. The words are written in `app/(app)/error.tsx` | Nothing in `components/leave/text.ts` needs them: the nine form pages will render that screen. `components/people/text.ts` is unchanged |
| Q2 | The `overlap` message gets only `start` and `end` of the other request. When that request is a half day, should it say "(half day)"? | Shows the date without "(half day)" |

## 5. Deviations from the task text

| Deviation | Why |
|---|---|
| T002: "Something went wrong" is not reused from `COMMON_TEXT` | It is not there (Q1). No copy of the words was made |
| T002: `formatDate` and `firstName` are re-exported from `components/people/text.ts`, not written again | Same rule and same output as the contract asks; one copy |
| T002: also exports `MESSAGE_KEYS` and the `MessageDetails` type | The test needs the key list; callers need the details type |

Choices inside the contract's words: the request table shows "No reason given" for an empty reason
("Labels used on every screen"); `formatDateWithWeekday` joins the weekday and the date with a
comma itself, so the comma does not depend on the machine's date data.

## 6. Parking-lot ideas added

One line in `parking-lot.md`: the two new loading skeletons are nearly the same.

## 7. For the screen check

- My leave as Sara, Arjun and Priya: cards, year switch (both years), "My requests".
- "Cancel request" links lead to a page that does not exist yet (batch 07). There is no
  "Apply for leave" button yet (T024).
- A profile: "View leave" on your own goes to `/my-leave`; on a report (Arjun on Sara) to
  `/people/<id>/leave`; Sara sees none on Arjun's, and the typed address is refused.

## Fix round 1 (auditor's item, `batch-03-auditor.md`)

**Item**: `APPLY_TEXT.typeOption` gave "Annual (13 available)". `contracts/routes.md` ("Apply for
leave") shows "Annual (13 days available)". Done by the builder (T002 is not `[Rule]`).

**Test first**, in `components/leave/text.test.ts`: 13 gives "(13 days available)", 1 gives
"(1 day available)", no limit gives "(no limit)". Before the fix:

```
 FAIL  components/leave/text.test.ts > the leave type options of the apply form > gives the available days with the day word
AssertionError: expected 'Annual (13 available)' to be 'Annual (13 days available)'
      Tests  1 failed | 7 passed (8)
```

**Fix**: `components/leave/text.ts` uses `formatDays` there instead of `formatNumber`. No screen
calls `typeOption` yet (T024).

**After**: `npm test`: 33 files, 1122 tests pass. `npm run lint`: no findings. `npm run build` was
not run again (not asked). No database command, no browser.

Files touched in this round: `components/leave/text.ts`, `components/leave/text.test.ts`, this
report. Deviations: none new.
