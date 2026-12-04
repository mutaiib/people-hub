# T072: quickstart.md section 4 on the live URL

Run by the builder (Sonnet 5.5), 2026-12-04, 10:38 to 10:43 laptop time.
Live URL: https://peoplehub-w1m5.onrender.com. No code changed. Nothing committed.

**SC-008 FAILED.** Three addresses had at least one load of 2 seconds or more.
**The database is back to 150 people** (reseeded 10:52). The live site showed 500 from 10:38 until then.

**T072 stopped by the coordinator. SC-001 was not timed here. It moves to after the next
directory change.** See "After the first report" at the end.

## Steps

| Step | Result |
|---|---|
| `/api/status` shows the new version | **Pass**: `{"version":"e493c63","status":"healthy"}`, the same before and after the run. `e493c63` is `origin/main`, "hotfix: directory-speed into main" |
| 1. `npm run db:seed -- --size 500` | **Pass**: 10:38:55 to 10:39:03, 7.6 s (limit 3 minutes). 500 employees, 3 exited |
| 2. Open `/sign-in` once (warm) | **Pass**: 200 in 0.94 s |
| 3. `npm run measure -- --url <live URL>` (SC-008) | **FAIL**: see below. Run once, 10:39 to 10:42 |
| 3a. The cap at 497 people, in a browser (FR-001) | **Not run**: stopped at the step 3 failure, as T072 says |
| 4. Timed search (SC-001) | **Not run**: moved to after the next directory change |
| 5. `npm run db:seed` | **Pass**: 10:52:07 to 10:52:23, 16.0 s (limit 3 minutes). 150 employees |

T072 and T065 are not ticked.

## `/people`

**Median 847 ms, slowest 2588 ms. Fail** (slowest is over 2 seconds).

Before the hotfix, live was 2.4 s median and 3.4 s slowest (`hotfix-directory-speed-builder.md`).
So the median is much better, but SC-008 asks for every load under 2 seconds.

## Full output

15 addresses, 6 users, 5 loads each.

| Address | Median | Slowest | Under 2 s every load |
|---|---|---|---|
| `/sign-in` | 283 ms | 1056 ms | yes |
| `/api/status` | 159 ms | 557 ms | yes |
| `/` | 216 ms | 979 ms | yes |
| `/people` | 847 ms | **2588 ms** | **no** |
| `/my-leave` | 393 ms | **2476 ms** | **no** |
| `/approvals` | 375 ms | **2488 ms** | **no** |
| `/leave-settings` | 332 ms | 1430 ms | yes |
| `/onboarding` | 345 ms | 819 ms | yes |
| `/activity-log` | 379 ms | 824 ms | yes |
| `/assistant` | 346 ms | 613 ms | yes |
| `/people?q=an` | 1006 ms | 1730 ms | yes |
| `/people?status=exited` | 379 ms | 742 ms | yes |
| `/no-such-page` | 264 ms | 1175 ms | yes |
| `/people/<Meera's id>` | 548 ms | 1449 ms | yes |
| `/people/<own id>` | 357 ms | 910 ms | yes |

## What this does and does not show

- `/my-leave` and `/approvals` are placeholder pages in `e493c63`: they check permission and show
  fixed text. Their medians are under 400 ms, yet each had a load near 2.5 s. This suggests an
  occasional stall on the server or its database link, not the work of drawing a page. **This is an
  inference. I did not prove a cause.**
- The script reports only the median and slowest time, so I do not know how many loads of each
  address were over 2 seconds.
- I did not run the measure a second time. The coordinator did: see below.

## Note on the folder

`people-hub-rel` is on `develop` (c269ada, the hotfix merged into develop), not on
`hotfix/directory-speed`. `git diff --stat e493c63 HEAD` shows no difference, so the measure script
and seed that ran match the live code. This report is the only file I added.

## After the first report

### The coordinator's second measure run

I did not run this. The figures are from `specs/002-people/delivery/log.md` in the `people-hub`
folder (entry "T072 measure run 2"), which gives only these:

| Address | Median | Slowest | Under 2 s every load |
|---|---|---|---|
| `/people` | 814 ms | 1713 ms | yes |
| `/sign-in` | not logged | 2048 ms | no |
| `/people?q=an` | not logged | 2134 ms | no |
| `/people?status=exited` | not logged | 2834 ms | no |

The coordinator's reading: the free plan stalls at random and can hit any address, including pages
that read no employees. So `/people` passed in run 2 and failed in run 1, and neither run had every
address under 2 seconds. **SC-008 has not passed.**

### SC-001

**Not timed. Moved to after the next directory change** (the search-first directory, B12 in the
log), and to be timed with page timing data. The log says the scripted timing was not valid: each
browser-tool snapshot of the 100-row page takes seconds, so it measured the tool.
