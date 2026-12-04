VERDICT: PASS

# Batch 04 review: 004-onboarding T002, T009 to T012, T018, and T017's list entry

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/004-onboarding`, on top of `2a99654`. I reviewed
the uncommitted changes only:
- `lib/data/onboarding.ts`;
- `components/onboarding/` (all six files);
- `app/(app)/onboarding/`: both pages, `actions.ts`, two `error.tsx` and two `loading.tsx`;
- the profile link in `app/(app)/people/[id]/page.tsx`;
- the one line in `tests/target-source.test.ts`;
- the ticks in `tasks.md`.

I read them against `contracts/routes.md` ("Addresses", "Error screens", "Browser tab titles",
"Text that phases 2 and 3 already hold", "Labels", "Onboarding", "One person's checklist",
"Profile", "Messages", "Actions"), `contracts/changes.md` §3, `contracts/permissions.md` and the
task texts. I did not read the rest of `specs/004-onboarding/delivery/`, `.delivery/` or
`.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` | 44 files pass, 1 skipped. 1891 tests pass. This includes 001's guard coverage, `target-source` (now with `lib/data/onboarding.ts`) and `write-coverage` |
| `npx tsc --noEmit` | ok |
| `npm run lint` | exit 0 |
| `npm run build` | Not run by me (it shares `.next` with the dev server). The builder reports exit 0, with both routes listed |
| Browser | Not run. That is T013 and T019, which are rightly open. No screen has been seen yet |

## Guard calls, page by page

| Address | As built | Contract |
|---|---|---|
| `/onboarding` | `authorize('section.view', onboarding)` first (`<NoAccess />`). When `user.status === 'onboarding'`: `employeeTarget(user.id)`, then `authorize('onboarding.view', target)`, then `getChecklist(grant, today)`. Then `authorize('onboarding.list', none)`, then `listNewHires(grant, today)`, without the user's own row when "My checklist" is shown | Same order. `user.id` comes from the gate, never from the address |
| `/onboarding/[id]` | `employeeTarget(id)` (null → `notFound()`), `authorize('onboarding.view', target)` (`<NoAccess />`), `getChecklist(grant, today)`. Then `section.view` onboarding, only to choose the back link | Same. `id` goes only to `employeeTarget` |
| `generateMetadata` on `[id]` | The same guard calls in the same order, then `getChecklist` for the name. Null target → "Page not found". Refused → `{}`, so the tab shows "PeopleHub" | Same |
| Profile link | One more `authorize('onboarding.view', target)` with the page's own target. The link shows only when that allows **and** the status is `onboarding`. It is the last entry, after "View leave" | Same. Nothing else on the profile changed |
| `completeTaskAction` | `typeof taskId === 'string' ? taskId : ''` goes to `onboardingTaskTarget` (null → `task_not_found`). Then `authorize('onboarding.complete_task', target)` (refused → `no_access`), then `completeTask(gate.grant, now)`. A refusal returns its key and `details`. `revalidatePath('/', 'layout')` runs before the redirect to `/onboarding/<target.employeeId>?notice=done` or `all_done` | Same. The redirect id is the target's id as stored, not the posted text |
| Buttons | Both pages call `filterCompletable(gate.user, tasks)` only when the person is Onboarding. Only an open task the filter kept gets `<CompleteButton>`, bound to `task.taskId`. An Active or Exited person gets no `renderAction`, so there is no last column | Same. The action asks the guard again whatever the page showed |

**Ids only from grants.**
- `listNewHires` checks `assertGrant(grant, 'onboarding.list')` and filters with
  `filterNewHires`.
- `getChecklist` takes its person only from `grantedEmployeeId(grant, 'onboarding.view')`.
- Neither takes an id parameter, and the scanner now checks the file (T017's list entry, added
  by Opus).
- Every query reads by one employee id or by the kept ids, so no template row is read.
- They return no phone, emergency contact or email.
- `join_date` and `due_date` are read as `::text`, and `doneAt` comes back as ISO text.
- The two reads in `getChecklist` run together on the shared client, outside any transaction.
  T009 allows this.

**An Exited former report.** `employeeTarget()` gives that person no manager, so their former
Manager gets `<NoAccess />` on `/onboarding/<id>`, as T011 says. No code was written for it.

## Tab titles and error screens

- `/onboarding` keeps `metadata` from `SECTIONS`, so the title is "Onboarding".
- `[id]` gives "<full name>'s checklist", or "My checklist" on the person's own, or "Page not
  found".
- `app/(app)/onboarding/error.tsx` ("We can't load onboarding.") and
  `app/(app)/onboarding/[id]/error.tsx` ("We can't load this checklist.") are `"use client"`
  files. Their props are `error` and `retry`, and "Try again" is `COMMON_TEXT.tryAgain`. A
  `diff` against `people/[id]/leave/error.tsx` shows only the import, the name and the title
  changed.
- Both `loading.tsx` files are skeletons, with phase 1's hidden "Loading" status.
- There is no form page and no confirm page, so no other `error.tsx` is needed.

## Screen text, word for word

I checked every string in `components/onboarding/text.ts` against `contracts/routes.md`. All of
them match:
- **Labels**: the owner labels; status through `STATUS_LABELS`; "63%"; "5 of 8 done";
  "None" / "<n> overdue"; "<title> (<owner>, due <date>)" / "No tasks left".
- **Onboarding**:
  - the headings "Onboarding", "My checklist" and "New hires";
  - the caption "New hires";
  - the six columns, with "Manager" after "New hire" for HR only;
  - "No manager" from `COMMON_TEXT`;
  - "No tasks";
  - the two empty texts, one per role.
- **The checklist**:
  - "Back to Onboarding" / "Back to Home";
  - "Joins on" / "Joined on", where the join date after today means "Joins";
  - the Exited and Active status lines;
  - the progress line "63%, 5 of 8 done[, n overdue]";
  - the columns "Task", "Owner", "Due", "Status", and "Actions" from 003's `LABELS`;
  - "Done by <name> on <date>", with the date in the company time zone through `todayInZone`;
  - the "Overdue" badge and "To do";
  - "Mark as done" and "Mark <title> as done";
  - the two empty texts;
  - the caption, which is the same as the heading.
- **Notices**: "Task marked as done." and "All tasks are done. <first name> is now Active.".
  Only those two values are read.
- **Profile**: "View onboarding checklist".
- **Messages**: the five keys word for word, typed as `Record<OnboardingMessageKey, …>` with the
  key list imported once. The `hire_not_onboarding` fallback is "This person is not onboarding.
  Their checklist can't change."

`text.test.ts` has every case T002 names. It failed first ("module not found") and now passes.

## T017

Ticked. `lib/data/onboarding.ts` is now in `PER_PERSON_FILES`, right after the file exists. A
fresh Opus subagent added it, as my batch 02 F2 asked, and `target-source` and `write-coverage`
pass.

## Findings

No HIGH findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | MEDIUM (carried from batches 01 and 02, still open) | `onboardingTaskTarget`; `contracts/permissions.md` "Exited people" | The "Mark as done" path is now built. A former Manager who posts the action for an Exited hire's `manager` task passes the guard and gets "<first name> has left the company…". Under 003's C3 rule they would get "You don't have access to this", as they already do on the page. Nothing is saved, and they can't reach the button through the screens. The stated reason ("as 003's `leaveRequestTarget()` does") is still false | The planner rules before T019's browser check, which tests "the exited employee" |
| F2 | LOW (contract gap, builder question 1) | `completeTaskAction`; routes.md "Messages" | The contract says the action adds the first name for `hire_not_onboarding` "from the checklist it has loaded", but the action loads no checklist, and the rule sends no name for that key. So the fallback "This person is not onboarding…" always shows. By FR-016 an Active person has no open task, so it shows almost never | The planner either drops the sentence or has `decideCompleteTask` send `fullName` for this key too, as it does for `hire_exited`. The second option is a one-line `[Rule]` change with a test. Don't add a second read in the action |
| F3 | LOW (to see in T013) | `[id]` page | The notice is a `Banner` placed under the heading and the back link, and the same text is also in a hidden `role="status"`. The contract says "at the top". Also, a screen reader may hear the text twice if the `Banner` has its own live role | Check the place and what a screen reader hears in T013. Keep whichever matches 003's Approvals notice |
| F4 | NIT | `checklist.tsx` | `doneByText(task.doneByName ?? "", …)` would print "Done by  on …" if the doer's row were missing. The foreign key prevents that | None needed |
| F5 | NIT | Builder deviation 1 | `employee_id in ${sql(ids)}` is used instead of `= any(…)`. It returns the same rows, and it is the form `lib/data/leave.ts` already uses | Accept |

## Note for the coordinator

The code is ready to commit. T013 and T019 (the browser checks) are next. They write to the
shared database, so reload the sample data at the end, as the builder notes. Get F1 and F2 ruled
before T019 if you can, because T019 checks the Exited line.
