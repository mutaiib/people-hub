VERDICT: PASS

# Batch 05 review: 004-onboarding T022 to T027 (Home) and T031 to T035 (Activity log)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/004-onboarding`, on top of `7031266`. I reviewed
the uncommitted changes only:
- `lib/data/home.ts` and `lib/data/activity.ts`;
- `listMyTasks` in `lib/data/onboarding.ts`;
- `app/(app)/page.tsx`, `app/(app)/actions.ts` and `app/(app)/_home/` (8 files);
- `components/home/` (4 files) and `components/activity/` (6 files);
- `app/(app)/activity-log/`: the page, `error.tsx` and `loading.tsx`;
- the ticks in `tasks.md`.

I read them against:
- `contracts/routes.md` ("Home" parts 1 to 7, "Activity log", "Kinds of change", "About",
  "Field labels", "Values", "Actions");
- `contracts/changes.md` §3 and §4;
- `data-model.md` (contact details);
- `spec.md` ("Contact details in the log");
- 003's approvals action and `leave-settings.ts`.

I did not read the rest of `specs/004-onboarding/delivery/`, `.delivery/` or `.env*.local`. I
changed no code.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` | 47 files pass, 1 skipped. 1920 tests pass. This includes `no-public-env` ("no component or client file imports from lib/data or lib/auth"), `target-source`, `write-coverage` and `log-kinds` |
| `npx tsc --noEmit` | ok |
| `npm run lint` | exit 0 |
| 5 mutations to `describe.ts`, in a separate worktree (removed afterwards) | **All caught**: a same value shown as "x → x"; `status` read the same on every entry; a holiday named from `after` only; hidden keys shown; an unknown person shown as its id |
| `npm run build` | Not run by me (it shares `.next` with the dev server). The builder reports exit 0 |
| Database and browser | Not run. No new query has run against real data. This is T028 and T036, which are open |

## Home: each part guarded, and each part failing alone

**The page** (`app/(app)/page.tsx`):
- `section.view` home comes first (`<NoAccess />`).
- Then the guard calls run in T027's order:
  1. `leave.list_pending`;
  2. `onboarding.list_my_tasks`;
  3. `employeeTarget(user.id)` and `leave.view`;
  4. `leave.list_off_week`;
  5. `home.view_company`, and `onboarding.list` only when that allows.
- `user.id` comes from the gate. A refused part is not rendered at all.
- Each part gets only its own grant as a prop. Parts 3 and 4 share the one `leave.view` grant, as
  the contract says.
- `metadata` is kept, so the tab title is "Home".
- Home has no `error.tsx`.

**The reads check their own grant.**
- `listPendingForApprover` (003): `leave.list_pending`.
- `listMyTasks`: `onboarding.list_my_tasks`, then `filterCompletable`.
- `getLeaveOverview` (003): `leave.view`.
- `listOffThisWeek`: `leave.list_off_week`, then `filterOffWeek`.
- `getHeadcount`: `home.view_company`. It does not call 002's `listDepartmentCounts`.
- `listNewHires`: `onboarding.list`.

No read takes an id. `loadOverview` wraps `getLeaveOverview` in React's `cache` for one load
only, keyed on the one grant object.

**Failing alone.**
- `<Part>` is a `<section>` with heading 2, and inside it `<PartBoundary>` around `<Suspense>`
  with a skeleton.
- `<PartBoundary>` is a client error-boundary class. It shows "Something went wrong" inside
  `role="alert"`, with "Try again" from `COMMON_TEXT.tryAgain`. "Try again" calls
  `router.refresh()` and clears the error in one transition.
- An error thrown by an async server part inside it is caught there, not by `app/(app)/error.tsx`.
  This is the same way Next's own `error.tsx` boundary works.
- Not yet seen on screen (builder section 6): T028 should break one part on purpose, for example
  by throwing in one read in dev, and watch the others stay.

**The `_home/` and `components/home/` split.**
- All seven parts and `overview.ts`, which read data or take a `Grant`, are in
  `app/(app)/_home/`.
- `components/home/` holds only `text.ts`, `part.tsx` and `part-boundary.tsx`.
- `components/activity/` imports only `lib/domain/` and other components.
- No file under `components/` imports `lib/data` or `lib/auth`. The existing test enforces this,
  and it passes.

**Approve from Home reuses 003's one-transaction approve.** `approveFromHomeAction` is line for
line 003's `approveLeaveAction`, except for the redirect:
1. `leaveRequestTarget(typeof requestId === 'string' ? requestId : '')`, where null gives
   `not_found`;
2. `authorize('leave.approve', target)`, where a refusal gives `no_access`;
3. 003's `approveLeave(gate.grant, now)`, the transaction with its balance check under lock 7003,
   which batch 05 of 003 reviewed. No id is passed;
4. a refusal returns its keys and `details` as 003's `DecisionState`;
5. on success, `revalidatePath('/', 'layout')`, then `/?notice=approved`.

The part uses 003's `<ApproveButton action fullName>` unchanged, with the "Reject" link and its
label as the child. No 003 file changed.

**The rest of Home, checked against the contract:**
- **Part 1**: the count line from 003's `waitingCount`; the first 5 rows; the columns and caption
  from `APPROVALS_TEXT`; "No limit" for a null Available; "See all <n> in Approvals" above 5,
  otherwise "Open Approvals".
- **Part 2**: "Task", "For", "Due"; "You" for an own task; the "Overdue" badge; a link to
  `/onboarding/<employee id>`; sorted by `sortOpenTasks`.
- **Part 3**: "For <year>", with the year from `yearOf(todayInZone(...))`, and 003's cards.
- **Part 4**: the first 5 rows in 003's `RequestTable` with `showCancel={false}`, "See all my
  leave", and 003's empty text.
- **Part 5**: the week line, "Employee" and "Dates", 003's `formatRequestDates`, and the empty
  text by role.
- **Part 6**: the headline from `peopleCount(total)`; the note; "Department" and "People"; one
  accent-colour bar per department in a fixed 160 px track, rounded at the end, `aria-hidden`,
  and none for 0; the number as text in the text colour. There is no axis, legend or tooltip.
- **Part 7**: `onboardingCount`, the HR `<NewHiresTable>`, "Open Onboarding", and "Nobody is
  onboarding right now."

## Activity log

**The guard and the reads.**
- `section.view` activity_log, then `activity_log.view`, with `<NoAccess />` for either.
- `parseLogFilters`, then `listActivity` and `listLogActors` side by side. Both check
  `activity_log.view`.
- Every filter goes in as a parameter, through fragments. The SQL never holds a filter value.
- The order is `created_at desc, id desc`, with `limit 51`, `offset (page − 1) × 50`,
  `hasOlder`, and `createdAt` as ISO text.
- There are at most five name reads. Four run side by side, then the employees read, which needs
  the requesters and new hires. Ids are kept only if they match `UUID_PATTERN`. The task read
  says `employee_id is not null`.
- Nothing writes.

**Phone and emergency contact.**
- No read in this batch selects `phone`, `emergency_contact` or `work_email`:
  - the log's name read takes only `id, full_name`;
  - the actors read takes only `id, full_name`;
  - Home's reads take none of them.
- The only way a phone or emergency contact reaches the screen is a log entry that itself holds a
  changed value, through its `before` or `after`. `spec.md` ("Contact details in the log") and
  `data-model.md` allow exactly this, for HR Admins only.

**The filters are a GET form.**
- It is `<form method="get" action="/activity-log">` with a hidden legend, "Filter the log".
- The fields are:
  - "Who did it" (`actor`), with "Anyone" first;
  - "Kind of change" (`kind`), with "Any change" first and then the 15 `LOG_KINDS` labels in
    order;
  - "From" (`from`) and "To" (`to`).
- Then "Apply filters", and "Clear filters" only when a filter is on.
- The fields start from the filters in use. The page keys the form by the filters.
- It is a client component, not the server component T034 asked for (builder deviation 1). The
  reason holds: Astryx fields need `onChange`, and 002's `directory-filters.tsx` is a client GET
  form too. It is still a plain GET, so it adds no action and no write. **Accept.**

**`describeEntry` against `contracts/changes.md` §4 and routes.md:**
- **The 15 kind labels and "Other change"**: word for word.
- **Field labels**: all 33 are word for word. Unknown keys become "Some new key". The five
  hidden keys are left out.
- **Values**:
  - person keys give the name, or "Unknown person";
  - an empty `manager_id` gives "No manager";
  - department and leave type give the name or their fallback;
  - `role` uses 002's labels;
  - `status` uses the employee labels on an `employee` entry and the request labels on a
    `leave_request` entry;
  - `employee_status` uses the employee labels;
  - dates and date-times are formatted;
  - Yes/No, Paid/Unpaid and Active/Off;
  - an empty `days_per_year` gives "No limit";
  - `previous` gives "<n> people had <v> days; … had no days set";
  - any other empty value gives "Empty".
- **About**: all seven forms and their fallbacks. A `leave_allocation` id is split at `:`. A
  holiday is named from `after.name`, then `before.name`.
- **Changes**: the keys of `after`, then those only `before` has. A value that is the same on
  both sides is one value, so "Set days for everyone" shows "Leave type: Annual", not
  "Annual → Annual".
- **The table** has the arrow line with hidden "changed to", and the one-value forms.
- **Paging**: "Newer", "Page <n>" and "Older" keep the filters. There is no "Newer" on page 1.
- **The two empty texts** are there, with "Clear filters".
- No control changes or removes an entry.
- All 11 required test cases are there (12 tests), and they all pass.
- `formatDateTime('2026-12-04T20:00:00.000Z', 'Asia/Kolkata')` gives "5 December 2026, 01:30".

**Tab title and error screen.** `metadata` is kept, so the title is "Activity log".
`activity-log/error.tsx` shows "We can't load the activity log." and "Try again", in 003's shape.
The `loading.tsx` is a skeleton.

## Findings

No HIGH or MEDIUM findings in this batch's code. Batch 01 F1 (Exited new hire's task target) is
still open with the planner, and this batch does not touch it.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (to check on screen, T036) | `components/activity/log-filters.tsx` | Nothing proves yet that the form really sends `actor`, `kind`, `from` and `to`. `Selector` uses `htmlName`, as 002 does. `DateInput` gets `name` through a spread, because its props type leaves it out. If `DateInput` does not pass `name` to a real `<input>`, the date filters silently do nothing. The builder flags this too | In T036, apply each filter and read the address. If `from` or `to` is missing, the fix is a hidden input per date, which is not a `[Rule]` change |
| F2 | LOW (contract gap) | `describe.ts` "About" for `holiday`; 003 `decideEditHoliday` | 003 logs only the changed fields of a holiday edit. A date-only edit has no `name` on either side, so its About is "A holiday", not the holiday's name. This follows the contract exactly, but the fallback will show for a normal edit | The planner chooses: accept, or add a holiday read to `loadNames` (a sixth read, which needs a contract change), or have the rule log `name` on both sides. That rule is 003's `[Rule]` code. Not for this batch |
| F3 | LOW (report accuracy) | Builder report, "Dataviz skill" | The report says the accent bar has 17.2:1 contrast in light and 13.4:1 in dark. Worked out from Astryx's own tokens, `#0064E0` on `#FFFFFF` is about 5.4:1, and `#0171E3` on the dark card `#1F1F22` is about 3.5:1. Both still pass 3:1 for a non-text mark, and the bars are `aria-hidden` with the number as text. So there is no accessibility fault, but the stated numbers are wrong | Correct the numbers in the report or the walkthrough notes. Check the dark-mode bar by eye in T028 |
| F4 | LOW (builder questions 1 and 2) | Parts 1 and 7 | "Open Approvals" and "Open Onboarding" also show under an empty part, and part 7 has no "0 people are onboarding" line. The contract is silent on the empty case. Both are reasonable and match 003 | The planner confirms, or leaves them as built |
| F5 | NIT (builder question 3, parked) | `previousText` | "1 people had 1 days" can't happen, because the count goes through `peopleCount`. But a value of 1 gives "had 1 days", as the contract's words say | Parked. Fine |
| F6 | NIT | Home against the checklist | Home's notice `Banner` sits above heading 1, but on `/onboarding/[id]` (batch 04) it sits below. Both are "at the top" | Make them the same in the T028 or T036 UI pass |

## Note for the coordinator

The code is ready to commit. T028 and T036 must still check, against the real database:
- the headcount against the directory (147; 39, 33, 29, 21, 19, 6);
- a part failing alone;
- the filter fields in the address (F1);
- the bars in dark mode (F3).

"Approve" on Home writes to the shared database, so reload the sample data afterwards.
