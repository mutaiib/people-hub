# Hotfix diagnosis: slow directory at 500 people (SC-008)

Run by the builder (Sonnet 5.5), 2026-12-04, about 09:45 to 10:25 laptop time. Branch
`hotfix/directory-speed` (6bca276, the live code). **No app code changed. Nothing committed.**

## Answer

`/people` is slow because the server spends too much CPU drawing 497 rows. It sends all of them,
and each row costs about 11 parts, 12 elements and a long list of style class names. On Render
free (about 0.1 CPU), every 100 ms of CPU becomes about 1 second of waiting.

**Recommended: show at most 100 rows (fix B).** It is the only option here that I expect to pass
SC-008 with room to spare. A user sees it, so the spec changes first.

## Measurements (production build, `next start` on port 3001, 500 people, signed in as Priya)

### Page size

| What | Size |
|---|---|
| HTML | 2,182,512 bytes (91 KB gzipped) |
| of which visible markup | 1,645,087 bytes, 6,102 elements, 498 table rows, about 3.25 KB a row |
| of which `class="..."` text | 1,280,759 bytes (59% of the HTML) |
| of which the embedded RSC data (scripts) | 537,423 bytes |
| RSC payload alone (request with `RSC: 1`) | 477,680 bytes (36 KB gzipped) |

The compressed size is small, so download time is not the main problem.

### Server time (laptop, full speed)

| Address | Time to first byte, median | Whole page, median | Server CPU a request |
|---|---|---|---|
| `/people` (497 rows) | 220 to 270 ms | 540 to 710 ms | 110 to 130 ms (one run of 15 loads: 183) |
| `/people?q=an` | 245 to 600 ms | 620 to 1580 ms | about 60 ms |
| `/people?status=exited` (3 rows) | 270 to 610 ms | 850 to 1460 ms | 28 to 35 ms |
| `/` | 200 to 610 ms | 200 to 610 ms | 17 to 25 ms |

- Wall times swing a lot because the laptop is far from the database. CPU a request is the
  steadier number.
- The first byte comes early (the loading screen goes out first). The rest of the time on
  `/people` is the table being drawn and sent.
- Gzip makes little difference: 124 ms CPU without it, 128 ms with it.

### Where the CPU goes (`node --cpu-prof`, 75 or more loads of `/people`)

| Part | Share of busy time |
|---|---|
| Next's React server and HTML rendering | 41% |
| The app's built server files (includes Astryx) | 28% |
| Memory clean-up (garbage collection) | 12% |
| Node internals | 9% |
| Other | 10% |

No single hot spot. The cost is the number of parts drawn: React draws each row on the server,
writes it into the RSC data, then draws the client parts again as HTML.

### Astryx parts in `components/people/directory-table.tsx` (version 0.7.17)

| Part | `'use client'` | Count at 497 rows |
|---|---|---|
| `TableCell` | yes | 2,485 |
| `Link` (it draws a `Text` inside, also client) | yes | 995 |
| `TableRow` | yes | 498 |
| `Table`, `TableHeader`, `TableBody`, `TableHeaderCell` | yes | 1, 1, 1, 5 |
| `Text` (the count line) | yes | 1 |
| `Badge` (inside `StatusBadge`), `VisuallyHidden`, `VStack`, `EmptyState` | no | server only |

`Badge` runs only on the server, but its elements and class names are repeated in the RSC data
for every row.

### CPU limited to 0.1 (`systemd-run --user -p CPUQuota=10%`)

`taskset` and `systemd-run` are already on this laptop. Nothing was installed.

Current code, `/people`, four runs: medians **3.2, 2.5, 2.7 and 1.8 s**, slowest 4.1 to 6.8 s.
Live was 2.4 s median, 3.4 s slowest. So the limit reproduces the live problem, but it is too
noisy to rank the fixes. The ranking below uses CPU a request and the live numbers.

## Experiments

Run in a throwaway copy in the scratch folder, since deleted. One build, switched by a setting.
The plain tables had **no styling**, and the status was bare text, so a real fix will cost a
little more than shown. The row caps cut the list after reading all 497 rows from the database.

