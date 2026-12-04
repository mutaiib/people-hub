# Batch 06: builder report (002-people)

Asked for: the B6 catch-up, then T046 to T056 (US5 exit, US6 own phone and emergency contact). All
done. T046 to T056 are ticked; stopped after T056. Builder: Sonnet 5.5. Nothing committed. Data
changed during the browser checks; `npm run db:seed` was run last (activity log 0).

## 1. Tasks done

| Work | Who |
|---|---|
| B6: T039, T040, T043 and the `FormState` type (T036) `[Rule]` | fresh Opus subagent |
| B6: T002 (`messageText`), T035, T044 | builder (Sonnet) |
| T046 to T050: `decideExit`, `exitEmployee`, `exitEmployeeAction` `[Rule]` | fresh Opus subagent |
| T053, T054: `decideOwnContact`, `editOwnContact`, `editOwnContactAction` `[Rule]` | fresh Opus subagent |
| T051, T052, T055, T056 | builder (Sonnet) |

I ran the tests after each subagent and did not edit their code. The `speckit-git-commit` hooks
were not run (only the coordinator commits).

## 2. Files changed (`git status --short`)

```text
 M app/(app)/people/[id]/edit/page.tsx       B6 T044
 M app/(app)/people/[id]/page.tsx            T051, T055 (buttons)
 M app/(app)/people/actions.ts               B6, T050, T054
 M components/people/employee-form.tsx       B6 T035; ErrorSummary and useAttempt shared
 M components/people/text.test.ts            B6 T002
 M components/people/text.ts                 B6 T002
 M lib/data/people-changes.test.ts           B6, T048, T053
 M lib/data/people-changes.ts                T049, T054
 M lib/data/people.ts                        B6 T043
 M lib/domain/people-decisions.test.ts       B6, T046, T053
 M lib/domain/people-decisions.ts            B6, T047, T054
 M specs/002-people/delivery/log.md          not mine: coordinator
 M specs/002-people/tasks.md                 ticks only
?? app/(app)/people/[id]/contact/page.tsx    T055
?? app/(app)/people/[id]/exit/page.tsx       T051
?? components/people/contact-form.tsx        T055
?? components/people/exit-confirm.tsx        T051
```

Plus this report.

## 3. Test output

### Final

```text
npm test       Test Files  27 passed (27)
                    Tests  951 passed (951)
npm run lint   exit 0
npm run build  exit 0   (routes now include /people/[id]/exit and /people/[id]/contact)
```

Before this batch: 900 passed.

### Failing first

**B6, T039 → T040:**

```text
lib/domain/people-decisions.test.ts       Tests  7 failed | 23 passed (30)
 FAIL  ... > gives a loop and a role change with reports in one save each their own names (B6)
 FAIL  ... > accepts a job title change for an Employee who already has reports, role unchanged (B6)
 FAIL  ... > names the person by the stored name when a refused save also types a new name (B6)
lib/data/people-changes.test.ts           Tests  1 failed | 21 passed (22)   (Exited refusal, new names shape)
```

**B6, T002:**

```text
 FAIL  components/people/text.test.ts > messageText takes full names and cuts the first name itself (B6) > already_exited
AssertionError: expected 'Aditi Reddy has already exited.' to be 'Aditi has already exited.'
      Tests  2 failed | 5 passed (7)
```

`getEmployeeForEdit`'s two new fields have no unit test in the task; the browser check covers
them.

**T046 → T047:**

```text
 FAIL  lib/domain/people-decisions.test.ts > decideExit > refuses when there is no such person: not_found
TypeError: decideExit is not a function
      Tests  8 failed | 30 passed (38)
```

**T048 → T049:**

```text
 FAIL  lib/data/people-changes.test.ts > exitEmployee > a grant for another action throws before any query
 FAIL  ... > exitEmployee > the only report row loaded is Exited: the exit is saved (B3)
TypeError: exitEmployee is not a function
      Tests  13 failed | 22 passed (35)
```

**T053 → T054:**

```text
TypeError: decideOwnContact is not a function
TypeError: editOwnContact is not a function
 Test Files  2 failed (2)
      Tests  25 failed | 73 passed (98)
```

T050 and the contact action have no unit test in the tasks. The T050 subagent checked its action
with a throwaway test in the scratchpad, not in the repo (5 of 5).

## 4. Browser checks

Local app only (`npm run dev`, now stopped), auto-connect off, scripted. Session
`builder`; the "signed in elsewhere" and the late-refusal checks needed a second browser, session
`builder2`. The log was read from the database.

### B6

| Check | Result | Seen |
|---|---|---|
| Vikram: manager Arjun, role Employee, save | pass | Manager: "This would create a reporting loop: Arjun Mehta already reports up to Vikram Rao". Role: "**8** people report to Vikram. Give them a new manager first." The planner wrote 7; seeded Vikram has 8. Nothing saved |
| Manager no longer a valid choice (set by SQL) | pass | listed and selected; unchanged save adds no log row |
| Exited person's edit page | pass | heading kept above the message |

