# Owner asks: check against the app (5 Dec 2026, 14:40 IST)

Each owner request from this session, re-read from the saved conversation, and where it shows in
the running app (`localhost:3100`, branch `feature/006-ui-polish` at `bdf0794`). Checked look-only
in a browser as each role; nothing was saved, approved or reset.

| Ask (owner's words, short) | Where it is | Checked how |
|---|---|---|
| My team when I'm a manager | Menu "My team" for Arjun: 8 people, status, next leave | Browser, Arjun |
| Assigning someone is a plain dropdown | One shared person picker with search: Add employee manager ("Arj" finds Arjun), sign-in ("Ka" finds Kabir), move reports, activity filters | Browser, Priya and signed out |
| Calendar has native UI | Apply form uses the Astryx date picker | Browser, Arjun |
| Half day bound to the dates | Half day hidden with no dates; shows when start and end are both Mon 14 Dec | Browser, Sara (form filled, not sent) |
| HR sees only no-manager requests | Priya's Approvals "For you" is empty; "All waiting" is the second tab | Browser, Priya |
| Added people can sign in | Sign-in list has "Added by HR" group | Browser, signed out |
| Reset demo data and What's changed | Reset under the sign-in form; What's changed shows on Home only when it has lines | Browser |
| Cancel approved leave; reasons on reject | HR sees "Cancel request" on Manish's approved 7 Dec half day; Reject asks a required "Comment for Isha" | Browser, Priya and Arjun |
| Notes on approve | "Add a note" on each approval row opens a page with "Back to Approvals" | Browser, Arjun |
| Contact details on a profile | My profile: Details, and "Your contact details" with phone and emergency contact | Browser, Sara |
| Year split; undo a mistaken tick | New Year split note on apply; Undo on the task notice | Unit tests. A browser check of the split stopped after two script failures (the calendar's next-month control); Undo shows only after a real tick, which writes data |
| No native elements, Astryx only; dense and compact | All screens screenshotted at 1280 and 390 | Browser, all roles |
| Short empty states with an icon | "Nothing waiting for you" with an icon | Browser, Priya |
| Sign-in: split, image, person dropdown, HR-added, reset | Split page, grainy image, compact picker, reset link | Browser, signed out |
| Profile and Switch user standard, at the bottom of the menu | Person row at the bottom left, menu with My profile and Switch user | Browser, all roles |
| Overdue banner: keep it simple | "3 new hires have overdue tasks · See onboarding" | Browser, Priya |
| My tasks this week / next week / next month | Switch in the card header; empty spans greyed | Browser, Priya, Arjun, Kabir |
| Speed: no N+1 | Reads batched and cached per request; review found no stale reads | Code review (Opus) |
| Shimmer, no pop-in | Home arrives whole after its shimmer | Reload trace |
| Home layout that makes sense | Empty cards hidden; left: actions and lists, right: summaries | Browser, all roles |
| My leave as a chart | Meter per leave type: left, pending, used, "16 of 18" | Browser, Sara, Arjun, Priya, Kabir; 390 px |
| Use my Chrome | Reloaded in the owner's Chrome, no user switch | Owner's Chrome |
| Submit by 5 PM | Release held for the owner's go-ahead | — |

Proved with data, owner-approved (5 Dec 2026, about 14:27 IST, through the app as Priya, each with
its Activity log row; a demo reset removes them):
- Recorded 1 day Casual for Sara Khan on Fri 4 Dec. "Off this week" then showed Sara on Fri for
  Arjun (card) and Priya (figure 1 and card). Sara's "What's changed" showed "Your leave for Fri 4
  Dec was approved." Her Casual meter showed 5 of 6, 1 used.
- Marked Shreya Pandey's "Collect signed offer letter and joining forms" done (1/8), then Undo:
  "Task reopened.", 0/8. The Activity log shows the record, the tick and the undo.

Still covered by tests only: the New Year split note. The browser check twice failed to reach
January in the end-date calendar; `lib/domain` split tests cover the rule. Speed (no N+1) was
checked by the Opus code review.

Decided by the owner today: "Off this week" stays Monday to Sunday of the current week; the two
13:46 approvals were the owner's own test.

After submission: bencium redesign if wanted; the three rule questions (only HR Admin exiting
herself, an onboarding person as manager, applying for past dates); index ideas from the speed pass.
