# Batch 17: builder report (T052, T053)

Date: 2026-12-04. Both run and ticked. Nothing committed. The database holds a fresh 150-person
seed (checksum `d3f20e36…f029`). Servers and browser sessions are stopped.

**Read first (SC-006):** the first speed run **failed**: the very first `/sign-in` after the app
started took 3.5 s. A second run on the warm app passed. Details in section 8 below.

## 1. Tasks

| Task | State |
|---|---|
| T052 | Done, ticked |
| T053 | Done, ticked. One failed run, then a pass on a warm app (section 8) |

No `[Rule]` tasks, so no Opus subagent.

## 2. T052: Principle V (one line)

Pass: `app/` and `lib/data/` hold no SQL `insert`, `update` or `delete` (the only word hits are
JavaScript `delete` statements in `lib/data/db.test.ts`); the database writes are in `scripts/`.

## 3. Quickstart section 2: rules

| Box | Result |
|---|---|
| `npm test`: type check and every test | pass: 16 files, 480 tests |
| `npm run lint` | pass |
| `npm run build` | pass |
| `npm run db:check` | pass: 14 PASS, 0 FAIL |
| `npm run db:seed -- --dry-run` twice: same counts and checksum | pass |

## 4. Sections 3 and 4: run and walkthrough (`npm run dev`, browser session `builder`, auto-connect unset)

| Box | Result |
|---|---|
| `/` signed out lands on the sign-in list | pass |
| `/activity-log` and `/nothing-here` signed out go to the sign-in list | pass |
| The page says it is a demo with sample data | pass |
| Six people in order Priya, Arjun, Sara, Vikram, Kabir, Meera, each with a label; no Exited person | pass |
| Priya: "Priya Nair", "HR Admin" | pass |
| Priya: all eight sections in the menu | pass |
| Priya: each section shows its phase line | pass |
| Priya: `/nothing-here` shows "Page not found" and a link home | pass |
| Switch to Arjun: name, role and menu change | pass |
| Back after the switch (6 presses): Priya's name never shown | pass |
| Arjun's menu: Home, People, My leave, Approvals, Onboarding, HR assistant | pass |
| Arjun: `/leave-settings`, `/activity-log` refused with a link home | pass |
| Sara's menu: Home, People, My leave, HR assistant | pass |
| Sara: `/approvals`, `/leave-settings`, `/onboarding`, `/activity-log` refused; no crash or blank page | pass |
| Vikram: same menu as Arjun | pass |
| Kabir: Sara's menu plus Onboarding | pass |
| Kabir: `/approvals` refused | pass |
| Meera: Manager menu | pass |
| Two browsers (second session `builder-second`): Sara stays signed in after the first switches user | pass |

No console errors.

## 5. Section 5: sample data (`npm run db:seed`, run twice)

| Box | Result |
|---|---|
| 150 employees, 6 departments, 4 leave types, 1 policy, 0 log entries | pass |
| Holidays (17 in 2026, 16 in 2027) and allocations (450 and 441) for both years; 26 January in both | pass |
| "Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1" | pass |
| Second run: same counts and checksum | pass |
| US3-3: Meera has 12 direct reports (read-only query) | pass |

## 6. Section 6: an exit takes effect at once

| Box | Result |
|---|---|
| Sara set to `exited` while signed in; reload goes to the sign-in list; Sara not listed | pass |
| `npm run db:seed` puts the data back; Sara is listed and can sign in | pass |

As in batch 14, I also had to clear `demo_login_order`: the database refuses an Exited person on
the sign-in list.

## 7. Section 7: status address

| Box | Result |
|---|---|
| `/api/status`: 200, `{"version":"dev","status":"healthy"}`, `no-store`, no cookie | pass |
| Wrong `DATABASE_URL` (that process only): 503, `"cant_reach_data"`; sign-in page shows "We can't load the sample users. Try again." | pass |

`.env.local` unchanged (checksum compared).

## 8. Section 8: speed at 500 people (production build, `npm start`)

| Box | Result |
|---|---|
| Every address under 2 seconds for all six users (SC-006) | **first run: fail. Warm run: pass** |
| `npm run db:seed` back to 150 | pass |

**Run 1** (only `/api/status` had been called since the start), exit 1: `/sign-in` slowest
3536 ms (median 206 ms). Every other address stayed under 1.04 s.

**Cause, as far as measured:** after a fresh start, the first `/sign-in` request took 3.50 s, the
second 0.39 s and the third 0.60 s. So it is the first request to a just-started app. I did not
measure how the 3.5 s splits between starting up and the first database connection.

**Run 2** (after those three requests), exit 0:

```
Address               Median   Slowest
/sign-in              206 ms    418 ms
/api/status           201 ms   1436 ms
/                     408 ms   1028 ms
/people               408 ms    722 ms
/my-leave             411 ms    722 ms
/approvals            409 ms   1035 ms
/leave-settings       412 ms    617 ms
/onboarding           409 ms   1024 ms
/activity-log         411 ms    619 ms
/assistant            410 ms   1059 ms
/no-such-page         405 ms    515 ms
PASS: every load took less than 2 seconds.
```

The plan sets the target "on a warm app" (`plan.md`, Performance Goals; research.md section 9), so
run 2 is the one that matches it. `quickstart.md` section 8 does not say to warm the app, and
`measure.ts` does not do it, so following the steps literally can fail. The batch 15 pass had one
request to `/sign-in` before measuring, which I did not say in that report.

This matters for T055: on the live site, open it once before measuring.

## 9. Not run

Quickstart section 1 (set-up, done once earlier) and section 9 (deploy: T054 is the owner's, T055
follows it). The boxes in `quickstart.md` are not ticked, because builders may not edit it.

## 10. Files changed (`git status --short`)

```
 M specs/001-foundation/tasks.md                    ticks T052, T053
?? specs/001-foundation/delivery/batch-17-builder.md
```
`specs/001-foundation/delivery/log.md` is also modified, not by me. No code changed. Two short
helper scripts were written in the repo root to reach the database, run once and removed.

## 11. Data changes

Real seeds: twice at 150 (section 5), once after the exit test, twice at 500 for the speed runs,
each followed by a seed back to 150. One `update` of Sara's row for section 6. The last write is a
150-person seed.

## 12. Questions
1. SC-006: accept the warm-app pass, or should `quickstart.md` section 8 (or `measure.ts`) warm the
   app first? Either change is the planner's.

## 13. Deviations from the task text
None. Choices: the walkthrough used the development server, as section 3 says; the two-browser box
used a second session name.

## 14. Parking-lot ideas added
None.
