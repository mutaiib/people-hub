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
