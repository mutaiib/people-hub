VERDICT: PASS

# Batch 07 review: 003-leave screens (T023, T024, T031 to T033, T037, T046 to T048, T052 to T054)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/003-leave`. I reviewed the uncommitted changes
only. I read every new and changed file under `app/(app)/my-leave`, `app/(app)/approvals` and
`app/(app)/leave-settings`, the ten new files in `components/leave/`, and the new reads in
`lib/data/leave.ts`. I read them against `contracts/routes.md` (all of it),
`contracts/changes.md` §3, the task texts, the C1 planner notes and the builder report. I did not
read the rest of `specs/003-leave/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` (type check, then Vitest) | 37 files pass, 1 skipped. 1551 tests pass |
| `npm run lint` | exit 0 |
| `tasks.md` diff | Only the 12 ticks. T001, T002b and T030 are untouched |
| `npm run build` | Not run by me. A `next dev` server is running in this folder, and a build would overwrite its `.next`. The builder reports exit 0 |

None of the 12 tasks is `[Rule]`, and none of them changes `can()`, the guard, a rule or a
write. So Sonnet without an Opus subagent is right for this batch.

## Guard calls

Every page and action makes the calls in the "Addresses" and "Actions" tables, in that order:

| Where | Calls | Refused | Null target |
|---|---|---|---|
| `/my-leave` (button only) | existing calls, then `authorize('leave.apply', target)`, used only to show the button | button hidden | – |
| `/my-leave/apply` and `applyLeaveAction` | `requireUser`, `employeeTarget(user.id)`, `authorize('leave.apply')` | `<NoAccess />` / `no_access` | `notFound()` / `not_found` |
| `/my-leave/requests/[id]/cancel` and `cancelLeaveAction` | `leaveRequestTarget(id)`, `authorize('leave.cancel')` | `<NoAccess />` / `no_access` | `notFound()` / `not_found` |
| `/approvals` | `section.view` approvals, then `leave.list_pending` | `<NoAccess />` | – |
| `approveLeaveAction`, `rejectLeaveAction`, `/approvals/[id]/reject` | `leaveRequestTarget(id)`, `authorize('leave.approve' / 'leave.reject')` | `no_access` / `<NoAccess />` | `not_found` / `notFound()` |
| `/leave-settings` | `section.view` leave_settings, then `leave.configure` | `<NoAccess />` | – |
| Six settings pages and six settings actions | `authorize('leave.configure', none)` first | `<NoAccess />` / `no_access` | unknown id → `notFound()` |

The bound `requestId` in an action is used only to ask `leaveRequestTarget()`, and a value that
is not text becomes `""`. Who acts always comes from the grant.

## No id to a data function

I searched `app/` for every call to a leave read or change. Every person or request function gets
only the grant (plus `now`, `today` or the form values):
- `getApplyChoices(gate.grant, year)`, `getRequestSummary(gate.grant)`,
  `listPendingForApprover(grant)`;
- `applyForLeave`, `cancelLeave`, `approveLeave`, `rejectLeave`.

The only ids passed are leave type and holiday ids, to `getLeaveType`, `getHoliday`,
`editLeaveType`, `editHoliday` and `removeHoliday`. The contract allows these because they are
settings, not a person's data. `getLeaveType` and `getHoliday` return null for a non-UUID before
any query, as T046 and T052 say. The read functions match the §3 table: the grant, the actions,
and the C1 holiday years for `listPendingForApprover`. The tables declare their own row props.
No row type from `lib/data/leave.ts` is imported under `components/` (T031 sync).

## C1

- **Apply**: the redirect year is `yearOf` of the posted start date. It adds `year=` only for
  next year.
- **Cancel**: `getRequestSummary(gate.grant)` runs before `cancelLeave`. The year comes from its
  start date. When the summary is null, the action returns `not_found` (deviation 3).
- **Add and edit holiday**: `yearOf` of the posted date. Edit with no change goes to the same
  address with no notice.
- **Remove holiday**: `getHoliday` runs first. Null gives `holiday_not_found`, and `removeHoliday`
  is not called. The year comes from the holiday that was read. `removeHoliday` is unchanged.
- **Approvals list**: the holidays of every year in which a listed request starts.
- **Form field names** match the routes table:
  - apply: `leaveTypeId`, `startDate`, `endDate`, `halfDay` (`on`), `reason`;
  - reject: `comment`;
  - leave type: `name`, `daysPerYear`, `isPaid` (`paid` / `unpaid`), `isActive` (`on`, edit only);
  - set days: `leaveTypeId`, `year`, `days`;
  - holiday: `holidayDate`, `name`.

  The Astryx checkbox renders no `value` attribute, so it posts `on`. Each action reads only its
  own names, once each, as text.

## Screen text

