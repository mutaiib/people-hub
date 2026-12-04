# T064 builder report: 003-leave, live checks

**Who**: builder (Sonnet 5.5) | **When**: 2026-12-04, about 15:25 to 15:35 IST | **Not committed.**

**Live**: https://peoplehub-w1m5.onrender.com, version 6921698. Worktree `people-hub-rel` on `develop` (35b1998).

**Result**: every line of quickstart section 6 passes. T064 is ticked in `tasks.md`.

Chrome through `chrome-devtools-axi`, one session per signed-in person. Forms were filled and
clicked by script, not by hand.

## Quickstart section 6, line by line

| Line | Result |
|---|---|
| Version | **Pass** |
| Full flow, Sara and Arjun (SC-001) | **Pass** |
| Three settings changes as Priya (SC-009) | **Pass** |
| Refusals as Arjun and Sara (SC-010) | **Pass** |
| Speed at 500 employees (SC-011) | **Pass** on run 1 |
| End with `npm run db:seed` | **Pass** |

## 1. Version

`/api/status` answered `{"version":"6921698","status":"healthy"}`.

## 2. Full flow (SC-001)

| Step | Seen | Result |
|---|---|---|
| Sara before | Annual 18 / 0 used / 3 pending / 15 available (clean sample data) | Pass |
| Sara applies: Annual 14 to 15 Dec | "This request uses 2 working days", "Request sent.", Pending 3 to 5, Available 15 to 13 | Pass |
| Sara applies: Casual 17 Dec, Annual 28 to 29 Dec | Both "Request sent." | Pass |
| Arjun approves 14 to 15 Dec from Approvals | One step, "Request approved.", row gone | Pass |
| Arjun rejects 17 Dec | Empty comment: "Enter a comment to say why you are rejecting this request." With a comment: "Request rejected." | Pass |
| Arjun approves 28 to 29 Dec | "Request approved." | Pass |
| Arjun applies one day for himself | Saved Pending; not in his Approvals | Pass |
| Sara's card | Annual Used 4. Approved rows say "Approved by Arjun Mehta". Rejected row shows the comment; its Casual day is back | Pass |
| Sara cancels the later approved request (28 to 29 Dec) | "Request cancelled.", Used 4 to 2, Available 11 to 13 | Pass |

## 3. Settings as Priya (SC-009)

Sara's screen was checked at her next page load. No release in between.

| Change | Sara sees | Result |
|---|---|---|
| Unpaid: days per year, empty to 15 ("Changes saved.") | Unpaid card Allocated 15, Available 15, both years | Pass |
| Set days for everyone: Annual, 2027, 20 ("Days set for everyone.") | 2027 Annual Allocated 20 (was 18) | Pass |
| Add holiday "Founders' day", Wed 13 Jan 2027 ("Holiday added.") | Apply form, 12 to 14 Jan 2027: 3 working days before, 2 after | Pass |

Unpaid was used for the first change because Sara has her own days set for Annual, Sick and
Casual, so a change to those types' days per year does not reach her card.

## 4. Refusals (SC-010)

"Refused" means the page says "You don't have access to this".

| As | Tried | Result |
|---|---|---|
| Sara | Menu has no Approvals and no Leave settings | Pass |
| Sara | `/approvals`, `/leave-settings`, `/leave-settings/types/new`, `/leave-settings/allocations`, also a type's edit page and `/leave-settings/holidays/new`: refused | Pass |
| Sara | Arjun's profile has no "View leave"; his leave address refused; her own "View leave" opens My leave | Pass |
| Sara | Reject address (Isha's request and her own) and Isha's cancel address: refused. `not-an-id` cancel: "Page not found" | Pass |
| Arjun | Menu has no Leave settings; the five Leave settings addresses refused | Pass |
| Arjun | Jatin Dutta (Meera's team) and Vikram: leave refused; no "View leave" on Jatin's profile (Vikram's profile not opened) | Pass |
| Arjun | Reject address of Jatin Dutta's request, and cancel address of Sara's: refused | Pass |
| Arjun | Sara's leave opens from her profile, with no apply or cancel control | Pass |
| Arjun | After Priya exited Sara: reload of the open reject address refused, nothing about the request shown | Pass |
| Arjun | After the exit: "Approve" on the Approvals page left open: "You don't have access to this"; the request stayed Pending (checked as Priya) | Pass |
| Arjun | After the exit: no "View leave" on Sara's profile; her leave address refused | Pass |
| Priya | After the exit: "View leave" is there and opens; the reject address opens (comment not sent; not a section 6 line) | Pass |

The sample data has no person who reports to one of Arjun's reports, so that "if there is one"
check had nothing to run on.

## 5. Speed (SC-011)

`npm run db:seed -- --size 500`: 500 employees, 7.5 s, checksum `51bd2d5f…`. App opened once, then
`npm run measure -- --url https://peoplehub-w1m5.onrender.com` (15:29 to 15:31). No load was 2 s
or more, so there was no second run.

```
Measuring https://peoplehub-w1m5.onrender.com: 19 addresses, 6 users, 5 loads each.
Address                                                     Median   Slowest
/sign-in                                                    206 ms    388 ms
/api/status                                                 208 ms    361 ms
/                                                           205 ms    631 ms
/people                                                     230 ms    543 ms
/my-leave                                                   240 ms    408 ms
/approvals                                                  209 ms    729 ms
/leave-settings                                             236 ms    614 ms
/onboarding                                                 204 ms    354 ms
/activity-log                                               205 ms    418 ms
/assistant                                                  207 ms    782 ms
/people?q=an                                                395 ms    951 ms
/people?status=exited                                       222 ms    408 ms
/no-such-page                                               219 ms    481 ms
/people?department=a0f6259a-559a-40c0-805b-634006a1508a     430 ms    803 ms
/people/9ab8e365-b0cb-488e-a862-15b36fb46f8e                293 ms    615 ms
/my-leave?year=2027                                         234 ms    401 ms
/my-leave/apply                                             229 ms    410 ms
/people/<own id>                                            229 ms    830 ms
/people/<Sara's id>/leave                                   338 ms    942 ms
PASS: every load took less than 2 seconds.
```

## 6. Sample data put back

`npm run db:seed`: 150 employees, 20 leave requests, 0 log rows, checksum `d3f20e36…` (the same as
batch 10), 9.7 s. After it, Sara signs in and shows Annual 18 / 0 / 3 / 15, 2027 Annual 18, and
Unpaid "No limit".
