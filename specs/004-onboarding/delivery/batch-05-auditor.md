VERDICT: IN SCOPE

# Audit: 004-onboarding batch 05 (T022-T027, T031-T035)

2026-12-04. Branch `feature/004-onboarding`, HEAD `7031266`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 05 builder report.
(Three of my commands also named `log.md` or `parking-lot.md` there. None showed any content; the
permission check refused the last, and I ran the rest of it without that file.)

**One thing to know: changed phone and emergency contact values do show in the log. The spec asks
for that (see below).**

## What I ran

- `npm test` (database variables unset): 1920 passed, 1 skipped. `npm run lint`: clean.
- Not run: `build`, the browser, anything against the database. As the builder says, the five new
  queries have never run against real data.

## Scope and process

- New: Home parts in `app/(app)/_home/`, `app/(app)/actions.ts`, `components/home/`,
  `components/activity/`, `lib/data/home.ts`, `lib/data/activity.ts`, the log's `loading.tsx` and
  `error.tsx`. Changed: the Home and Activity log pages; `listMyTasks` added to
  `lib/data/onboarding.ts`.
- No rule, guard, permission, write, migration, package or 003 file change. `tasks.md`: ticks
  only. No `[Rule]` task.
- Tests for T023, T031 and T032 are reported failing first (module missing).

## Checks

| Check | Result |
|---|---|
| Home guard calls | In T027's order. A refused part is not rendered. The id comes from the guard. "Onboarding in progress" needs `home.view_company`, then `onboarding.list` |
| Each part fails alone | Every part is wrapped by `<Part>`: heading, `PartBoundary`, `Suspense`. "Try again" refreshes and clears. The two leave parts share one read, so they fail together. By code only, not seen |
| `_home/` and `components/` split | Parts that read data are in `app/(app)/_home/`. Nothing in `components/home` or `components/activity` imports `lib/data` or `lib/auth` |
| Reads | Each starts with `assertGrant` for its own action; Home rows go through the guard's filters. No leave type or reason in "Off this week" |
| Approve from Home | `leaveRequestTarget`, `leave.approve`, then 003's `approveLeave(grant, now)`: the same one-transaction save. No new write. 003's `<ApproveButton>` and `DecisionState` |
| `describeEntry` and log text | Kinds, "About", field labels, value formats, change lines, paging and empty texts match the contracts. All required test cases I compared are there |
| Home text | Matches `contracts/routes.md` |
| Filters | A GET form to `/activity-log` with `actor`, `kind`, `from`, `to`. The date fields are native date inputs, so they send `YYYY-MM-DD` (checked in the Astryx source, not in a browser) |
| Log reads | Parameters only, no filter value in the SQL text; 51 rows for "older"; nothing writes or deletes |
| Error screen, tab titles | "We can't load the activity log." with "Try again"; both pages keep `metadata` |

## Phone and emergency contact

- The name lookups read only `id` and `full_name` from people. No read in this batch selects
  phone, emergency contact or work email from a person's record.
- An entry that itself holds a changed phone or emergency contact shows those values, with the
  labels "Phone" and "Emergency contact". The 004 spec ("Contact details in the log"),
  `data-model.md` and 002 all say so; the screen is HR Admin only. If the owner wants none shown,
  that needs a spec change first.

## For the coordinator (none changes the verdict)

1. T034 says `log-filters.tsx` is a server component; it is a client component, as 002's
   directory filters are. Disclosed, and ticked. Accept it or correct the task text.
2. T022 says the headcount "must give" 147 and the six department numbers. That is not checked
   yet. Check it in T028 before relying on the tick.
3. Not seen on screen: the bars, the part error box and its "Try again", the filter form.
4. Builder questions 1 and 2 (links under an empty list; no "0 people are onboarding") agree with
   the task text. "had 1 days" follows the contract's pattern; fix it in the contract if wanted.
5. A page past the end of the log (`?page=99`) says "No activity yet…" although there is
   activity. It follows the contract's wording ("No rows"); the builder parked it.
6. The walkthrough changes the one shared database, which the live site also uses. End with
   `npm run db:seed`.
