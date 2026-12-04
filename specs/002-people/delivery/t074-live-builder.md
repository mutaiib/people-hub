# T074: quickstart.md section 4 on the live URL

Run by the builder (Sonnet 5.5), 2026-12-04, 13:31 to 13:40 laptop time.
Live URL: https://peoplehub-w1m5.onrender.com. Folder `people-hub-rel`, branch
`hotfix/directory-search-first` (62a3867). `git diff 92ffaf8 HEAD` was empty, so the measure and
seed scripts match the live code. No code changed. Nothing committed.

**All steps passed. SC-008 and SC-001 passed.** The database is back to 150 people.
The live site showed 500 people from 13:31:52 to 13:39:30.

## Steps

| Step | Result |
|---|---|
| `/api/status` shows the new version | **Pass**: `{"version":"92ffaf8","status":"healthy"}`, the same after the run |
| 1. `npm run db:seed -- --size 500` | **Pass**: 9.3 s (limit 3 minutes). 500 employees |
| 2. Open `/sign-in` once (warm) | **Pass**: 200 in 0.89 s |
| 3. `npm run measure -- --url <live URL>` (SC-008) | **Pass**: run once. Every load under 2 seconds. No second run needed |
| 3a. Opening view | **Pass**: "497 people work here"; Engineering 109, Finance 89, Operations 91, People 6, Product 99, Sales 103; no table |
| 3a. Engineering | **Pass**: "Showing the first 50 of 109 people. Add more to your search to narrow it down.", 50 rows, in name order |
| 3a. Search "sara", no department | **Pass**: "1 person", Sara Khan |
| 3a. Status Exited, no search | **Pass**: "3 people", 3 rows |
| 4. Timed search as Priya (SC-001), three rounds | **Pass**: 1.07 s, 1.15 s, 1.15 s (limit 10 s). Manager read: Arjun Mehta |
| 5. `npm run db:seed` | **Pass**: 5.7 s (limit 3 minutes). 150 employees |

## SC-008: the three People addresses

| Address | Median | Slowest |
|---|---|---|
| `/people` | 263 ms | 901 ms |
| `/people?q=an` | 486 ms | 947 ms |
| `/people?department=<Engineering id>` | 461 ms | 791 ms |

Full output:

```
Measuring https://peoplehub-w1m5.onrender.com: 16 addresses, 6 users, 5 loads each.
Address                                                     Median   Slowest
/sign-in                                                    234 ms    704 ms
/api/status                                                 205 ms    306 ms
/                                                           222 ms    701 ms
/people                                                     263 ms    901 ms
/my-leave                                                   234 ms    410 ms
/approvals                                                  209 ms    337 ms
/leave-settings                                             262 ms    410 ms
/onboarding                                                 213 ms    733 ms
/activity-log                                               234 ms    514 ms
/assistant                                                  258 ms    804 ms
/people?q=an                                                486 ms    947 ms
/people?status=exited                                       270 ms    742 ms
/no-such-page                                               231 ms    740 ms
/people?department=a0f6259a-559a-40c0-805b-634006a1508a     461 ms    791 ms
/people/9ab8e365-b0cb-488e-a862-15b36fb46f8e                308 ms    726 ms
/people/<own id>                                            316 ms    911 ms
PASS: every load took less than 2 seconds.
```

## SC-001: every number

From Home: People, type "sara", Search, open Sara Khan, read the manager.

**How it was timed.** Only the Search step loads a whole new page. "People" and "Sara Khan" change
the page in place, so the browser makes no new navigation entry for them.
`performance.getEntriesByType('navigation')[0].duration` then still shows the earlier page. So:

- People and profile: `performance.now()` inside the page, from the click until the wanted content
  was there and painted (People: the search box and "497 people work here"; profile: the heading
  "Sara Khan" and "Manager Arjun Mehta").
- Search result: the browser's navigation timing, read after the load had finished.

| Round | People (click to content) | Search result (navigation duration) | Profile (click to content) | Sum | Wall time |
|---|---|---|---|---|---|
| 1 | 348 ms | 387 ms | 331 ms | **1066 ms** | 4464 ms |
| 2 | 353 ms | 454 ms | 340 ms | **1147 ms** | 4511 ms |
| 3 | 345 ms | 469 ms | 339 ms | **1153 ms** | 4569 ms |

The navigation entry during the two in-place steps, for the record (it is not the time of that
step): People step showed Home's load, 224, 419 and 512 ms; profile step showed the search
result's load, 387, 454 and 469 ms.

**What the sum and wall time leave out or include.**

- The sum leaves out the person's own reading, typing and clicking.
- Wall time runs from the click on People to the manager being found. It includes the script's
  typing, a 1 s pause before opening Sara Khan, and the browser tool's own calls. It does not
  include loading Home.
- Links and the Search button were clicked by script inside the page (the tool's click by
  selector did not work). "sara" was typed as key presses.
- The browser was headless Chrome on the laptop.
- A trial round before the three gave a search-result load of 305 ms, wall time 4284 ms, and the
  same manager. Its other two steps were not timed correctly, so it is not counted.

## Ticks

T074 is ticked. T065 is ticked too, as T074 says: its section 5 lines passed earlier (002 log,
2026-12-04 11:4x, on an earlier live version; not run again here), and its speed and 10-second
lines pass in this run.
