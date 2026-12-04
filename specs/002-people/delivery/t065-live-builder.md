# T065: live checks (002-people)

Site: https://peoplehub-w1m5.onrender.com · release 0.2.0, version 6bca276 · run by the builder
(Sonnet 5.5), 2026-12-04, about 04:00 to 04:14 UTC by the laptop clock (about 67 s fast).

**Result: T065 is NOT ticked.** SC-008 fails: `/people` takes 2 seconds or more at 500 people.
SC-001 fails as run: the profile did not appear within about 30 seconds, so I stopped the live
checks. I could not tell whether the page or my browser script was at fault. Everything else
passed. The database is back to 150 sample people.

## Quickstart section 5

| Line | Result | Evidence |
|---|---|---|
| `/api/status` shows the shipped version | **PASS** | `{"version":"6bca276","status":"healthy"}` |
| As Priya: search works (SC-002) | **PASS** | "sara" gave "1 person", Sara Khan. "sixfive" with the Exited filter found the exited test person |
| As Priya: add works (SC-002) | **PASS** | Test person "Tee Sixfive": "Employee added.", status Onboarding. About 7 s from the button to seeing the notice, tool time included |
| As Priya: edit works (SC-002) | **PASS** | Job title changed: "Changes saved.", about 1.4 s |
| As Priya: exit works (SC-002) | **PASS** | "Tee has exited.", status Exited, exit date 4 December 2026. Gone from the default list |
| As Arjun: no HR-only button, typed addresses refused (SC-007) | **PASS** | No "Add employee", "Edit" or "Exit employee" on the directory, his own profile or Sara's. No contact details on Sara's. `/people/new` and Sara's `/edit`, `/exit`, `/contact`: "You don't have access to this" |
| As Sara: the same (SC-007) | **PASS** | Same on the directory, her own profile and Arjun's. `/people/new` and Arjun's `/edit`, `/exit`, `/contact` refused |
| Section 4 | **FAIL** | See below |
| `npm run db:seed` at the end | **PASS** | 150 employees, activity log 0, 9.0 s |

## Quickstart section 4

| Step | Result | Evidence |
|---|---|---|
| 1. Seed 500 | **PASS** | 500 employees, 9.1 s (within the 3-minute rule) |
| 2. Warm the app | **PASS** | The free Render plan sleeps when idle, so I warmed it first: `/sign-in` 200 in 0.84 s, then 0.62 s. It was already awake from the section 5 checks |
| 3. `npm run measure`, every address under 2 s (SC-008) | **FAIL** | `/people`: median 2448 ms, slowest 3448 ms. The other 14 rows passed |
| 4. Timed search as Priya from Home, under 10 s (SC-001) | **FAIL (not completed)** | See below |
| 5. `npm run db:seed` back to 150 | **PASS** | As above |

### SC-008: the full run (500 people, 6 users, 5 loads each)

| Address | Median | Slowest |
|---|---|---|
| /sign-in | 181 ms | 714 ms |
| /api/status | 145 ms | 316 ms |
| / | 169 ms | 730 ms |
| **/people** | **2448 ms** | **3448 ms** |
| /my-leave | 181 ms | 314 ms |
| /approvals | 165 ms | 833 ms |
| /leave-settings | 159 ms | 921 ms |
| /onboarding | 164 ms | 816 ms |
| /activity-log | 193 ms | 604 ms |
| /assistant | 156 ms | 1426 ms |
| /people?q=an | 812 ms | 1404 ms |
| /people?status=exited | 224 ms | 820 ms |
| /no-such-page | 204 ms | 671 ms |
| /people/<Meera's id> | 296 ms | 869 ms |
| /people/<own id> | 294 ms | 494 ms |

I ran it once. `/people` lists everyone (497 people at this size). Its time falls as the list gets
shorter (`?q=an`, `?status=exited`), so the long list is the likely cause. I did not verify that.

### SC-001: what happened

Seconds are counted from just before choosing "People" on Home, and include the browser tool's own
time between steps.

| Step | Seen at |
|---|---|
| Directory open | 2.0 s |
| Search "sara" done ("Clear search" shows) | 5.2 s |
| Choose "Sara Khan", wait for "Job details" | not seen; the wait gave up, 35.8 s |
| Read the manager's name | address still `/people`, no manager line |

- **Cause not known.** My script hid the output of the click, so a click that failed and a page
  that never arrived look the same. I also did not capture the screen text during the wait, so I
  can't say whether "Something went wrong" showed.
- Afterwards: the site answered `/api/status` in 0.58 s, a fresh load of `/people` completed with
  497 people, the browser console was empty, and the database had no running or waiting query.
- I did not repeat the step, because of the rule to stop at 30 seconds. So SC-001 has no valid
  time. A repeat needs a new seed at 500, and one timed run by hand or with the click's result
  shown.

## Data and files

- The live site showed the test person from the add until the 500 seed, then 500 people from about
  04:09 to 04:14 UTC (laptop clock). It now shows the 150 sample people.
- Files written: this report; a dated SC-007 note in
  `specs/001-foundation/delivery/t055-live-builder.md`; T055 ticked in
  `specs/001-foundation/tasks.md`. No app code changed. Nothing committed.
- `git status` also shows changes under `specs/003-leave/` and in
  `specs/002-people/delivery/log.md`. They are not mine, and I did not touch them.
- A short read-only script checked for running database queries. I deleted it after the run.
