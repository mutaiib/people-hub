# T055: live checks (001-foundation)

Site: https://peoplehub-w1m5.onrender.com · `main` 1cc73ad · run by the builder (Sonnet 5.5),
2026-12-03 23:10 to 23:17 UTC (2026-12-04 04:40 to 04:47 IST).

**Result: T055 is NOT ticked.** Every line I could check passed. One part of one line, "within a
minute" (SC-007), I could not observe: I started about 7 minutes after the deploy finished.

## 1. Version (SC-007, FR-022)

| Line | Result | Evidence |
|---|---|---|
| `/api/status` shows the shipped commit | **PASS** | `{"version":"1cc73ad","status":"healthy"}`, `cache-control: no-store`, at 23:10 and again at 23:17 UTC |
| ... within a minute of the deploy finishing | **NOT OBSERVED** | GitHub's record of Render deploy `dep-dc8v9oojo6nc73d832p0`: in progress 23:01:56, success 23:03:29. My first reading was at about 23:10 |

What supports it, but is not the check itself: `render.yaml` sets `healthCheckPath: /api/status`, so
the new instance had answered that address before Render reported success.

**Coordinator's evidence** (`log.md`, 2026-12-04 04:47): a poll of the live `/api/status` every
20 s from deploy start first read `1cc73ad` at 23:04:40 UTC, and gives the deploy finish as
23:04:29 UTC (11 s earlier).

**Still open: the two finish times differ.** GitHub's record, read again just now, says success at
**23:03:29** (updated 23:03:30), exactly one minute earlier. Counted from that, the first reading
came **71 s** after the finish, over the 60 s limit. The log line does not say where 23:04:29 comes
from. It matches the "before 23:04:29" cut-off I wrote below, which was 23:03:29 plus one minute,
not a finish time.

**To close it:** if you have a timed reading of `1cc73ad` from the live `/api/status` taken before
23:04:29 UTC, the line passes and T055 can be ticked. If not, time it on the next deploy, or accept
the evidence above as your decision.

## 2. Warm-up

First `/sign-in` request: 200 in 0.27 s (the app was already awake). Just before measuring: 200 in
0.78 s.

## 3. Quickstart section 4 on the live URL

Browser: `chrome-devtools-axi`, session `builder`, no auto-connect. The second browser for the last
line was a separate session, `builder-b` (its own cookies: it started signed out).

| Line | Result |
|---|---|
| Open `/` signed out: lands on the sign-in list (US1-1) | PASS |
| `/activity-log` and `/nothing-here` signed out go to sign-in | PASS |
| The page says it is a demo with sample data (FR-005) | PASS |
| Six people in order Priya, Arjun, Sara, Vikram, Kabir, Meera, each with a label; no Exited person (FR-002, FR-012) | PASS |
| Sign in as Priya: "Priya Nair", "HR Admin" (US1-2) | PASS |
| Priya's menu shows all eight sections (FR-007) | PASS |
| Each section shows a line naming its phase (US1-7) | PASS (all eight) |
| Priya, `/nothing-here`: "Page not found" and a link home | PASS (link goes to `/`) |
| Switch user to Arjun: name, role and menu change at once (US1-6) | PASS |
| Browser Back does not show Priya's page | PASS (Back once: sign-in list; twice: `/people` shown as Arjun) |
| Arjun's menu: Home, People, My leave, Approvals, Onboarding, HR assistant (US1-3) | PASS |
| Arjun, `/leave-settings` and `/activity-log`: "You don't have access to this" and a link home (US2-1, FR-013) | PASS |
| Sara's menu: Home, People, My leave, HR assistant (US1-4) | PASS |
| Sara, `/approvals`, `/leave-settings`, `/onboarding`, `/activity-log`: refused, no crash or blank page (US2-1, SC-004) | PASS |
| Vikram: same shell and menu as Arjun | PASS |
| Kabir: Sara's menu plus Onboarding (US1-5) | PASS |
| Kabir, `/approvals`: refused | PASS |
| Meera: the Manager menu (US3-3) | PASS |
| Two browsers: switching user in one leaves Sara signed in in the other | PASS |

The browser console showed no messages when read after the role walk.

## 4. Speed: `npm run measure -- --url https://peoplehub-w1m5.onrender.com` (warm)

**PASS**: every load under 2 seconds (11 addresses, 6 users, 5 loads each).

| Address | Median | Slowest |
|---|---|---|
| /sign-in | 205 ms | 1522 ms |
| /api/status | 200 ms | 1040 ms |
| / | 203 ms | 821 ms |
| /people | 205 ms | 611 ms |
| /my-leave | 208 ms | 1047 ms |
| /approvals | 204 ms | 405 ms |
| /leave-settings | 206 ms | 828 ms |
| /onboarding | 205 ms | 719 ms |
| /activity-log | 205 ms | 413 ms |
| /assistant | 206 ms | 819 ms |
| /no-such-page | 209 ms | 1780 ms |

This ran with the 150 sample people, as T055 and quickstart section 9 say. It is not a run at 500
(SC-006's size); that was done locally in T053 (quickstart section 8).

The script was run from the working tree on `feature/002-people`. `git diff main` shows no change to
`scripts/`, `lib/seed/`, `lib/domain/sections.ts`, `lib/domain/session-token.ts` or the 001
quickstart.

## 5. Data and files

- No check changed data (sign-in, page loads and the measure script only read), so I did not run
  `npm run db:seed`.
- Files written: this report only. `specs/001-foundation/tasks.md` is unchanged. Nothing committed.

## 6. Note, 2026-12-04: SC-007 closed, T055 ticked

The coordinator timed SC-007 on the next deploy (0.2.0, `main` 6bca276, not the 1cc73ad deploy
above). The builder copied this from `specs/002-people/delivery/log.md` and did not measure it again:

> 2026-12-04 11:1x | coordinator | deploy 0.2.0 | GitHub deployment 8276353976: in_progress 04:02:26Z, success 04:04:10Z. Poll (2 s) saw 6bca276 at 04:05:09 laptop time. Laptop clock is ~67 s fast (GitHub Date header 04:04:17 vs laptop 04:05:24-26; Render Date header agrees), so first seen live ≈ 04:04:02Z ±2 s, before the success mark. SC-007 (new version within 1 min of deploy finishing): PASS. The 001 T055 "71 s" reading matches the same ~67 s skew

So "within a minute" in section 1 is now **PASS**. By the same line, the 71 s in section 1 matches
a laptop clock that runs about 67 s fast. The "NOT ticked" result at the top is replaced by this
note. T055 is ticked in `specs/001-foundation/tasks.md`.

