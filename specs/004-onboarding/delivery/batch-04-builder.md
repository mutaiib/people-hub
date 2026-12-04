# Batch 04: builder report (004-onboarding)

**Who**: builder (Sonnet), with one fresh Opus subagent | **When**: 2026-12-04

## Result: green

US1 and US2 are built: Onboarding, one person's checklist, the profile link and "Mark as done".
`npm test`, `npm run lint` and `npm run build` pass. No browser walkthrough, as asked, so no screen
or new query has run against the database yet. Nothing committed.

## 1. Tasks

| Task | State | Ran in |
|---|---|---|
| T002 text (first) | Done, ticked | builder (Sonnet) |
| T009 reads | Done, ticked | builder |
| T017, the last list entry | Done; T017 ticked | fresh Opus subagent, right after T009 |
| T010 components | Done, ticked | builder |
| T011 pages, tab titles, two `error.tsx`, two `loading.tsx` | Done, ticked | builder |
| T012 profile link | Done, ticked | builder |
| T018 "Mark as done" | Done, ticked | builder |

I changed no `[Rule]` code. The Opus subagent added one line to `tests/target-source.test.ts` and
read `lib/data/onboarding.ts`: each exported function checks its grant first and takes no id. I
checked the diff. `app/(app)/onboarding/` has no form page; each of its two pages has its own
`error.tsx`.

## 2. Files changed (`git status --short`)

```
 M app/(app)/onboarding/page.tsx
 M app/(app)/people/[id]/page.tsx
 M specs/004-onboarding/delivery/log.md      (the coordinator's, not mine)
 M specs/004-onboarding/tasks.md             (ticks only)
 M tests/target-source.test.ts               (one line, Opus)
?? app/(app)/onboarding/[id]/                (page.tsx, loading.tsx, error.tsx)
?? app/(app)/onboarding/actions.ts
?? app/(app)/onboarding/error.tsx
?? app/(app)/onboarding/loading.tsx
?? components/onboarding/                    (text.ts, text.test.ts, progress-meter.tsx,
                                              new-hires-table.tsx, checklist.tsx, complete-button.tsx)
?? lib/data/onboarding.ts
```

(plus this report)

## 3. Test output

T002 test before `text.ts` existed (`npx vitest run components/onboarding/text.test.ts`):
`Test Files 1 failed (1)`, `Tests no tests` (the module was missing). After: `Tests 8 passed (8)`.

Opus subagent: `tests/target-source.test.ts` and `tests/write-coverage.test.ts`, 45 passed.

Final, run by me:

```
npm test        Test Files  44 passed | 1 skipped (45)
                Tests  1891 passed | 1 skipped (1892)
npm run lint    eslint, no output
npm run build   routes listed, /onboarding and /onboarding/[id] among them
```

## 4. Questions (parked; none blocks)

1. **The first name in "<first name> is not onboarding…".** `contracts/routes.md` ("Messages")
   says the action adds the name "from the checklist it has loaded". The action loads no checklist:
   its guard calls ("Actions") and T018 give it only the key and `details`, and
   `decideCompleteTask` sends no name for this key. So today the contract's fallback shows: "This
   person is not onboarding. Their checklist can't change." Should the action make the extra
   `onboarding.view` check and read the name, or is the fallback enough? By FR-016 an Active person
   has no open task, so this message should hardly ever show.
2. `hire_exited` with no name is not covered by the contract. The rule always sends a name; if one
   were missing, the text would start "This person has left the company."

## 5. Deviations from the task text

1. T009 says `employee_id = any(…)`. I wrote `employee_id in ${sql(ids)}`, the form
   `lib/data/leave.ts` already uses. Same rows.
2. Question 1: the name is not added for `hire_not_onboarding` (T018 followed as written; the
   contract's fallback text shows).

Names the task did not fix: the profile link text is exported as `ONBOARDING_LINK_TEXT`, so it does
not clash with 003's `PROFILE_LINK_TEXT` on the profile page. `getChecklist` returns null if the
person row is not there, and the page then shows "Page not found".

## 6. For the coordinator's screen check

- Meter width and the "Overdue" badge (`warning` colour) have not been seen on screen.
- The checks sign in against the one shared database; clicking "Mark as done" changes it, so end
  with `npm run db:seed`.

## 7. Parking-lot ideas

None added.
