# Batch 10 builder report: 003-leave

**Who**: builder (Sonnet 5.5) | **When**: 2026-12-04 | **Not committed.**

**Result**: T061a built test-first. All four commands and the race test pass. Every box in
quickstart section 4 passed on the local app. No fix was needed in the walkthrough.

## 1. Tasks done

| Task | Where it ran | Result |
|---|---|---|
| T061a `[Rule]` | Fresh Opus subagent | Done, ticked |
| T062 | Sonnet | Done, ticked |
| T018, T025, T034, T038, T041, T049, T055 | Sonnet, in the one T062 sitting | Done, ticked |

Left open in `tasks.md`: T063 (owner) and T064.

## 2. Files changed (`git status --short`)

```
 M lib/auth/guard.test.ts
 M lib/auth/guard.ts
 M lib/data/leave-facts.ts
 M specs/003-leave/delivery/log.md          (coordinator's line, there before this batch)
 M specs/003-leave/delivery/parking-lot.md
 M specs/003-leave/quickstart.md            (section 4 boxes ticked only)
 M specs/003-leave/tasks.md                 (ticks only)
?? specs/003-leave/delivery/batch-10-builder.md
```

Outside the repo: 13 screenshots, 1440x810, in
`/home/joj/work/apply/fde/people-hub-media/phase-3/walkthrough/`:
01 My leave, 02 Apply for leave, 03 Cancel request, 04 Approvals, 05 Reject request,
06 A person's leave, 07 Leave settings, 08 Add leave type, 09 Edit leave type,
10 Set days for everyone, 11 Add holiday, 12 Edit holiday, 13 Remove holiday.
The Next.js dev badge was hidden for the pictures.

## 3. Test output

**T061a, before the code (fails as it should)**, from the Opus subagent:

```
 ❯ lib/auth/guard.test.ts (88 tests | 3 failed)
     × returns managerId null for a request of an Exited person who still has a manager
     × refuses Arjun leave.approve of his Exited former report's request
     × refuses Arjun leave.reject of his Exited former report's request
 Test Files  1 failed | 36 passed | 1 skipped (38)
      Tests  3 failed | 1557 passed | 1 skipped (1561)
```

The first fails because `managerId` is still Arjun's id; the other two because `authorize`
still says yes. The other six new cases passed already, as the task says they would.

**After the code, run again by me:**

| Command | Result |
|---|---|
| `npm test` | 37 files passed, 1 skipped; 1560 tests passed, 1 skipped |
| `npm run lint` | No errors |
| `npm run build` | Succeeded |
| `npm run db:check` | Every line PASS |
| `npm run test:race` | 1 passed (all 100 rounds), 534 s; then the seed: 150 employees, 20 leave requests, 0 log rows, checksum `d3f20e36…`, 10.4 s |

## 4. Quickstart section 4, box by box

All **pass**. Local `npm run dev` on port 3000, Chrome through `chrome-devtools-axi`. Forms were
filled and clicked by script (events sent from inside the page), not by hand.

| Part | Boxes | Result and what was seen |
|---|---|---|
| Sara | Cards, Annual 18/0/3/15, sample request, next year | Pass |
| Sara | Menu and four typed addresses refused | Pass |
| Sara | Count 3 days Thursday to Monday; 1 day across Christmas (25 to 28 December); half day 0.5 | Pass |
| Sara | Weekend, half day on two dates (fields kept), end before start, New Year, overlap, 7 Casual days | Pass. Nothing saved, no log row |
| Sara | 2 Annual days: "Request sent.", Pending 3 → 5, Available 15 → 13 | Pass. 15.7 s by script (SC-004) |
| Sara | January day on next year's cards; Sick last week saved Pending | Pass |
| Sara | Cancel the January request; no link on a Cancelled one | Pass |
| Sara | Arjun's profile and leave refused; own "View leave"; other people's reject and cancel addresses; `not-an-id` "Page not found" | Pass |
| Arjun | Approvals list, columns, no Manager column | Pass. His sample request is already Approved in this data; the "apply for yourself" box covers his own |
| Arjun | Approve in one step | Pass. 5.9 s by script (SC-003) |
| Arjun | Reject with no comment, then with one | Pass |
| Arjun | Sara's leave: no Apply, no Cancel; decisions shown | Pass |
| Arjun | Outside the team refused; Leave settings refused; own request not in Approvals | Pass. None of his reports has reports |
| Arjun | Exited former report (Priya exited Zoya): no link, refused; Priya can open | Pass. Reloaded after |
| Sara again | Approved and rejected shown, days moved; cancel the approved one | Pass |
| Priya | Approvals with Manager column; Vikram "No manager", not in Meera's, approved; own not listed | Pass |
| Priya | "View leave" on any profile, an Exited one too | Pass |
| Priya | Leave settings, both years; add type errors, Study leave, Volunteer day, switch off | Pass. See note 1 |
| Priya | Set Annual 2027 to 20; Casual 0 (Available -1, apply refused) and back to 6 | Pass. Sara was first given an approved Casual day so there was a used day |
| Priya | New person's cards show days per year | Pass |
| Priya | Holiday added, same date refused, count leaves it out, approved request 3 → 2 days and Used 3 → 2, edit, remove | Pass |
| Leave that has started | Inserted with the quickstart SQL: no link, "You can't cancel leave that has already started.", no cancel button; Sara "On leave" | Pass |
| Too late | "This request is no longer pending."; "Sara has 1 day of Casual left for 2026. This request needs 2 days." | Pass. Arjun in a second browser session |
| The log | 12 actions, count rose from 0 by exactly 10; rows as described | Pass |
| The log | Reload | Pass |
| Exited requester | Arjun: reject address and "Approve" both "You don't have access to this", request still Pending, no new log row | Pass |
| Exited requester | Priya: page opens; "Sara has exited. This request can't be decided." | Pass |
| Exited requester | Reload | Pass |

**Story database checks**: US2-11 (one `leave.apply` row per saved request, none for refused),
US3-15, US4 cancel row with `status` before and after, US6-9 ("set days" one row with
`people_changed`), US7 (one row each for add, edit, removal; removal `after` null): all pass.

The sample data was reloaded at the end (150 employees, 0 log rows). Each reload took about
10 s. The server and browser sessions are stopped.

**Notes**
1. "Enter Annual" shows "There is already a leave type with this name." only once "Paid or
   unpaid" is also chosen. With it empty you see "Choose paid or unpaid" instead. This is what
   amendment C1 says (`contracts/changes.md` §1, "Order"), so it is not a fault; the quickstart
   line could say it.
2. The server log showed no error and the browser console no error on the last page read.

## 5. Questions

None blocks.

## 6. Deviations

- I ticked the boxes in `quickstart.md` section 4. `builder.md` says the only spec file to change
  is `tasks.md`, but this batch's instruction and the story tasks say to tick them. No other text
  in that file changed.
- The log checks and the "leave that has started" insert used a small script of mine in the
  session scratchpad, against `.env.local`.
- Walkthrough order: Arjun's Exited-report box was done after "Sara again", and the sample data
  was reloaded more often than the quickstart asks, so each part started clean.

## 7. Parking-lot ideas added

One: with "Half day" ticked and two dates, the live count says "0.5 working days" before the
server refuses the dates.
