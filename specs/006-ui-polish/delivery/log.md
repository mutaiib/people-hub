# Delivery log: 006 UI polish

date | who | kind | what
---|---|---|---
2026-12-05 02:3x IST | owner | decision | UI polish is not a phase but part of the aim; PRD §2, §6, §9 lines added in red (md and docx); old 006 redesign work deleted
2026-12-05 02:4x IST | coordinator | spec | spec.md written: requirements only, no visual choices
2026-12-05 02:5x IST | owner | decision | Mobbin plugin installed (mobbin@mobbin 1.5.0); the owner signs in once with /mcp (T015)
2026-12-05 03:0x IST | planner (Fable) | plan | plan.md: Astryx neutral theme, light only; shared parts in one place; Mobbin pilot on Home (HR) and Approvals; 43 tasks, 8 h target; analyze 0 critical, 0 high
2026-12-05 03:0x IST | coordinator (for the owner) | decisions | (1) Add employee lands on the new hire's checklist (spec Story 1; changes what 002 shipped, intended); (2) an undone holiday removal shows as removed, then added, in the Activity log (honest audit, Principle V); (3) dark mode left out; (4) R-1 read as rules, permissions, numbers and data, spec reworded; R-2 reworded to "same name and date"; (5) screen work grouped by screen group, tagged with stories 2–6; (6) WCAG 2.2 AA checked by the better-interface review and keyboard passes, no automated tool
2026-12-05 03:3x IST | builder (Sonnet) | T002–T011 | 88 before screenshots (delivery/shots/before); shared parts in components/ui; formatting moved to components/ui/format.ts with unchanged output; light mode pinned; consistency test with a NOT_YET list of 72 files. 2542 tests, lint, build pass
2026-12-05 03:3x IST | builder | decisions | DataList uses Astryx Table in children mode (+ rowKey, actionLabel); ErrorSummary takes messages[]; ConfirmStep takes initialState and errorText(state); task status kinds todo/overdue/done; Page draws no <main> (the shell has one); rule (a) skips test files; person-screen before shots use ?q=Sara because /people shows no rows until a search
