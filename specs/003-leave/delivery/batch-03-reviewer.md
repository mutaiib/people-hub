VERDICT: PASS

# Batch 03: reviewer report (003-leave)

Scope: T002, T015, T016, T017, T039, T040, and my batch 02 finding n1.

What I read:
- uncommitted changes only
- in `specs/003-leave/delivery/`, only the builder report
- the ticks in `tasks.md`

I did not open `.delivery/` or any `.env*.local` file. I ran no database command and no dev server.
I changed no code or spec.

Reviewer: Opus 5.5. No blockers and no majors. There is one minor finding (m1), which needs a
ruling from the planner, and three notes.

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 33 files, 1120 tests |
| `npm run lint` | pass |
| `[Rule]` | None of the six tasks is `[Rule]`. Nothing here changes `can()`, the guard, a domain rule or a write. The n1 test change (on T013, a `[Rule]` task) ran in a fresh Opus subagent. Its output shows both new cases failing against the loose `Number(text) === nextYear` version. **n1 is closed.** |
| Client boundary | `components/leave/*` imports only `components/people/text`, Astryx, and types or pure values from `lib/domain`. Nothing from `lib/data` or `lib/auth`. `text.ts` has no `"use client"`. |

## 2. Screen text against `contracts/routes.md`

I checked every string literal and template in `components/leave/text.ts` by script against the
quoted text in `routes.md`, treating `<…>` and `${…}` as blanks. Every string matched, except six
that the markdown wraps across two lines. I read those six myself:
- "Say why. <first name> will see this."
- the leave types note
- the "Set days" intro and note
- the holiday edit note
- the "remove holiday" text

All six match word for word. The `\"Set days for everyone\"` escape in the markdown is the same as
the code's quotes.

**Other points I checked by hand:**
- The status labels.
- "No limit", "No reason given" and "Actions".
- "No manager" comes from `COMMON_TEXT`, so it is not copied.
- The two My leave notices.
- All 13 tab titles.
- The 40 messages:
  - `over_balance` says "day" only when 1 day is available.
  - `approve_over_balance` uses `formatDays`, which gives the example "1 day of Annual … 2 days".
  - `year_not_allowed` and `holiday_year_not_allowed` take both years.

**The number and date helpers:**
- `formatNumber` gives "18", "0.5" and "-1".
- `formatDays` gives "1 day", and "<n> days" otherwise, so also "-1 days".
- `formatRequestDates` has all three forms: one day, a range, and a half day.
- `formatDate` and `firstName` come from `components/people/text.ts`. There is one copy, and the
  output is the same.

**`text.test.ts`** has every case that T002 lists.

## 3. Screens against `routes.md`

### My leave (T016, T017)

- **The page** (`app/(app)/my-leave/page.tsx`):
  - The guard calls run in the task's order: `section.view` my_leave, then `employeeTarget` for
    the signed-in person's id (from the guard, never from the address), then `leave.view`.
  - Then `today` (company time zone), then `parseYear`, then `getLeaveOverview(viewGate.grant,
    year)`. No id is passed.
  - It shows only the two known notices.
  - There is no "Apply for leave" button yet; T024 adds it.
  - The `metadata` export is kept.
- **`balance-cards.tsx`:**
  - Each card has a heading 3, then "Allocated", "Used", "Pending" and "Available", in that order.
  - The numbers have no "days".
  - "No limit" shows for allocated and available when there is no limit.
  - With no types, it shows "There are no leave types yet."
- **`year-switch.tsx`:**
  - Two links: `basePath`, and `?year=<next year>`.
  - The year in use has `aria-current="page"`. It is also bold and not underlined, so it does not
    rely on colour.
- **`request-table.tsx`:**
  - The six columns, plus the "Actions" column, labelled for screen readers only when
    `showCancel` is true. The caption is for screen readers.
  - Days use `formatDays`, and status shows as a badge.
  - **The "Decision" text:**
    - Approved: "Approved by …".
    - Rejected: "Rejected by …: <comment>".
    - Cancelled with a decider: "Approved by …".
    - Otherwise empty.

    That is correct, because `data-model.md:43` says cancelling keeps `decided_by`. So only a
    request that was approved first has a decider when it is cancelled.
  - **"Cancel request"** shows only for Pending, or Approved with a start date after `today`.
  - With `showCancel` false there is no last column.
- **`loading.tsx`** is a skeleton of the cards and table, with a "Loading" status for screen
  readers.
- **`error.tsx`** shows "We can't load your leave." and "Try again". It has the same shape and
  props (`error`, `retry`) as `app/(app)/people/error.tsx`.

### A person's leave (T039)

