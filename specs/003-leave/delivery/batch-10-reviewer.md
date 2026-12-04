VERDICT: PASS

# Batch 10 review: 003-leave T061a (C3) and the phase walkthrough T062 (with T018, T025, T034, T038, T041, T049, T055)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/003-leave`. I reviewed the uncommitted changes
only:
- `lib/auth/guard.ts`, `lib/auth/guard.test.ts` and `lib/data/leave-facts.ts`;
- the ticks in `tasks.md` and `quickstart.md`.

I read the builder report and looked at all 13 screenshots in
`people-hub-media/phase-3/walkthrough/`. I did not read the rest of `specs/003-leave/delivery/`,
`.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| Test-first: HEAD plus only the changed `guard.test.ts`, in a separate worktree (removed afterwards) | 3 failed, 85 passed. The failures are "returns managerId null for a request of an Exited person who still has a manager" and "refuses Arjun leave.approve / leave.reject of his Exited former report's request". This is exactly the set the task predicts and the report shows |
| `npm test` on the change | 37 files pass, 1 skipped. 1560 tests pass |
| `npm run lint` | exit 0 |
| `quickstart.md` diff (word level) | Only checkbox changes: 59 `[ ]` → `[x]`. No other word changed. Section 4 now has 0 open boxes and 59 ticked |
| `tasks.md` diff | Only ticks: T018, T025, T034, T038, T041, T049, T055, T061a, T062. T063 and T064 stay open |
| `npm run build`, `db:check`, `test:race`, the walkthrough | Not re-run by me. They reach the shared database, or would clash with the running dev server's `.next` |

## T061a ([Rule], C3, test-first on Opus)

The code is exactly what the task allows, and nothing more:
- `lib/data/leave-facts.ts` adds `e.status as "requesterStatus"` to the one query and
  `requesterStatus: EmployeeStatus` to the type. Its doc comment no longer says "three facts", and
  no "three facts" comment is left anywhere in `lib/`, `app/` or `tests/`.
- `leaveRequestTarget` adds the one line
  `const managerId = facts.requesterStatus === "exited" ? null : facts.managerId;`. Its comment
  names the contract, as `employeeTarget` has, and it returns that `managerId`. The target keeps
  the same four fields, and the test pins that with `toStrictEqual`.
- `can()`, `filterDecidable`, `lib/domain/`, the pages, the actions and the existing tests are
  untouched. The only change to the test file outside the new `describe` is the mock's type, which
  gains an optional `requesterStatus`.

The five named tests are there, with the task's exact names. Each is run with the real `can()`.
Five cases already passed before the code, because they pin what must not change: Active and
Onboarding keep the manager, Arjun is allowed while Sara is Active, and Priya is allowed for the
Exited person (the rule refuses her later).

The effect is what C3 wants. For a request of an Exited person:
- Arjun's `leave.approve` and `leave.reject` are refused at the guard, so the reject page and the
  approve action give "You don't have access to this".
- HR still reaches the rule's `requester_exited`.
- `leave.cancel` is self only, so it is unaffected.

The report says an Opus subagent did it. I can't check the model from the files. The red-then-
green order is confirmed by my own run.

This closes my batch 09 R1 (spec against contract on Exited requesters).

## T062 and the story ticks: do they match the evidence?

The report lists every part of quickstart section 4 as Pass, with what was seen. The four commands
and the race test passed: 100 rounds in 534 s, then the seed, with the same checksum as before.
The database checks of the stories are reported: US2-11, US3-15, the US4 cancel row, US6-9
(`people_changed`) and the three US7 rows. The two "Exited requester" boxes (C3) were done last.
Each story task's lines are covered by a row in the report.

The 13 screenshots agree with the report and with `contracts/routes.md`:

| Picture | What I checked |
|---|---|
| 01 Sara, My leave | Annual 18 / 0 / 3 / 15, the sample request Pending with "Cancel request", year switch 2026 · 2027, "Apply for leave" |
| 02 Apply | "Annual (15 days available)"; 10 December (Thursday) to 14 December (Monday) gives "This request uses 3 working days", which is right; the help texts; "Send request" and "Cancel" |
| 03 Cancel | "Annual, 12 January 2027, 1 day", the text, then "Cancel request" and "Keep request" |
| 04 Arjun, Approvals | "4 requests are waiting for you", no Manager column, "Approve" and "Reject" on one line (batch 08 fix). Available 13 for both of Sara's Annual rows (18 − 5 pending), as specified (batch 07 R2) |
| 05 Reject | "Reject Sara's request?", summary, "Reason: No reason given", the empty-comment error and its message |
| 06 Sara's leave as Arjun | No Apply button, no Cancel column. "Approved by Arjun Mehta" and "Rejected by Arjun Mehta: …". The cards moved (Used 2, Pending 3, Available 13) |
| 07 Leave settings | Both tables, the note, the holiday dates with weekdays, Edit and Remove links |
| 08 to 13 | Add and edit type (edit shows "Active" and the note); set days (Annual, 2027, 20); add, edit and remove "Founders' day" on Wednesday 20 January 2027, a weekday next month as the quickstart says. The remove text uses the weekday date |

So the ticks match the evidence. The gaps are below.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| R1 | LOW | T018 | T018 also asks to "open My leave as Priya, Arjun and Kabir". The report's "Sara" rows cover lines 1 to 4, but it never mentions Kabir, Priya's or Arjun's own My leave. Screenshot 06 is Sara's leave seen by Arjun, not his own | The builder confirms it was done and adds one line to the report, or does it now. Two minutes in the browser |
| R2 | LOW | SC-003, SC-004 | Both times (5.9 s to approve, 15.7 s to apply) were measured by a script that fills and clicks from inside the page. They are far under the limits (30 s and 1 minute), but a person was not timed. The same kind of point as 002's A1 | Accept for the local check. The owner's T063 sitting can confirm with a person |
| R3 | NIT | screenshot 02 | The report says the Next.js dev badge was hidden. It still shows over "Switch user" in `02-sara-apply-form.png`. The other 12 are clean | Retake 02 if the pictures go into the pitch or the README |
| R4 | NIT | screenshot 05 | It shows the error state (the empty-comment message) with a comment already typed in. That's the moment just before the second submit. It is accurate, but it reads as an error screen | Fine as evidence. Pick a cleaner moment for the pitch |
| R5 | NOTE | quickstart ticks | Ticking the boxes in `quickstart.md` goes against `builder.md`'s "only `tasks.md`". The story tasks and the brief ask for it, and only checkboxes changed (deviation 1) | Accept |

## Note for the coordinator

- The race test and the walkthrough wrote to the shared database that also serves the live site.
  It was reloaded at the end (150 employees, 0 log rows). This batch was planned to change the
  database.
- `delivery/log.md` and `parking-lot.md` are also uncommitted. The builder says the log line is
  yours.
- After this batch, the only open 003 tasks are T063 (owner) and T064 (live speed).
