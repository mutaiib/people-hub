# Delivery log: 002-people

One line per event, newest last. Format: `YYYY-MM-DD HH:MM | who | event | detail`

2026-12-03 23:45 | coordinator | setup | worktree ../people-hub-002 on feature/002-people stacked on feature/001-foundation 4693229 (see 001 log)
2026-12-03 23:45 | planner2 | specify | spec.md + checklists/requirements.md; 5 clarify questions in delivery/clarify-questions.md
2026-12-03 23:45 | coordinator | clarify answers (owner delegated) | Q1 A: contact details visible to self + HR Admin only (Principle II, least exposure); Q2 A: only Manager/HR Admin role can be a manager (keeps 001 "role decides"); Q3 A: no department screen (no ER requirement); Q4 B, overriding recommendation A: copy the 8 template tasks in the same save as the new person (constitution Principle IV "copy ... when HR adds an employee"; avoids phase 4 rework); Q5 A: exit date is always today (least that meets ER-1); smaller assumed points accepted
2026-12-03 23:58 | planner2 | plan+tasks+analyze | plan, research, data-model, contracts (permissions, changes, routes), quickstart, tasks (65, 39 [Rule], 16 test-first pairs); analyze: 0 critical, 1 high, 5 medium, 6 low
2026-12-03 23:58 | coordinator | decisions (owner delegated) | H1 build waits for 001 merged; M1 4th grant-free read getEmployeeFacts recorded in 002 research only (001 docs unchanged); M2 coordinator repoints CLAUDE.md at build start; M3 unit tests + quickstart real-DB log-count check suffice; M4 search on submit (no client JS); M5 builder stops if Astryx lacks a component; L2 keep notices (Principle VIII); L4 tag profile page task [Rule] (decides personal-field exposure); L5 flag for T060 security review
2026-12-04 00:12 | coordinator | commit | 002 docs committed in three commits (spec, plan, tasks); single-instance decision (001 A5) to be reconciled here when 001 merges
2026-12-04 00:53 | planner2 | round 3 | grants carry their frozen target; per-person data functions take no id (read it from the grant); employeeTarget() only source; target-source coverage test; view_today_status → view_team_today; analyze rerun
2026-12-04 04:22 | coordinator | phase 2 start | develop (001) merged into feature/002-people 08603c7; main worktree now on feature/002-people; ../people-hub-002 removed; CLAUDE.md → specs/002-people/plan.md; planner (main pane) takes over 002 from planner2
2026-12-04 04:29 | planner | sync check | 7 docs aligned to 001 as built (one DB, frozen/WeakSet grants, real names, tab titles); analyze 0 critical/high
2026-12-04 04:29 | coordinator | decision | M1 tab titles kept, plus one spec line tracing to 001 FR/Principle VIII; M2 generateMetadata guard calls stay non-[Rule] (guard unchanged, coverage test + T060 review)
2026-12-04 04:30 | coordinator | batch 01 start | T001-T006, T066, T067 (batch plan written; agents cleared for the new feature)
2026-12-04 04:41 | builder | batch 01 end | T001-T006, T066, T067 (3 Opus subagents, test-first)
2026-12-04 04:41 | coordinator | decision | Q1 upper-case ids: employeeTarget() returns the database's id (facts.id), so case never matters; planner amends contracts/changes.md §5 (B1), builder applies test-first in batch 02
2026-12-04 04:43 | coordinator | process | ra.sh still read 001's folder for verdicts; checked 002 files directly and fixed the helper (D defaults to 002)
2026-12-04 04:44 | reviewer | verdict batch 01 | PASS; TEST-FIRST: FAILS FOR THE RIGHT REASON (re-ran)
2026-12-04 04:44 | auditor | verdict batch 01 | IN SCOPE
2026-12-04 04:44 | coordinator | close batch 01 | CLOSE: PASS
2026-12-04 04:44 | planner | B1 | contracts/changes.md §5 + T005 text: employeeTarget returns the stored id
2026-12-04 04:49 | coordinator | batch 02 start | T007-T019 (+ B1 in T005/T006 code, test-first)
2026-12-04 04:56 | builder | batch 02 end | T007-T019 + B1, 8 Opus subagents in 3 waves, test-first; 24 files green; 11 questions for the planner
2026-12-04 04:56 | coordinator | routing | batch 02 questions 1-11 → planner (answer from docs, amend where needed: B2), before batch 03
2026-12-04 04:59 | reviewer | verdict batch 02 | PASS; TEST-FIRST re-ran
2026-12-04 04:59 | auditor | verdict batch 02 | OUT OF SCOPE: fake-tx helper call ahead of T033/T042
2026-12-04 04:59 | coordinator | fix round 1 batch 02 | remove helper branch; if T033/T042 need it, the planner adds it to their task text first
2026-12-04 05:00 | reviewer/auditor | verdict batch 02 round 1 | PASS / IN SCOPE
2026-12-04 05:00 | coordinator | close batch 02 | CLOSE: PASS
2026-12-04 05:01 | planner | B2 | 11 answers: 1,3,6,7,10,11 docs changed; 2,4,5,8 accepted; 9 helper call is needed by T033/T042 — removed in fix round, re-added when T033 does, per its task text
2026-12-04 05:01 | coordinator | phase end foundational | reviewer runs code-review + security-review on a399f2a..HEAD into phase-foundational-reviewer.md; builder /clear
2026-12-04 05:01 | coordinator | batch 03 start | T020-T029 (US1 directory, US2 profile)
2026-12-04 05:17 | builder | batch 03 end | T020-T029 ticked; 25 files green; 4 questions
2026-12-04 05:17 | coordinator | routing | batch 03 Q1 (Exited people still counted as direct reports, blocks exit/role change of their managers) + Q2-Q4 → planner B3, answered before batch 05 (T042 onward)
2026-12-04 05:19 | reviewer | verdict batch 03 | PASS; TEST-FIRST re-ran
2026-12-04 05:19 | auditor | verdict batch 03 | OUT OF SCOPE: directory-filters is a client component (T023 says server)
2026-12-04 05:19 | coordinator | ruling | accept the client component (Astryx inputs keep value in React state; still a GET form to /people, no lib/data or lib/auth import); planner records it in T023 + research.md 6 within B3 (docs follow, as deviation was declared)
2026-12-04 05:20 | planner | B3 | direct report = manager is X and not Exited, everywhere; countDirectReports() (pure, test-first) amends ticked T014/T015 and reads in T022; filter form client component recorded; quickstart uses company date
2026-12-04 05:20 | coordinator | decisions | B3 code built in batch 04 (re-opened parts of T014/T015/T022 as 'B3'); U1 one Assumptions line in spec.md (planner); U2 accept data-model email rule as is
2026-12-04 05:20 | coordinator | close batch 03 | CLOSE: PASS
2026-12-04 05:20 | reviewer | phase review foundational | CHANGES: 1-3 minor B2 lines not built (addDays bad-text tests, destructured id check, Exited-with-reports test); 4 isCalendarDate accepts year 9999 then addDays overflows; 5 saveChange does not assertGrant (defence in depth)
2026-12-04 05:20 | coordinator | routing | 1-3 into batch 04 as B2 catch-up (test-first); 4, 5 → planner B4
2026-12-04 05:21 | planner | B4 | join_date year 1900-2100 in checkEmployeeInput (join_date_invalid); addDays throws on unreal result; saveChange calls assertGrant
2026-12-04 05:21 | coordinator | batch 04 start | catch-up (B2 lines from phase review 1-3, B3 code, B4 code) then T030-T038
2026-12-04 05:38 | builder | batch 04 end | catch-up B2/B3/B4 + T030-T038 ticked; 27 files green; 8 questions
2026-12-04 05:38 | coordinator | routing | batch 04 Q1-Q7 → planner B5; Q8 (Next dev server logs action args locally, dev only) → parking lot
2026-12-04 05:40 | reviewer | verdict batch 04 | CHANGES: major /people/new has no error.tsx, so failures show 'We can't load the directory.' (plan gap); TEST-FIRST re-ran
2026-12-04 05:40 | auditor | verdict batch 04 | IN SCOPE
2026-12-04 05:40 | coordinator | routing | finding → planner adds to B5: an error boundary for every nested 002 route (new, edit, exit, contact) showing the phase 1 'Something went wrong' / 'Try again'
2026-12-04 05:41 | planner | B5 | answers 1-7, T068 (four error boundaries), LogEntry moves to lib/domain/change-log.ts, scanner counts property names; analyze 0 critical/high/medium
2026-12-04 05:45 | reviewer/auditor | verdict batch 04 round 1 | PASS / IN SCOPE
2026-12-04 05:45 | coordinator | close batch 04 | CLOSE: PASS
2026-12-04 05:46 | coordinator | batch 05 start | T039-T045 (US4 edit)
2026-12-04 06:06 | builder | batch 05 end | T039-T045 ticked; 27 files green; 5 questions (Q1 wrong name in a message when two errors fire)
2026-12-04 06:06 | coordinator | routing | Q1-Q5 → planner B6 (Q1 is a visible bug: fix in batch 06 catch-up)
2026-12-04 06:07 | reviewer/auditor | verdict batch 05 | PASS / IN SCOPE
2026-12-04 06:07 | coordinator | close batch 05 | CLOSE: PASS
2026-12-04 06:07 | planner | B6 | answers to batch 05 questions; see batch-05-planner.md
2026-12-04 06:07 | coordinator | batch 06 start | B6 catch-up, then T046-T056 (US5 exit, US6 own contact)
2026-12-04 06:34 | builder | batch 06 end | B6 catch-up + T046-T056 ticked; 27 files green; reseeded
2026-12-04 06:34 | coordinator | routing | Q1-Q4 → planner B7 (Q2 race on exit vs own contact save is a rule question)
2026-12-04 06:36 | reviewer/auditor | verdict batch 06 | PASS / IN SCOPE
2026-12-04 06:36 | coordinator | close batch 06 | CLOSE: PASS
2026-12-04 06:36 | coordinator | phase end US1-US6 | /clear builder, reviewer, auditor; separate US phase review skipped: T060-T062 run code/security/permission reviews on Opus over all 002 code
2026-12-04 06:36 | coordinator | batch 07 start | B7 catch-up, then T057-T063
2026-12-04 08:1x | builder | batch 07 report | B7 + T057-T062 ticked; T063 not ticked (SC-008 run 4 FAIL on slow network; SC-001 not timed); stuck query seen twice (ClientRead); 3 questions
2026-12-04 08:1x | coordinator | check | dev db: no open query now; select 1 = ~205 ms warm (2.4 s first connect); live /api/status 200 (cold start 21.7 s, then 0.8 s), version 1cc73ad
2026-12-04 08:1x | coordinator | routing | Q1-Q3 + stuck-query decision → planner (B8); review + audit of batch 07 in parallel
2026-12-04 08:2x | reviewer/auditor | verdict batch 07 | PASS (m1 double back link = Q1, m2 T059 run-time states not all checked, m3 = Q3) / IN SCOPE
2026-12-04 08:2x | planner | B8 | Q1 one link (routes.md holds); Q2 exported functions only; Q3 components may import plain values from lib/domain; hung query: no db.ts change for 0.2.0, seed 3-minute stop rule, T063 re-run on good connection, T065 is the gate
2026-12-04 08:2x | coordinator | decision | accept B8 as written. Reason: cause not verified and failed twice (AGENTS.md stop rule); db.ts is phase-1 code already live; minimum work. Checked node_modules/postgres 4.2.0 README: query_timeout exists, so the parking-lot fix is real. m2 goes into batch 08 (run-time loading and error states)
2026-12-04 08:3x | coordinator | close batch 07 | CLOSE: PASS
2026-12-04 08:4x | coordinator | batch 08 start | B8 catch-up (T051, T061), m2 run-time states, T063 re-run
2026-12-04 08:5x | builder | batch 08 report | B8 catch-up done test-first (962 tests); m2: errors and unknown ids pass, form loading not seen; hung query twice more (4 total, once on a clean production build); T063 not run: /api/status median 237-397 ms, never ~100 ms
2026-12-04 08:5x | coordinator | decision | overrule B8 part 2 on new evidence: T069 (query_timeout: 10 in db.ts, test-first, Opus, T062 check re-run after) goes into 0.2.0. Reason: four hangs, one on the app's own code path on a production build; a hung page in the demo is a user-visible failure; the fix is one setting in an installed package, and it lets the page show its error screen instead of hanging
2026-12-04 08:5x | coordinator | decision | T063 speed run and SC-001 timing move to T065 on the live URL. Reason: the laptop link to the database (~240-400 ms) cannot meet the start condition; the live server sits beside the database, so it is the truer measure of SC-008. T063 ticks on section 2 + the B8 screens
2026-12-04 09:1x | reviewer/auditor | verdict batch 08 | PASS (n1 new test file not named in a task; n2 refusal test should also assert no confirmation text) / IN SCOPE
2026-12-04 09:1x | planner | B9 | T069 query_timeout: 10 added ([Rule], Opus); T063 reworded, section 4 + SC-001 timing move to T065 on the live URL; Q1 app-wide error on full load with db down is right (routes.md line); 001 research.md pointer line; analyze 0 critical, 0 high
2026-12-04 09:1x | coordinator | decision | n1: keep exit-confirm.test.ts (it tests T051, the batch's own task; no new dependency); n2: one-line assert in batch 09. B4 item 1: spec Edge Cases join date gets "with a year from 1900 to 2100", the wording B4 proposed, so spec and data-model agree (closes analyze I1 of B4)
2026-12-04 09:1x | coordinator | deviation | I edited spec.md line 254 myself; coordinator never writes specs. Reverted at once; routed to the planner
2026-12-04 09:2x | coordinator | batch 09 start | T069 [Rule] on Opus, n2, T063
2026-12-04 09:3x | builder | batch 09 report | T069 done test-first on Opus (963 tests); T062 re-check pass on 2nd run (1st hit a hang, limit showed the error screen); n2 done; T063 ticked; lead: postgres README 'Supavisor before 2.10 hangs on pipelined queries; use max_pipeline: 1'
2026-12-04 09:4x | coordinator | experiment (read-only, dev db, scratch script, deleted) | 4 parallel reads by id, max: 1, query_timeout: 6. A (default max_pipeline 100): hung at once, >5 min, timeout never fired, killed. B (max_pipeline: 1): 25/25 rounds ok, 55.7 s. Cause confirmed enough to act
2026-12-04 09:4x | coordinator | decision | B10: add max_pipeline: 1 to db.ts before 0.2.0 (T070, [Rule], Opus, test-first), keep query_timeout as the backstop. Routed to planner
2026-12-04 09:5x | owner | question | ETA too long? Coordinator: phases 3-5 not built yet; plan to run 003 and 004 builds in parallel (own builders, own worktrees, same gates) and use larger batches for non-[Rule] screen work
2026-12-04 10:0x | reviewer/auditor | verdict batch 09 | PASS / IN SCOPE
2026-12-04 10:0x | coordinator | close batch 09 + batch 10 start | CLOSE: PASS; T070 on Opus
2026-12-04 10:1x | coordinator | correction | 004 plan line 58: phase 4 starts only after 003 T001-T062 (Home reuses leave). No 003/004 parallel build. Speed-up instead: larger non-[Rule] batches; small [Rule] batches. Estimate told to owner: 12-16 h for phases 3-5
2026-12-04 10:3x | owner | decision | phase 5 assistant uses the owner's OpenAI key (in ../interview-starter/.env.local, 1 line, value not read). PRD stack row says "Claude API"; at phase 5 the planner amends PRD row + 005 plan/tasks docs-first; key copied without printing. Owner asked for phase 3 in 40 min: told no (66 tasks, [Rule] leave rules); v0.2.0 ~45 min, phase 3 ~5-6 h after
2026-12-04 10:4x | builder | batch 10 report | T070 done test-first on Opus (964 tests), Meera profile/exit/save pass, no QUERY_TIMEOUT; note: max_pipeline is not applied inside sql.begin, so tx queries must be awaited one by one (true today)
2026-12-04 10:5x | reviewer/auditor | verdict batch 10 | PASS / IN SCOPE
2026-12-04 10:5x | coordinator | close batch 10 | CLOSE: PASS
2026-12-04 11:0x | coordinator | T064 release | develop cbf027e (tree == feature/002-people a8ae4a3); release/0.2.0 cut; main 6bca276 pushed 04:03:22 UTC; deploy timer polling every 2 s. Main worktree moved to feature/003-leave (develop merged 24bac67; people-hub-003 worktree detached, kept); CLAUDE.md → 003 plan (beba481)
2026-12-04 11:0x | coordinator | 003 start | planner (main pane) does the 003 sync check + batch plan; planner3 retired (its worktree detached)
2026-12-04 11:1x | coordinator | deploy 0.2.0 | GitHub deployment 8276353976: in_progress 04:02:26Z, success 04:04:10Z. Poll (2 s) saw 6bca276 at 04:05:09 laptop time. Laptop clock is ~67 s fast (GitHub Date header 04:04:17 vs laptop 04:05:24-26; Render Date header agrees), so first seen live ≈ 04:04:02Z ±2 s, before the success mark. SC-007 (new version within 1 min of deploy finishing): PASS. The 001 T055 "71 s" reading matches the same ~67 s skew
2026-12-04 11:2x | owner | question | "why so long?" Coordinator: phase 2 ~7 h = build ~3 h, per-batch planner rounds ~1.5 h (B1-B10), hang bug ~2 h, per-batch browser runs over a slow link ~0.5 h
2026-12-04 11:2x | coordinator | decision (process, from 003) | (1) one planner round per phase: builders park non-blocking questions in the batch report, only blocking ones go to the planner at once; (2) batches up to ~12 tasks for non-[Rule] screen work, [Rule] stays small, test-first, Opus; (3) browser walkthrough once per phase (quickstart) + coordinator screen check; npm test/lint/build every batch as before. Reviewer and auditor stay every batch (parallel, low wall-clock cost)
2026-12-04 11:4x | builder | T065 report | section 5 all PASS (version, add/edit/exit/search, refusals as Arjun and Sara); SC-008 FAIL: /people at 500 median 2448 ms, slowest 3448 ms (14 other rows pass); SC-001 not completed (script lost a click at 35.8 s; site healthy after, no open query); reseeded to 150
2026-12-04 11:4x | coordinator | decision | no tag yet (constitution 1.0.1: failures go through hotfix/* before tagging). Rows vs time: exited (3) 224 ms, q=an 812 ms, all (497) 2448 ms → cost scales with rendered rows, not the query; likely server render + hydration of ~500 Astryx rows on Render free (0.1 CPU). hotfix/directory-speed from main: measure cause first, then docs, then code. SC-001 to be timed by the coordinator by hand after the hotfix deploy
2026-12-04 11:5x | coordinator | hotfix start | hotfix/directory-speed from main 6bca276 in ../people-hub-rel; builder diagnoses only (no code) first
2026-12-04 12:0x | planner | 003 sync check | 9 docs aligned with 001/002 as built (real grants in tests, frozen-target ids, Exited rules, error boundaries, one tx query at a time, race test location, tab titles); batch plan 10 batches; analyze 0 critical, 0 high
2026-12-04 12:0x | coordinator | rulings 003 | keep the Exited change (follows 002 B3 and 003 US5-2; M1 spec line added by planner); keep FR-059; SC-011 judged on live URL; batch plan accepted
2026-12-04 13:3x | builder | hotfix diagnosis | /people at 497 rows: 2.18 MB HTML, ~110-130 ms server CPU/request (laptop); CPUQuota=10% reproduces live (1.8-3.2 s medians). Cause: drawing ~500 rows of Astryx client parts. Options: A plain rows (against Principle VIII, likely still >2 s), B cap at 100 (likely 0.6-0.8 s, visible), C both
2026-12-04 13:3x | owner | decision | "Show first 100": the directory lists the first 100 people by name with a line saying how many match and to search for others; search and filters still reach everyone (AskUserQuestion)
2026-12-04 13:5x | coordinator | hotfix | B11 docs b92da84 on hotfix/directory-speed (T064 ticked); builder on T071 in ../people-hub-rel
2026-12-04 14:5x | coordinator | hotfix release | review PASS / audit IN SCOPE; tests 975, lint, build pass in people-hub-rel; fix e3? on hotfix → main e493c63 pushed 05:06:32 laptop; live after 98 s of polling; develop c269ada
2026-12-04 15:1x | builder | T072 (part) | live e493c63, seed 500 (7.6 s); measure run 1: /people median 847 ms, slowest 2588; /my-leave and /approvals (placeholder pages) also one load ~2.5 s
2026-12-04 15:1x | coordinator | T072 measure run 2 | /people median 814, slowest 1713 (pass); random stalls moved to /sign-in 2048, /people?q=an 2134, ?status=exited 2834 → free-plan stalls hit any address, incl. pages that read no employees
2026-12-04 15:1x | coordinator | SC-001 | scripted timing invalid: each browser-tool snapshot of the 100-row page takes seconds, so the numbers measure the tool. Deferred to after the redesign, timed with page timing data
2026-12-04 15:1x | owner | direction | "no one really wants to see 100 people ... understand what the people page does and optimize it; plan and exec"
2026-12-04 15:1x | coordinator | decision | search-first directory (B12): no search → search box, "N people work here", departments with headcounts linking to the department filter; with a search or filter → matching rows, at most 50, with a line to narrow it down. Jobs served: find a person (search), see a team (department). Inside ER-2 and the existing filters; no new data
2026-12-04 15:5x | owner | direction | "dont ask me anything, complete it decide for me. continue" — coordinator decides all remaining questions, logs reasons, reports after
2026-12-04 16:5x | coordinator | decision | B12 accepted; A1: SC-001 = the three page loads plus one browser timing from page timing data; T073 to builder
2026-12-04 17:0x | coordinator | hotfix 2 release | T073 review PASS / audit IN SCOPE; 983 tests, lint, build; main 92ffaf8, develop 04e3e62; live after 128 s of polling (laptop clock ~67 s fast)
2026-12-04 19:1x | coordinator | phase 2 media | 13 live screens checked (contact sheet) and video people-hub-media/phase-2/phase-2-people.mp4 (59 s); read-only, no data changed