- **The page** (`app/(app)/people/[id]/leave/page.tsx`):
  - The guard calls run in order: `employeeTarget(id)` (null → `notFound()`), then `leave.view`,
    then `employee.view` with `getProfile(profileGate.grant)` for the name, then `parseYear`, then
    `getLeaveOverview(viewGate.grant, year)`.
  - `id` never reaches a data function.
  - It shows the back link "Back to <first name>'s profile", the heading "<full name>'s leave",
    and the year switch on `/people/<stored id>/leave`.
  - Below that: the cards, then the heading "Requests" with the caption "Requests".
  - There is no cancel column, and no apply button.
  - With no requests it shows "<first name> has no leave requests yet."
- **`generateMetadata`** makes the same calls in the same order. A missing person gives "Page not
  found". A refusal gives no title.
- **`error.tsx`** shows "We can't load this person's leave." and "Try again".

### Profile link (T040)

- **`app/(app)/people/[id]/page.tsx`** gains one call, `authorize('leave.view', target)`, and one
  entry in `buttons`.
- The link goes to `/my-leave` when the target is the signed-in person, and otherwise to
  `/people/<id>/leave`.
- There is no Exited filter, so HR sees the link on an Exited person's profile, as the task says.
- Nothing else on the profile changed.

## 4. `getLeaveOverview` against `contracts/changes.md` §3 and `data-model.md`

Checked against `data-model.md`, "What each screen reads", and the columns in
`supabase/migrations/20261203182555_foundation.sql`.

- **It takes no id.** It is `server-only` and gets the person from
  `grantedEmployeeId(grant, 'leave.view')`.
- **Every column name matches the schema.**
- **It reads:**
  - every leave type, by `sort_order` and then `name`
  - the person's allocations for `year`
  - every request of the person, joined to the type's name, with a left join for the decider's
    `full_name`, ordered `start_date desc, created_at desc`
  - holidays of `year` and of every year the requests touch
- **Types:** the `numeric` columns `days_per_year` and `days` are turned into numbers. `year` and
  `sort_order` are `smallint`, so they already come back as numbers.
- **Cards** come from `buildCards`. Each request gets its days from `countWorkingDays`. Nothing is
  stored, which matches FR-004.
- **No phone, emergency contact or email is selected.**
- **Running the reads together:** the three reads in `Promise.all` use the shared client outside a
  transaction. That is allowed by §3 ("They may be started together", `max_pipeline: 1`).

**Untested, as the brief says.** It has not yet run against a database. I read the two parts most
likely to fail at run time, and both look right:
- `extract(year from holiday_date)::text in ${sql([...])}`. The `postgres` package's `sql(array)`
  writes a list for `in`, and `extract(...)::text` gives "2026".
- `::text` on the two `date` columns, so the dates come back as `YYYY-MM-DD` text.

By `tasks.md:287`, its first real run is the walkthrough (T062), not T018 or T041 one by one.

## 5. Finding

**m1, T002 and Q2, minor. The planner should rule.** `components/leave/text.ts`, the `overlap`
entry in `MESSAGES`.
- **Problem:** `routes.md:390` says "You already have leave on <dates of the other request>".
  `routes.md:92` ("Dates of a request") defines how a half day reads: "3 March 2026 (half day)".
  But T002 builds the message only from `details.start` and `details.end`, and the code always
  passes `halfDay: false`. So a clash with a half day reads "3 March 2026", without "(half day)".
- **Who is right:** the builder followed T002 to the letter. The gap is between T002's wording
  and the routes label.
- **Fix:** the planner either adds `details.halfDay` to the `overlap` details, here and in
  `decideApply`'s refusal (`contracts/changes.md` §1), or rules that the plain date is enough.
- **Severity:** minor. The date shown is still right.

## 6. Notes (not findings)

1. **Builder Q1: `COMMON_TEXT` has no "Something went wrong".** T002's wording assumes an entry
   that does not exist. The builder's choice fits `routes.md` lines 37-49: the nine form pages
   render `app/(app)/error.tsx`, which writes those words, and the leave text file needs no copy.
   The planner may want to correct T002's wording.
2. **The cancel rule now has two copies.** `canStillCancel` in `request-table.tsx` repeats the
   cancel rule that `decideCancel` will hold (T035/T036). Today it matches the rule exactly, so
   hiding the link follows Constitution II ("hide only when the server would refuse anyway").
   When T036 lands, the planner may want the table to ask the domain rule, so the two can't drift
   apart. That is a parking-lot idea, not a change for this batch.
3. **The builder's deviations are sound.** These are: re-exporting `formatDate` and `firstName`
   rather than copying them, exporting `MESSAGE_KEYS` for the completeness test, "No reason given"
   for an empty reason, and the weekday comma written in code. Each stays inside the contract's
   words.
