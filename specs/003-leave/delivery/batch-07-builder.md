# Batch 07 builder report: 003-leave screens (US2, US3, US4, US6, US7)

Branch: `feature/003-leave`. Nothing committed.

## 1. Tasks done

T023, T024, T031, T032, T033, T037, T046, T047, T048, T052, T053, T054 (ticked in `tasks.md`),
in that order, with amendment C1.

- None is tagged `[Rule]`, and no part of the work changed a rule, the guard or a write. **No Opus
  subagent was used.** The pages and actions only call the guard and tested functions.
- None of the 12 tasks asks for tests, so I added none.
- C1: form fields use the contract's names; apply takes the redirect year from the posted start
  date; cancel reads `getRequestSummary` first; add and edit holiday use the posted date; remove
  reads `getHoliday` first; the Approvals list loads the holidays of every year in which a listed
  request starts.
- I did **not** tick T001, T002b or T030. `t002b-t030-builder.md` says they can be ticked "with
  batch 07's tasks.md", but they are not mine and my instruction did not name them.

## 2. Files changed

`git status --short -uall`. The two `delivery/log.md` files and `t002b-t030-builder.md` are not
mine.

```text
 M app/(app)/approvals/page.tsx
 M app/(app)/leave-settings/page.tsx
 M app/(app)/my-leave/page.tsx
 M lib/data/leave.ts
 M specs/002-people/delivery/log.md
 M specs/003-leave/delivery/log.md
 M specs/003-leave/delivery/parking-lot.md
 M specs/003-leave/tasks.md
?? app/(app)/approvals/[id]/reject/error.tsx
?? app/(app)/approvals/[id]/reject/page.tsx
?? app/(app)/approvals/actions.ts
?? app/(app)/approvals/error.tsx
?? app/(app)/approvals/loading.tsx
?? app/(app)/leave-settings/actions.ts
?? app/(app)/leave-settings/allocations/error.tsx
?? app/(app)/leave-settings/allocations/page.tsx
?? app/(app)/leave-settings/error.tsx
?? app/(app)/leave-settings/holidays/[id]/edit/error.tsx
?? app/(app)/leave-settings/holidays/[id]/edit/page.tsx
?? app/(app)/leave-settings/holidays/[id]/remove/error.tsx
?? app/(app)/leave-settings/holidays/[id]/remove/page.tsx
?? app/(app)/leave-settings/holidays/new/error.tsx
?? app/(app)/leave-settings/holidays/new/page.tsx
?? app/(app)/leave-settings/loading.tsx
?? app/(app)/leave-settings/types/[id]/edit/error.tsx
?? app/(app)/leave-settings/types/[id]/edit/page.tsx
?? app/(app)/leave-settings/types/new/error.tsx
?? app/(app)/leave-settings/types/new/page.tsx
?? app/(app)/my-leave/actions.ts
?? app/(app)/my-leave/apply/error.tsx
?? app/(app)/my-leave/apply/page.tsx
?? app/(app)/my-leave/requests/[id]/cancel/error.tsx
?? app/(app)/my-leave/requests/[id]/cancel/page.tsx
?? components/leave/allocation-form.tsx
?? components/leave/apply-form.tsx
?? components/leave/approvals-table.tsx
?? components/leave/approve-button.tsx
?? components/leave/confirm-form.tsx
?? components/leave/holiday-form.tsx
?? components/leave/holidays-table.tsx
?? components/leave/leave-type-form.tsx
?? components/leave/leave-types-table.tsx
?? components/leave/reject-form.tsx
?? specs/003-leave/delivery/batch-07-builder.md
?? specs/003-leave/delivery/t002b-t030-builder.md
```

## 3. Checks

`npm test` (type check, then Vitest), after the last code change:

```text
 Test Files  37 passed | 1 skipped (38)
      Tests  1551 passed | 1 skipped (1552)
```

`npm run lint`: exit 0. `npm run build`: exit 0, 17 of 17 pages generated; all the new routes are
listed. No `db:migrate`, no `db:seed`, no `test:race` from me.

### Quick look in the browser

I used the `next dev` server that was already running on port 3000, and left it running.
No change was saved. The one form I sent was an empty apply form, which is refused.

| Seen | Result |
|---|---|
| Sara: My leave with the "Apply for leave" button; apply form; cancel page of a Pending request | As the contract. Tab titles right |
| Sara: live count, 24 to 29 December 2026 | "This request uses 3 working days" (25 December is a holiday) |
| Sara: empty apply form sent | "Check the fields below and try again.", field messages, focus on the summary |
| Sara: `/approvals`, `/leave-settings` | "You don't have access to this" |
| Arjun: Approvals (no "Manager" column, count, screen reader labels on "Approve" and "Reject"); reject page | As the contract |
| Priya: Approvals with "Manager"; Leave settings, both years, a notice; add and edit type (filled in); set days; add holiday (text only); edit and remove holiday | As the contract |
| Unknown or badly formed ids (cancel, reject, edit type) | "Page not found", in the tab too |

- **Not looked at**: any successful save, a refused approval, a person's leave page (built
  earlier), the loading and error screens. "Set days for everyone" has still not run against the
  real database (C1, section 5).
- **My look overlapped the other builder's `test:race` run**, so some of what I saw included its
  "ZZ race test" type (and probably extra Pending requests). Its closing reload replaces them. My
  reads and the refused form saved nothing.
- The dev console showed "Failed to execute 'measure' on 'Performance': 'CancelRequestPage'
  cannot have a negative time stamp" (and the same for `RejectPage`). I think it is a development
  mode timing message around "Page not found"; I did not confirm that. Worth a look in batch 10.

## 4. Questions (parked; none blocks)

| # | Question | As built |
|---|---|---|
| Q1 | The live count "shows when both dates pass `isCalendarDate`". A native date field passes through years such as 0002 while one is typed, and an end year of 9999 would make `countWorkingDays` run for millions of days and then throw. Should the contract limit the count? | No count when the two years are more than one apart (see 5) |
| Q2 | "Help text under the count": always, or only with the count? | Only with the count |
| Q3 | The confirm form must hide the page's text after a form error, but T037 lists only four props | The text is passed in as the form's children (see 5) |
| Q4 | The shared error summary for the leave forms has no file of its own in the plan | `LeaveErrorSummary` and `useAttempt` are exported from `components/leave/apply-form.tsx` and used by the other forms |

## 5. Deviations from the task text

| Task | Deviation | Why |
|---|---|---|
| T024 | The count is also hidden when the start and end years are more than one apart | Stops the page stalling or crashing while a year is typed (Q1). The server refuses such dates anyway |
| T037 | `ConfirmForm` takes `children` beside the four named props | "Confirm cancel" and "Confirm remove": after a form error, the message only, no text (Q3) |
| T037 | `cancelLeaveAction` answers `not_found` if `getRequestSummary` finds nothing | The task does not say; there is no year to redirect with. T054 says the same for holidays |

## 6. Parking-lot ideas added

One line: one shared form helper and error summary for the people and leave forms.

Stopped after T054. The optional commit hooks before and after implement were not run.