| Variant | CPU a request (two runs) | HTML | HTML gzipped | RSC |
|---|---|---|---|---|
| Current code | 113, 110 ms | 2,183 KB | 92 KB | 478 KB |
| Plain `<table>`, keep Astryx `Link` | 109 ms | 1,068 KB | 73 KB | 298 KB |
| Plain `<table>`, Next `Link` | 94, 82 ms | 541 KB | 57 KB | 319 KB |
| Plain `<table>`, Next `Link`, no prefetch | 94 ms | 532 KB | 56 KB | 312 KB |
| Plain `<table>`, plain `<a>` | 87, 75 ms | 510 KB | 56 KB | 292 KB |
| Current table, first 150 rows | 71, 78 ms | 693 KB | 37 KB | 157 KB |
| Current table, first 100 rows | 78, 71 ms | 479 KB | 29 KB | 111 KB |

- Halving the HTML does not halve the CPU. Keeping the Astryx `Link` saves almost nothing, so I
  rejected that variant.
- The 100 and 150 caps came out the same, which shows the noise here (about 10 ms). The live
  numbers are the better guide for caps: about 150 rows took 0.8 s (`?q=an`) with today's code.

## Fixes, smallest gain first

The "live" figures are estimates from the live points (3 rows 0.2 s, about 150 rows 0.8 s,
497 rows 2.4 s) and the CPU saved here. None is measured on the live site.

Note: `npm run measure` fails an address if **any** load takes 2 s or more, not only the median.
Today's slowest is 3.4 s.

| | Fix | Does a user see it? | CPU a request | Live median, expected | Passes SC-008? |
|---|---|---|---|---|---|
| A | Plain server-rendered rows, with Next `Link`, styled to look the same | **No**, if the styling matches. Clicks and prefetch work as now | about 15 to 30% less | 1.6 to 1.9 s | **Unlikely**: the slowest load would probably stay over 2 s |
| B | **Row cap: first 100 by name**, with a line such as "Showing 100 of 497. Search to find others." | **Yes**: not every person is listed at once. Search and filters still reach everyone | about 35% less (71 to 78 ms) | about 0.6 to 0.8 s | **Likely** |
| C | A and B together | **Yes** (the cap) | not measured | about 0.5 s | **Likely**, most room |

A smaller change inside A, a plain `<a>` instead of Next `Link`, saves a bit more (about 20 to
30% in all, live about 1.4 to 1.8 s). **A user sees it**: each click loads a whole new page.

### What each needs before code

- **A** goes against constitution Principle VIII ("Build UI with Astryx components. Add no custom
  styling where Astryx has a component"). `research.md` 9 turned down plain elements for that
  reason. It needs an agreed exception, and the screen needs a new look and accessibility check.
- **B** changes behaviour, so the spec changes first: FR-001 and the "Large directory" line.
  `research.md` 9 turned down paging ("HR finds people by search, not by page 7"). A cap with no
  pages fits that reason. Whether "Show more" or pages are wanted is the owner's call. The cap
  should be in the database query, with a total count, which should save a little more than my
  test did.

## Also seen (not part of this fix)

- One request in a 0.1 CPU run took 114 s. In the same part of the run the server log shows
  `QUERY_TIMEOUT` (10 s) on a query made by the sign-in guard. I did not find out why that
  request took so much longer than 10 s. It looks like the known stuck query on the laptop's
  database link, but I did not prove it. It happened on the test copy.

## Not measured

- Time in the browser: drawing and starting up 6,102 elements, and the prefetch requests that
  the visible links send. All numbers above are server and transfer only. A cap should help the
  browser too.
- A cap done in the database query, and A and B together.
- SC-001 (the timed search) was not repeated.

## Worktree and data

- Turbopack would not build with `node_modules` as a link that points outside the folder. I
  swapped in a temporary real copy, then put the link back. `.next` is deleted.
- Seeded 500 (11.4 s), and at the end `npm run db:seed` to 150 (5.9 s). Both within the 3-minute
  rule. The live site showed 500 people from about 09:46 until the final seed, about 10:23.
- The server on port 3001 and the limited-CPU service are stopped.
- This report is the only new file in the worktree.
