VERDICT: PASS

# Batch 08 review: 004-onboarding T042a (E2), T043, with T013, T019, T028, T036, T039, T042

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/004-onboarding`, on top of `a0e1a8e`. I reviewed
the uncommitted changes only:
- `lib/auth/guard.ts` and `lib/auth/guard.test.ts`;
- `lib/data/onboarding-facts.ts`;
- the comment in `lib/data/employees.ts`;
- the ticks in `tasks.md`.

I read the builder report. I looked at the 67 screenshots in
`people-hub-media/phase-4/walkthrough/`: 20 at full size, and the rest on contact sheets. I did not
read the rest of `specs/004-onboarding/delivery/`, `.delivery/` or `.env*.local`. I changed no
code.

## What I ran myself

| Check | Result |
|---|---|
| T042a test-first: HEAD plus only the new `guard.test.ts`, in a separate worktree (removed afterwards) | **3 failed, 126 passed.** The three failures are exactly the ones the task names: "returns managerId null for a task of an Exited new hire who still has a manager", "refuses Arjun …", and Priya's `manager` case. The other six new cases already passed, so they pin what must not change |
| `npm test` on the change | 47 files pass, 1 skipped. 1931 tests pass |
| `npx tsc --noEmit` | ok |
| `npm run lint` | exit 0 |
| The test file's diff | 84 lines added, 0 removed. The mock's type gains an optional `hireStatus`, and no existing test changed |
| `npm run build`, `db:check`, the walkthrough | Not re-run by me. They write to the shared database, or clash with the dev server's `.next` |

## T042a ([Rule], E2, test-first on Opus)

The code is exactly what the task allows:
- **`onboarding-facts.ts`** adds `e.status as "hireStatus"` to the one query and
  `hireStatus: EmployeeStatus` to the type. Its comment now says the guard takes the manager out
  for an Exited new hire.
- **`onboardingTaskTarget`** adds the one line
  `const managerId = facts.hireStatus === "exited" ? null : facts.managerId;` and returns it. The
  old comment, which said the manager is kept "as `leaveRequestTarget()` does", is replaced by
  one naming the contract and E2. The target gains no field, and the tests pin that with
  `toStrictEqual`.
- **`employees.ts`** has "and their status" added to the comment.
- `can()`, the filters, `lib/domain/`, `onboarding-changes.ts`, the pages and the actions are
  untouched.
- The tests use the real `can()` and grants from `authorize()`.

The effect is the same as 003's C3:
- A former Manager is now refused at the guard for an Exited new hire's task, as they already
  are for the page (screenshot 41).
- Priya still passes the guard for that hire's `hr`, `it` and `manager` tasks, and the rule
  refuses with `hire_exited`.

**This closes my F1 from batches 01, 02 and 04.**

## T043: the walkthrough, against the evidence

The builder reports every part of quickstart sections 3 and 4 as Pass, with what was seen. The
screenshots agree with the report and with `contracts/routes.md`:

| Pictures | What I checked |
|---|---|
| 02, 04, 05 Kabir | Home shows only My tasks (own, "You", Overdue badge), the balances ("For 2026") and "You have no leave requests yet." The checklist shows "63%, 5 of 8 done, 1 overdue", the done-by lines and "Mark as done" only on his own open `new_hire` task. After marking: "Task marked as done.", "Joined on 24 November 2026" and 75%, 6 of 8 |
| 12 to 16 Arjun | Five parts. Approve from Home gives "Request approved.", and the count drops. "Off this week" before ("Nobody on your team …") and after (Sara, 4 December). The reject page goes back to Approvals |
| 23 to 26 Priya | Seven parts. "6 requests are waiting for you", 5 rows, "See all 6 in Approvals". My tasks holds only `hr`/`it` tasks, by due date. Headcount is 147: Engineering 39, Sales 33, Product 29, Operations 21, Finance 19, People 6, **the same as People's opening view (26)**. The bars are ranked in one colour with every number as text. "5 people are onboarding", with Manager, Progress, Overdue and Next task |
| 30, 31 | "All tasks are done. Kabir is now Active." and "Kabir has finished onboarding." at 100%. The two-tab click gives "This task is already done." in an alert under the button, and the button stays |
| 36 to 38 | The new hire with no manager: Priya gets "Mark as done" on the `hr`, `it` and both `manager` tasks, and none on `new_hire` (case 4). The Exited checklist: "Omar has left the company. Their checklist can't change." with no buttons |
| 41 | Arjun on an Exited former report: "You don't have access to this" |
| 45 to 58 Activity log | Kind labels, About lines and change lines in the contract's words. "Set days for everyone" reads "Leave type: Study leave", "Year: 2026" with no "x → x", and "Before: 147 people had no days set". The holiday add, change and remove are named. Phone shows only inside the contact-change entry. No ids. The filters by who, kind, today and a day with no match ("No activity matches these filters" and "Clear filters") work. A nonsense address shows the full list. Paging with size 3 gives "Page 1 · Older", then "Newer · Page 2 · Older", with the filter kept |
| 59, 63, 64 | One part fails alone ("Headcount by department": "Something went wrong" and "Try again"), and the other parts stay. The Approve refusal shows in the row. The unexpected Approve error stays inside "Waiting for your approval", as E2 now says in `contracts/routes.md` |
| 60 to 62, 54 | The three "We can't load …" screens and "Page not found" |

The **SC-006** count is 20 changes saved and 20 log rows, covering all 15 kinds, and the refused
click added none. That is a database count, so I can't see it in a picture. It matches the log
pages shown in 55 and 56, kind by kind.

The **T039 browser proofs** cover failure, loading, keyboard and focus, the refusals in
`role="alert"`, 320 px and rendered contrast. Two are reported as not done: a screen reader, and
an automated audit, which failed with a protocol error. The report says both plainly, so the
tick rests on manual checks. Acceptable for a demo, and recorded as F3.

So the ticks for T013, T019, T028, T036, T039, T042 and T043 match the evidence.

## A correction to my own earlier findings

My batch 05 F3 and batch 06 F1 said the builder's bar-contrast numbers (17.2:1 light, 13.4:1
dark) were wrong. **I was wrong.** I worked them out from `@astryxdesign/core`'s default
accent, `#0064E0`. But the app runs the neutral theme (`app/providers.tsx`,
`@astryxdesign/theme-neutral`), where `--color-accent` is `light-dark(#1b1b1b, #f1f1f1)` on a
surface of `#ffffff` / `#262626`. Those give about 17.2:1 and 13.4:1, exactly as reported, and
the screenshots show near-black bars. Please treat both of those findings as withdrawn.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (for the planner; a 003 design, not this batch's code) | Screenshots 45, 48, 50, 55, 56 | Each time the log's "When" is a minute earlier than the change's own time on the same row. "Completed an onboarding task" shows When "20:19" but "Done at … 20:20". Arjun's approval shows "20:14" but "Decided at … 20:15". The rejection shows "20:24" but "20:25". `created_at` is the database's `now()`, while `done_at` and `decided_at` are the app's `new Date()` (003 and 004 contracts). The pattern points to the laptop's clock running ahead of the database's. On the live site the two clocks are probably closer, but nothing makes them agree | Check one row on the live URL in T045. If it still differs, the planner chooses: accept it, or use the database time for `done_at` and `decided_at`. The second is a `[Rule]` change to 003's and 004's saves |
| F2 | LOW (process) | `quickstart.md` | T013 and T019 say "tick the lines of quickstart.md section 4". `quickstart.md` still has 62 empty boxes and none ticked. The report gives a pass for each part instead. In 003, ticking quickstart was accepted as a deviation from `builder.md` ("only `tasks.md`") | The coordinator says whether the boxes should be ticked. If so, it is a one-commit, checkbox-only change |
| F3 | LOW (to note before release) | T039 | No screen reader was used, and no automated WCAG audit ran (the tool failed). The roles, names and contrast were checked by hand | Accept for the demo, or run axe once from the command line before `release/0.4.0` |
| F4 | NIT | Screenshot 14 against 05 | The Home notice sits above heading 1, but the checklist notice sits below it (my batch 05 F6). Still as built | Optional |

## Note for the coordinator

- The batch is ready to commit.
- The walkthrough wrote to the shared database. The builder ran `db:seed` last (log 0, 150
  employees, 5 onboarding, 6 pending).
- After this, the open 004 tasks are T044 (owner) and the release checks (T045 live).
- F1 is worth one look on the live URL there.
