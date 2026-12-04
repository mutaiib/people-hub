# Batch 05: builder report (004-onboarding)

**Who**: builder (Sonnet) | **When**: 2026-12-04

## Result: green, not yet seen on screen

US3 Home and US4 Activity log are written. `npm test`, `npm run lint` and `npm run build` pass.
No browser walkthrough, as asked. **No new query has run against the database**: `listMyTasks`,
`listOffThisWeek`, `getHeadcount`, `listActivity` and `listLogActors` are untested against real
data, and T022's headcount numbers (147; 39, 33, 29, 21, 19, 6) are not checked. Nothing committed.

## 1. Tasks

| Task | State |
|---|---|
| T022 reads for Home | Done, ticked |
| T023 Home text, `<Part>`, `<PartBoundary>` | Done, ticked; test seen failing first |
| T024 My tasks, balances, requests | Done, ticked |
| T025 Approve from Home, Waiting for your approval, Off this week | Done, ticked |
| T026 Headcount, Onboarding in progress | Done, ticked |
| T027 Home page | Done, ticked |
| T031 Activity log text | Done, ticked; test seen failing first |
| T032 `describeEntry` | Done, ticked; test seen failing first |
| T033 log reads | Done, ticked |
| T034 filter form, table | Done, ticked (see deviation 1) |
| T035 Activity log page, `loading.tsx`, `error.tsx` | Done, ticked |

All ran on the builder (Sonnet). None is tagged `[Rule]`, and no `[Rule]` code changed, so no Opus
subagent. T028 and T036 are left for the walkthrough.

Tab titles: Home and Activity log keep their `metadata` export. Home has no `error.tsx` of its own
(contract); each part has its own boundary.

Dataviz skill: ranked bars, one colour (`--color-accent`), 8px thick, rounded at the data end,
160px track, `aria-hidden`, every number as text in a text colour. No legend, axis or tooltip
(contract; this departs from the skill's default hover layer). Contrast of the accent on the
surface, worked out from the neutral theme's values: 17.2:1 light, 13.4:1 dark. The progress
meters are batch 04's, reused through `<NewHiresTable>`.

## 2. Files changed (`git status --short`)

```
 M app/(app)/activity-log/page.tsx
 M app/(app)/page.tsx
 M lib/data/onboarding.ts
 M specs/004-onboarding/delivery/log.md          (the coordinator's, not mine)
 M specs/004-onboarding/delivery/parking-lot.md
 M specs/004-onboarding/tasks.md                 (ticks only)
?? app/(app)/_home/        (overview.ts, my-tasks-part, balances-part, requests-part,
                            approvals-part, off-week-part, headcount-part, onboarding-part)
?? app/(app)/actions.ts
?? app/(app)/activity-log/error.tsx
?? app/(app)/activity-log/loading.tsx
?? components/activity/    (text.ts, text.test.ts, describe.ts, describe.test.ts,
                            log-filters.tsx, log-table.tsx)
?? components/home/        (text.ts, text.test.ts, part.tsx, part-boundary.tsx)
?? lib/data/activity.ts
?? lib/data/home.ts
```

(plus this report)

## 3. Test output

Before the code: `components/home/text.test.ts`, `components/activity/text.test.ts` and
`components/activity/describe.test.ts` each failed with `Test Files 1 failed (1)`, `Tests no tests`
(the module under test did not exist; for the two named, `Cannot find module './text'` and
`'./describe'`).

Final:

```
npm test        Test Files  47 passed | 1 skipped (48)
                Tests  1920 passed | 1 skipped (1921)
npm run lint    eslint, no output
npm run build   compiled; / and /activity-log among the routes
```

## 4. Questions (parked; none blocks)

1. **Links under an empty part.** "Open Approvals" and "Open Onboarding" also show when the list is
   empty (T025 says "otherwise"; the contract puts both "under the table"). Keep?
2. **Zero count.** With nobody onboarding, part 7 shows only "Nobody is onboarding right now.",
   not also "0 people are onboarding". Part 1 does the same, as 003's Approvals does. Keep?
3. **"had 1 days".** The contract writes "<n> people had <value> days"; I followed it. Parked.

## 5. Deviations from the task text

1. **T034: `log-filters.tsx` is a client component, not a server component.** Astryx fields hold
   their value in React state and need `onChange`, which a server component can't pass. It is still
   a plain GET form, as 002's `directory-filters.tsx` is. The page gives it a new key per filter set.
2. T022: `listMyTasks` rows also carry `managerId` and `sortOrder`, which the filter and the sort
   need.

Small choices the text did not fix: the filter form shows an upper-case actor id from a typed
address as chosen (batch 02 parking-lot line); a loading part has the hidden word "Loading", as the
`loading.tsx` files do.

## 6. For the coordinator's screen check

- Open `/` as Kabir, Arjun and Priya, and `/activity-log` as Priya (and as Arjun: refused).
- Compare Priya's headcount with the directory (147 people).
- Not seen on screen: the bars, the log filters (that the two date fields send `from` and `to`),
  the part error box and its "Try again".
- "Off this week" starts empty with the sample data. The log starts empty.
- "Approve" on Home changes the shared database; end with `npm run db:seed`.

## 7. Parking-lot ideas

Two added: "had 1 days"; the empty text on a log page past the end.
