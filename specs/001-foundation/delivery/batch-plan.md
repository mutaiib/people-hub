# Batch plan: 001-foundation

R = [Rule] (Opus subagent). TEST = test-only batch (test-first gate applies). OWNER = owner step.
Phase ends (tasks.md phases) get code-review (+ security-review if [Rule]) and /clear.

| Batch | Tasks | Rule | Kind | Notes |
|---|---|---|---|---|
| **Phase 1 Setup** |||||
| 01 | T001, T002, T003 | – | code | scaffold, Astryx, npm scripts (installs named in T001/T002) |
| 02 | T004, T005, T006, T007 | – | code | env example + config, lint rule, render.yaml, supabase init |
| OWNER | T008 | – | owner | create peoplehub-dev, fill .env.local |
| **Phase 2 Foundational** |||||
| 03 | T009, T026 | – | code | shared types; shared screens |
| 04 | T010 | R | TEST | checkSignIn + todayInZone tests |
| 05 | T011 | R | code | makes 04 pass |
| 06 | T012, T013, T014 | T013 | code | migration, lockdown, db client (dev DB) |
| 07 | T015 | – | TEST | seed generator tests |
| 08 | T016, T017 | – | code | generator + basic seed (dev DB) |
| 09 | T018, T020 | R | TEST | session token tests; section.view + visibleSections tests |
| 10 | T019, T021 | R | code | makes 09 pass |
| 11 | T022, T023 | R | code | grant-free reads; session cookie |
| 12 | T024 | R | TEST | guard tests + grant type-test |
| 13 | T025 | R | code | the guard; phase 2 ends → code-review + security-review |
| **Phase 3 US1** |||||
| 14 | T027, T028, T029, T030 | T027 | code | sign-in actions, sign-in page, shell, 8 sections |
| 15 | T031 | – | check | browser walkthrough; phase end → code-review + security-review |
| **Phase 4 US2** |||||
| 16 | T032 | R | TEST | full §5 matrix + completeness |
| 17 | T033 | R | code | makes 16 pass |
| 18 | T034, T035, T036 | T034, T035 | code | catch-all, guard coverage, no-public-env |
| 19 | T037 | – | check | browser; sets Sara exited in DEV DB, reseeds; phase end reviews |
| **Phase 5 US3** |||||
| 20 | T038 | – | TEST | validateCompany tests |
| 21 | T039 | – | code | makes 20 pass |
| 22 | T040, T042 | – | code | holidays (needs web lookup → owner OK), db-check |
| 23 | T041 | – | code | full seed with safety checks |
| 24 | T043 | – | check | seed runs + db:check; phase end → code-review |
| **Phase 6 US4** |||||
| 25 | T044, T045, T046 | – | code+check | status route, its test, checks; phase end → code-review |
| **Phase 7 Polish** |||||
| 26 | T047 | – | code+check | measure script; 500-person seed on DEV |
| 27 | T048, T049 | – | review+fix | plain-language, better-interface |
| 28 | T050 | R | review+fix | security-review (Opus) |
| 29 | T051 | R | review+fix | code-review + simplify (Opus) |
| 30 | T052, T053 | – | check | Principle V check; full gates + quickstart 2–8 |
| OWNER | T054 | – | owner | live DB, Render, deploy |
| 31 | T055 | – | check | live checks (network to live URL → owner OK) |
