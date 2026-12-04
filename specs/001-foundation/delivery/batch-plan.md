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

## Re-batch (2026-12-03, after batch 03, owner gave full autonomy)

Why: about 12 min of fixed overhead per batch (brief, review, audit, close). Independent test-first
pairs share one test batch and one code batch. The test-first gate is unchanged. US2 to US4 run
together and get one phase-end review.

| Batch | Tasks | Rule | Kind |
|---|---|---|---|
| 04 | T010, T015, T018, T020 | T010, T018, T020 | TEST |
| 05 | T011, T019, T021 | all | code (makes 04's rule tests pass) |
| 06 | T012, T013, T014, T016, T017 | T013 | code (schema, lockdown, db client, seed; T016 makes T015 pass) |
| 07 | T022, T023 | all | code |
| 08 | T024 | R | TEST |
| 09 | T025 | R | code → Foundational phase-end reviews |
| 10 | T027, T028, T029, T030, T031 | T027 | code + browser → US1 phase-end reviews, screenshots |
| 11 | T032, T038 | T032 | TEST |
| 12 | T033, T034, T035, T036 | T033-T035 | code |
| 13 | T039, T040, T042, T044, T045 | – | code |
| 14 | T041, T037, T043, T046 | – | code + checks → US2-US4 phase-end reviews |
| 15 | T047, T048, T049 | – | polish |
| 16 | T050, T051 | all | Opus reviews + fixes |
| 17 | T052, T053 | – | final local gates |
| deploy | T054 | – | coordinator via Chrome (owner delegated) |
| 18 | T055 | – | live checks, phase 1 video |
