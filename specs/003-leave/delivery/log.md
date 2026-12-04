# Delivery log: 003-leave

One line per event, newest last. Format: `YYYY-MM-DD HH:MM | who | event | detail`

2026-12-04 01:09 | coordinator | setup | worktree ../people-hub-003 on feature/003-leave stacked on feature/002-people f20d561
2026-12-04 01:09 | planner3 | specify | spec.md; 5 clarify questions
2026-12-04 01:09 | coordinator | clarify answers (owner delegated) | Q1 A (own allocation, else type default; bulk set per year); Q2 A (one request inside one calendar year); Q3 A (past dates back to 1 Jan this year); Q4 A (always computed, may go negative, blocks new requests of that type); Q5 A ("View leave" on profile reusing My leave layout, read-only)
2026-12-04 01:23 | planner3 | plan+tasks+analyze | 64 tasks in 10 phases; analyze 0 critical, H1 fixed, M4 fixed
2026-12-04 01:23 | coordinator | decisions | M1 keep race test (SC-007, PRD §6 'two approvals cannot overspend') but it never deletes activity_log rows: run on request only, leave its rows, reload sample data after (planner3 to amend T030); M2-M3, L1, L4, points 4-6 accepted; CLAUDE.md repointed at build time
2026-12-04 02:42 | coordinator | routed from 001 T051 | CR9/CR9b: functions added by later migrations are executable by anon via PUBLIC; service_role keeps default rights on later tables → planner3 amends 003 (first migration + db:check)
2026-12-04 04:22 | planner3 | round 3 | CR9/CR9b: new contracts/database.md, T002a ([Rule] db:check first) and T002b ([Rule] revoke-only migration); 66 tasks
2026-12-04 12:1x | coordinator | 003 batch 01 start | builder2 (Sonnet, new pane wQ:pJ, replaced dead planner2) on T001-T006; T002b migration written but NOT applied until the hotfix stops using the db
2026-12-04 12:3x | builder2 | batch 01 report | T003-T006 done test-first on Opus (1012 tests); T001 checks pass, seed not run; T002a fails on 3 names not 5 (sequences already locked) → stop per contract; T002b not written. Q to planner
2026-12-04 12:4x | reviewer/auditor | verdict batch 01 | PASS (no findings T003-T006) / IN SCOPE
2026-12-04 12:4x | planner | B01 | 3 failures is the right test-first result (sequences already closed; the 2 sequence lines stay as guards, section 3 SQL unchanged); contract section 1 and 5, T002a, T002b updated
2026-12-04 12:4x | coordinator | decision | T002b applied only after hotfix/directory-speed is merged and its live re-check (seed 500 → 150) is done: after the lockdown, db:seed stops on branches without the file
2026-12-04 12:4x | coordinator | close batch 01 | CLOSE: PASS
2026-12-04 12:5x | coordinator | batch 02 start | builder2: T002a tick, T002b file (not applied), T007-T014
2026-12-04 13:1x | builder2 | batch 02 report | T002a ticked; T002b file written (equals contract section 3), not applied; T007-T014 pure rules test-first on 3 Opus subagents (1112 tests)
2026-12-04 13:1x | reviewer/auditor | verdict batch 02 | PASS / IN SCOPE
2026-12-04 13:1x | coordinator | close batch 02 | CLOSE: PASS
2026-12-04 13:2x | coordinator | batch 03 start | builder2: T002, T015-T017, T039, T040 + n1 (batch 02 reviewer)
2026-12-04 14:1x | coordinator | screen check after batch 03 | local dev, real db: Sara My leave (Annual 18/0/3/15 matches her pending 22-24 Dec, 3 working days), year links 2026/2027, request table with Cancel request link (page comes in batch 07); Arjun → Sara's profile → View leave works; Arjun → Meera's leave: "You don't have access to this". Shots: people-hub-media/phase-3/check-03
2026-12-04 14:3x | reviewer/auditor | verdict batch 03 | PASS / OUT OF SCOPE (typeOption lacked "days") → fix round 1 test-first → IN SCOPE
2026-12-04 14:3x | coordinator | close batch 03 | CLOSE: PASS
2026-12-04 14:3x | coordinator | batch 04 start | builder2: T019-T022 ([Rule], Opus)
2026-12-04 15:2x | coordinator | order | batch 06 before 05: batch 04 Q1 (holiday years in approve) must be answered before T029, the planner is on 002 B12; batch 06 does not touch approval
2026-12-04 15:4x | reviewer/auditor | verdict batch 04 | PASS (4 notes, none blocking; reviewer resent after an API error) / IN SCOPE
2026-12-04 15:4x | coordinator | close batch 04 | CLOSE: PASS on the staged tree only (batch 06 running in the same folder)
2026-12-04 16:0x | coordinator | routing | batch 04 + 06 parked questions → planner4 (Fable, idle; main planner on 002 B12 after an API error resend) as amendment C1; batch 06 review/audit started
2026-12-04 16:3x | reviewer/auditor | verdict batch 06 | PASS / IN SCOPE
2026-12-04 16:3x | planner4 | C1 | approve loads holidays of the request's own year; settings field names fixed as built; remove-holiday year read first; two gaps fixed (cancel redirect year T037, Approvals holiday years T031); no built [Rule] code reworked
2026-12-04 16:3x | coordinator | decision | accept C1 as written (design details, nothing a user sees changes)
2026-12-04 16:3x | coordinator | close batch 06 | CLOSE: PASS
2026-12-04 16:4x | coordinator | batch 05 start | builder2: T026-T030; race test written, not run until T002b is applied
2026-12-04 17:3x | builder2 | batch 05 report | T026-T029 test-first on Opus with C1; T030 race test written, not run (needs T002b)
2026-12-04 17:3x | reviewer/auditor | verdict batch 05 | PASS / IN SCOPE
2026-12-04 17:3x | coordinator | close batch 05 | CLOSE: PASS
