# Delivery log: 004-onboarding

One line per event, newest last. Format: `YYYY-MM-DD HH:MM | who | event | detail`

2026-12-04 01:30 | coordinator | setup | worktree ../people-hub-004 on feature/004-onboarding stacked on feature/003-leave 7782443
2026-12-04 01:30 | planner4 | specify | spec.md; 5 clarify questions
2026-12-04 01:30 | coordinator | clarify answers (owner delegated) | Q1 A no template screen — reading of constitution VI: "change as data" = stored as data, no code change; PRD has no template-edit requirement; FLAG to owner in phase summary; Q2 A HR marks Manager tasks when the new hire has no manager (mirrors LV-5); Q3 A my tasks = open tasks I may mark done; Q4 A HR sees company-wide approvals and off-this-week; Q5 A filters: actor, kind, date range
2026-12-04 01:45 | planner4 | plan+tasks+analyze | 45 tasks; analyze 0 critical; C1 Principle VI reading flagged for owner (coordinator decided A under delegation); smaller points accepted
2026-12-04 23:0x | planner4 | 004 sync check | 9 docs aligned with 001-003 as built (5 build breakers avoided: cast grants, Home parts importing lib/data, missing target-source files, key type order, Set-days log wording); batch plan 8 batches; analyze 0 critical, 0 high
2026-12-04 23:0x | coordinator | rulings 004 | accept all six: Exited former report's checklist closed to the Manager (003 rule); keep FR-052; Home parts in app/(app)/_home/; SC-012 on live; merge 003 + CLAUDE.md before batch 01; batch plan accepted
2026-12-05 00:1x | coordinator | decision | merge batches 02+03 into one [Rule] batch (10 tasks, all test-first on Opus) to cut one review cycle; batch 01 (guard) stays alone. Main folder on feature/004-onboarding (develop with 003 merged, 318bf5e); CLAUDE.md → 004 plan
2026-12-05 00:4x | coordinator | release 0.3.0 | tag v0.3.0 on main 6921698; develop 2a53159 (T063, T064 evidence); phase 3 video people-hub-media/phase-3/phase-3-leave.mp4 from the 13 walkthrough screens (checked by contact sheet)
2026-12-05 00:5x | coordinator | ruling batch 01 Q | permissions.ts:132 Extract<Target,{kind:"onboarding_task"}> trips T005's text check: add type OnboardingTaskTarget in lib/types.ts (an allowed file) and use it in canCompleteTask's parameter; the check stays strict. Docs first (planner4, E1), then [Rule] on Opus in the same batch
2026-12-05 01:3x | planner4 | E1 | OnboardingTaskTarget in lib/types.ts; canCompleteTask takes it; check stays strict
2026-12-05 01:3x | reviewer/auditor | verdict batch 01 | PASS / IN SCOPE
2026-12-05 01:3x | coordinator | T001 seed | safe now (phase 3 live checks done, reseeded); builder2 runs it at the start of batch 02
2026-12-05 01:3x | coordinator | close batch 01 | CLOSE: PASS
2026-12-05 01:4x | coordinator | batch 02 start | builder2: T001 seed + batches 02+03 merged (T007, T008, T014, T015, T020, T021, T029, T030, T016, T017)
2026-12-05 02:3x | reviewer/auditor | verdict batch 02+03 | PASS / IN SCOPE
2026-12-05 02:3x | coordinator | ruling Q1 | T017's PER_PERSON_FILES entry for lib/data/onboarding.ts is added in batch 04 right after T009 makes the file, by an Opus subagent; T017 ticked then (order detail, no doc change)
2026-12-05 02:3x | coordinator | close batch 02+03 | CLOSE: PASS
2026-12-05 02:4x | coordinator | batch 04 start | builder2: T002, T009-T012, T018 + T017 list entry
2026-12-05 03:3x | coordinator | ruling batch 04 Q1 | keep the contract's fallback ('This person is not onboarding…') — no extra read in the action (minimum work); parked
2026-12-05 03:5x | coordinator | screen check batch 04 | dev, as Priya, Kabir, Arjun: Onboarding list (5 new hires, progress, overdue, next task), Kabir's checklist; Mark as done only on the viewer's own tasks; Arjun sees only Kabir. people-hub-media/phase-4/check-04/
2026-12-05 03:5x | reviewer/auditor | verdict batch 04 | PASS / IN SCOPE
2026-12-05 03:5x | coordinator | close batch 04 | CLOSE: PASS
2026-12-05 04:0x | coordinator | batch 05 start | builder2: T022-T027, T031-T035 (Home, Activity log)
2026-12-05 04:4x | coordinator | rulings batch 05 | Q1 keep links under empty parts (contract puts them under the table); Q2 keep 'Nobody is onboarding right now.' alone (same as 003 Approvals); deviation 1 (client filter form, GET) accepted, same as 002 directory-filters
2026-12-05 05:0x | coordinator | screen check batch 05 | dev, Home as Priya/Arjun/Kabir (right parts per role; headcount 39/33/29/21/19/6 matches T022); Kabir marks a task done: 63%→75%, one log row 'Completed an onboarding task'. Two items for batch 06: (a) log 'When' 19:34 vs 'Done at' 19:35 — done_at likely from the app clock, log time from the DB clock; use one clock; (b) Activity log From/To fields show mm/dd/yyyy, rest of app '4 December 2026' (002 T059 pattern: format={formatDate}). people-hub-media/phase-4/check-05/
2026-12-05 05:0x | reviewer/auditor | verdict batch 05 | PASS / IN SCOPE
2026-12-05 05:0x | coordinator | close batch 05 | CLOSE: PASS
2026-12-05 05:1x | coordinator | ruling clock | no change: done_at comes from the app clock (new Date()), the log time from the DB's now(), the same pattern as 003 decided_at; the 1-minute gap is the laptop clock running 67 s fast (known). Check on live at T045 that 'When' and 'Done at' match
2026-12-05 05:1x | coordinator | decision | batches 06+07 in one brief: T037-T039 polish (incl. Activity log From/To date format as 003's date fields), then T040-T042 [Rule] reviews on Opus
2026-12-05 05:5x | coordinator | rulings batch 06+07 | Q1 builder right: filled fields read '4 December 2026'; my check-05 shot showed an empty field (browser hint, 003 C2) — no change. Q2 E2: onboardingTaskTarget follows leaveRequestTarget as built (Exited new hire → no manager), as the contract's own reference says; docs by planner4, then [Rule] test-first on Opus at the start of batch 08. Q3 E2: contract follows the code (an unexpected error in Approve on Home shows inside that part). Q4 T039 browser proofs and T042 SC-006 count run in T043
2026-12-05 06:1x | reviewer/auditor | verdict batch 06+07 | PASS / IN SCOPE
2026-12-05 06:1x | planner4 | E2 | Exited new hire: no manager on the task target (as 003 C3); new [Rule] task T042a; Home Approve error shown in its part; analyze 0 critical/high/medium
2026-12-05 06:1x | coordinator | close batch 06+07 | CLOSE: PASS
2026-12-05 06:2x | coordinator | batch 08 start | builder2: T042a [Rule], then T043 walkthrough with T013, T019, T028, T036, T039, T042
2026-12-05 07:0x | coordinator | screen check batch 08 | 24 of the 67 walkthrough screens read (contact sheets people-hub-media/phase-4/contact-a.png, contact-b.png): Active banner, already-done refusal, exited read-only checklist, former-manager refusal, part failure, page failure, log detail — all as the contract says
2026-12-05 07:0x | reviewer/auditor | verdict batch 08 | PASS / IN SCOPE
2026-12-05 07:0x | coordinator | close batch 08 | CLOSE: PASS
2026-12-05 07:2x | coordinator | T044 release | develop = feature/004 313fb48 + 003 release docs; release/0.4.0; main a749042 live after 105 s; no migration/setting/package change
2026-12-05 09:0x | builder | T045 | live a749042: quickstart section 6 all PASS (Kabir, Sara, Arjun, Priya; refusals; SC-005 queries 0; SC-012 every load < 2 s at 500 on run 1; When = Done at); reseeded 150. T044 ticked (release done)
