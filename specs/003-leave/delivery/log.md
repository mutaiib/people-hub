# Delivery log: 003-leave

One line per event, newest last. Format: `YYYY-MM-DD HH:MM | who | event | detail`

2026-12-04 01:09 | coordinator | setup | worktree ../people-hub-003 on feature/003-leave stacked on feature/002-people f20d561
2026-12-04 01:09 | planner3 | specify | spec.md; 5 clarify questions
2026-12-04 01:09 | coordinator | clarify answers (owner delegated) | Q1 A (own allocation, else type default; bulk set per year); Q2 A (one request inside one calendar year); Q3 A (past dates back to 1 Jan this year); Q4 A (always computed, may go negative, blocks new requests of that type); Q5 A ("View leave" on profile reusing My leave layout, read-only)
2026-12-04 01:23 | planner3 | plan+tasks+analyze | 64 tasks in 10 phases; analyze 0 critical, H1 fixed, M4 fixed
2026-12-04 01:23 | coordinator | decisions | M1 keep race test (SC-007, PRD §6 'two approvals cannot overspend') but it never deletes activity_log rows: run on request only, leave its rows, reload sample data after (planner3 to amend T030); M2-M3, L1, L4, points 4-6 accepted; CLAUDE.md repointed at build time
2026-12-04 02:42 | coordinator | routed from 001 T051 | CR9/CR9b: functions added by later migrations are executable by anon via PUBLIC; service_role keeps default rights on later tables → planner3 amends 003 (first migration + db:check)
2026-12-04 04:22 | planner3 | round 3 | CR9/CR9b: new contracts/database.md, T002a ([Rule] db:check first) and T002b ([Rule] revoke-only migration); 66 tasks