Every string comes from `components/leave/text.ts`. This batch did not change it, and I checked
it word for word against `contracts/routes.md`: headings, buttons, links, help texts, notices (2
on Approvals, 6 on settings), table columns, captions, empty texts, screen reader labels
("Approve / Reject <full name>'s request", "Edit <name>", "Remove <name>"), "Actions", the
`Reason: …` line, the remove text with its weekday date, and all 41 messages. No string is
written inline in the new files. One reading note:

- `Button label` with `children` gives an `aria-label` of the label and shows the children. So
  "Approve" shows as the visible text, and its name for screen readers is "Approve <full name>'s
  request". The visible word starts the name, as WCAG asks.

Each screen against its contract section:
- **Apply**: the field order, the count in an `aria-live="polite"` region under the dates, help
  text under the count, "Send request" and "Cancel". With no active type, the text replaces the
  form.
- **Cancel**: the summary, then the text and the buttons only when it can be cancelled.
  Otherwise the `leave_started` or `not_cancellable` message.
- **Reject**: the summary and the reason line, then the form only for a Pending request.
  Otherwise the `not_pending` message.
- **Approvals**: the "Manager" column only for an HR Admin. A refusal shows under "Approve" in
  `role="alert"`.
- **Leave settings**: the two tables and the line under the leave types table. The holidays part
  has its own year switch.
- **The four forms**: "Nothing chosen at first" for paid. This year is chosen first for set days.
  The edit-only "Active" checkbox and the text above the buttons appear only on edit.
- **Confirm and reject forms after a form error**: the message only, with no text, field, button
  or second link. This is B7 and B8 behaviour.

## Tab titles

- **Fixed titles** use `export const metadata`: "Apply for leave", "Add leave type", "Set days for
  everyone" and "Add holiday".
- **Approvals and Leave settings** keep their phase 1 `metadata`.
- **The five `[id]` pages** use `generateMetadata`, with the page's own guard calls in the same
  order: cancel, reject, edit type, edit holiday and remove holiday. A null target, type or
  holiday gives `COMMON_TEXT.pageNotFound`. A refusal sets no title. Reject reads the first name
  with the same `getRequestSummary` and grant as the page.

## error.tsx and loading.tsx

- **The nine form and confirm pages** each have their own `error.tsx`. Each one is the
  `people/new/error.tsx` shape: a `"use client"` file that renders `app/(app)/error.tsx` with its
  props, and writes no text.
- **`/approvals` and `/leave-settings`** have their own `error.tsx` in the
  `app/(app)/people/error.tsx` shape. They show "We can't load the requests." and "We can't load
  the leave settings.", with "Try again".
- **Loading screens**: the two new `loading.tsx` files follow `people/loading.tsx`. The nine form
  pages have none of their own, as the contract says.

## Builder deviations (section 5)

| # | Deviation | Verdict |
|---|---|---|
| T024 | No count when the two years are more than one apart | Accept. Without it, a year typed as 9999 makes `countWorkingDays` loop for millions of days. The server refuses such dates anyway. The planner should write it into the contract (builder Q1) |
| T037 | `ConfirmForm` takes `children` for the text | Accept. It is how the text is hidden after a form error, as the contract asks |
| T037 | `cancelLeaveAction` returns `not_found` when `getRequestSummary` finds nothing | Accept. There is no year to redirect with. It matches what T054 says for holidays |

Q2 (help text only with the count) and Q4 (the shared error summary lives in `apply-form.tsx`)
are fine as built. Q4 is in the parking lot.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| R1 | LOW (doc) | `apply-form.tsx` `previewCount` | When the end date is before the start date, `countWorkingDays` gives 0. The live count then says "These dates have no working days. Choose other dates." The real problem is the order of the dates. This follows the contract word for word | Planner: hide the count when the end is before the start. Add this to the T024 note in the contract |
| R2 | LOW (doc) | Approvals "Available" | It is `balance().available` = allocated − used − pending, the card's definition (data-model line 31). Because the request itself is still pending, it is counted. Example: Sara has 3 days left and asks for 2, so the row shows "1 day" for a 2-day request, yet approving it succeeds (0 + 2 ≤ 3). An approver may think it won't fit. This is as specified | Planner: decide whether the column should leave out the row's own request, or be named so its meaning is clear. No code change until then |
| R3 | NIT | cancel `generateMetadata` | If the target exists but `getRequestSummary` returns null, the tab says "Cancel this request?" while the page says "Page not found". This can't happen today: requests are never deleted | None |
| R4 | Not verified | whole batch | Not checked by the builder or by me: any successful save; a refused approval in a row; the loading and error screens; "Set days for everyone" against the real database. The C1 planner asked for one save of that in the coordinator's screen check. The builder's browser look also overlapped the `test:race` run | Do the coordinator's screen check before batch 10. Include one "Set days for everyone" save and one approval of each kind |

## Note for the coordinator

`specs/002-people/delivery/log.md`, `specs/003-leave/delivery/log.md` and
`specs/003-leave/delivery/t002b-t030-builder.md` are also uncommitted. The builder says they are
not from this batch. Keep them out of this batch's commit unless you mean to include them.