### T052 (exit)

| Check | Result | Seen |
|---|---|---|
| Priya line 12 (US5-2) | pass | Meera: "12 people report to Meera. Give them a new manager first.", no button |
| Priya line 13 (US5-1, US5-5) | pass | added a person and exited them: "Nisha has exited.", Exited, exit date 4 December 2026 (today), no buttons |
| Priya line 14 | pass | found only with the Exited filter |
| Priya line 15 (FR-018) | pass | edit address: "Nisha Test has exited. Their record can't be changed." |
| Priya line 16 (US5-3) | pass | moved Ananya's two reports one by one ("1 person reports to Ananya." in between), then exited Ananya |
| Priya line 17 (B3) | pass | Aditi not in Amar's reports, still names Amar; moved Amar's 8, then Amar exited |
| Exit while signed in (US5-4) | pass | Sara's browser: next link goes to `/sign-in`; Sara is not on the list |
| Exit log rows (US5-7) | pass | `status` and `exit_date` before and after; Sara's row also the two cleared sign-in list fields |
| Arjun and Sara type an exit address (US5-6) | pass | "You don't have access to this"; no "Exit employee" button on profiles |
| Refusal from the action | pass | a report came back while the confirm page was open: "1 person reports to Ananya. Give them a new manager first." above the form, with focus; nothing saved |
| Already Exited | pass | "Nisha has already exited.", no button |
| "Cancel" | pass | back to the profile, nothing saved |

### T056 (own contact)

| Check | Result | Seen |
|---|---|---|
| Sara line 12 (US6-1) | pass | "Contact details" and "Edit my contact details" |
| Sara line 13 (US6-2) | pass | "Contact details saved." and the new values; one log row with both before and after |
| Sara line 14 | pass | unchanged save: no notice, no log row |
| Sara line 15 (US3-5, US4-6, US5-6, US6-4) | pass | all four typed addresses: "You don't have access to this" |
| US6-3, extra fields posted (job title, role, manager, another id) | pass | Arjun's save changed only his phone; one log row holding only `phone` |
| Arjun types a report's contact address (US6-4) | pass | refused |
| Priya | pass | edits her own here; on Sara she has "Edit" and "Exit employee", no contact button; typed address refused |
| Phone of 31 characters | pass | "Phone must be 30 characters or fewer", values kept, focus on the summary |
| Unknown and badly formed id | pass | "Page not found" |

**Data changes:** contact edits for Sara, Priya and Arjun; one added person; manager moves for
Ananya's and Amar's reports; exits of the added person, Ananya, Amar and Sara; one SQL change
(Aditi Kumar's manager). Reloaded with `npm run db:seed` between the groups and at the end.

**Server log:** at server start, one `/api/status` 503 ("No answer within 3000 ms") and one
`CONNECT_TIMEOUT` to the database pooler on the sign-in page; both worked after. One "The
destination stream errored while writing data" during the report moves, as in batch 03; the page
that followed loaded. I did not prove the cause of either. Some saves took 6 to 8 seconds on the
dev server.

**Not checked in the browser:** HR exiting herself (Priya has reports), the `no_access` and
`not_found` messages inside a form, the error screens, keyboard-only use, narrow screens (T059).

## 5. Questions (for the planner)

1. `contracts/changes.md` §3, required tests, still says "the first name in
   `names.already_exited.first`". B6 says full name, and the code follows B6. Reword?
2. If HR exits someone between the guard's check and the lock, that person's contact save still
   goes through: `editOwnContact` has no status check. Should it refuse an Exited row?
3. A crafted contact (or edit) post that leaves a field out, or sends it twice, reads it as empty,
   so the save clears it. Only the sender's own permission applies. Keep?
4. After a refusal from the exit action, the confirm text and "Exit employee" stay under the
   message until the page is reloaded. The page's own refusal shows no button. Fine?

## 6. Deviations from the task text

1. **T052, T056: I did not tick `quickstart.md`.** My role file says never to edit it.
2. **T051, T055:** `ErrorSummary` and `useAttempt` are now exported from `employee-form.tsx`, so
   the three forms share one copy of "how errors show". The task names only the new files.
3. **T002 (B6):** `text.ts` takes the `MessageNames` type from `people-decisions.ts` instead of
   declaring its own.
4. **T047:** `ExitSet` is narrower than `Partial<EmployeeRow>`; **T054:** the contact update takes
   its column names from a fixed list.
5. **T050:** one `eslint-disable-next-line` for the two form arguments the task's signature names
   and the exit does not use.
6. **T052:** a second browser session (`builder2`), as "Exit while signed in" needs two.

## 7. Parking-lot ideas added

None.
