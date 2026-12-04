# Delivery log: 005-assistant

One line per event, newest last. Format: `YYYY-MM-DD HH:MM | who | event | detail`

2026-12-04 02:00 | coordinator | setup | worktree ../people-hub-005 on feature/005-assistant stacked on feature/004-onboarding 607b7b1
2026-12-04 02:00 | planner5 | specify | spec.md; 5 clarify questions
2026-12-04 02:00 | coordinator | clarify answers (owner delegated) | Q1 A each question stands alone (AI-1 examples are single questions); Q2 A balances only (AI-2 says "only"); Q3 A no policy edit screen (same Principle VI reading as 004 Q1; FLAG to owner); Q4 B 20 questions/hour per signed-in person, in memory, plus provider spending limit (protects the one shared key; small); Q5 A newcomer README, no audience section (AGENTS.md: audience only in pitch/demo script/README phase-5 note — pitch kept outside the repo product docs)
2026-12-04 02:22 | planner5 | plan+tasks+analyze | 43 tasks; analyze 0 critical; owner points C1, model, fallback
2026-12-04 02:22 | coordinator | decisions | C1 same Principle VI reading as 004 (FLAG owner); model Opus 5.5 low effort kept (latest capable, ~1 cent/question); no fallback model (fixed 'ask HR' reply is the safe behaviour, AI-3); T015 tagged [Rule] (client wrapper carries the tools); owner tasks T004 key, T037/T041/T043 release steps raised to owner at phase 5
2026-12-04 23:1x | owner | decision (earlier, 10:3x) | the HR assistant uses the owner's OpenAI key, not Claude
2026-12-04 23:1x | coordinator | decision | D1: OpenAI Chat Completions over plain HTTP (fetch, no new package) with tool calling; model gpt-4.1-mini (the owner's other project uses it with this key: ../interview-starter/.claude/reference/order-desk/lib/ai/openai.ts); setting OPENAI_API_KEY server-only; tools, data limits and grounding unchanged; AGENTS.md 'HR assistant: claude-api' line updated to OpenAI; PRD stack row 'Claude API' → 'OpenAI API' noted as the owner's change
2026-12-05 01:0x | coordinator | rulings D1 (owner: decide everything) | (1) constitution 1.1.0: name OpenAI for the assistant per owner decision, via /speckit-constitution by planner5; (2) spec 663-664 reworded: coordinator copies the key without printing, no agent reads or prints it; (3) PRD stack row changed by the coordinator per prd-change.md (owner's own decision); the .docx copy is left for the owner
2026-12-05 01:1x | coordinator | PRD | ../PeopleHub-PRD.md line 118: 'Claude API' → 'OpenAI API' (owner's decision; backup in session scratchpad); the .docx copy needs the same change by the owner
2026-12-05 01:5x | coordinator | 005 T004 (local) | OPENAI_API_KEY line copied from ../interview-starter/.env.local into .env.local (mode 600, git-ignored) and people-hub-rel without printing; GET /v1/models HTTP 200, gpt-4.1-mini listed. Render variable at the phase 5 release
2026-12-05 03:0x | planner5 | 005 sync check | docs aligned with 001-003 as built and 004 docs (5 build breakers avoided); FR-060 tab title added; batch plan 8 batches; analyze 0 critical, 0 high
2026-12-05 03:0x | coordinator | rulings 005 | accept all six: (1) data grants outside the action's try so a signed-out person reaches sign-in; (2) FR-060 as for 002-004; (3) SC-017 judged on live at size 500; (4) coordinator runs the two release reloads under the owner's hand-over; (5) before batch 01: 004 merged, CLAUDE.md → 005 plan, build in the main folder (has .env.local); (6) batch plan accepted, batches 04+05 merged
2026-12-05 07:4x | coordinator | phase 5 start | main folder on feature/005-assistant (develop with phases 1-4, ec9cf96), CLAUDE.md → 005 plan, .env.local has OPENAI_API_KEY. Batch merges: 01+02, 03, 04+05 (fewer review cycles; [Rule] stays test-first on Opus)
2026-12-05 08:1x | coordinator | rulings batch 01+02 | Q1 seed waits: phase 4 live checks (T045) use the one database now; builder2 seeds after T045 ends, at the start of batch 03. Q2 keep as built: text must be a string for every kind (FINAL_SCHEMA requires it, strict)
2026-12-05 08:3x | reviewer/auditor | verdict batch 01+02 | PASS / IN SCOPE
2026-12-05 08:3x | coordinator | close batch 01+02 | CLOSE: PASS; key-pattern scan of the repo: none
2026-12-05 08:4x | coordinator | batch 03 start | builder2: T013-T015 (tools, client)
2026-12-05 09:1x | coordinator | release 0.4.0 | tag v0.4.0 on main a749042; develop 0d45981 (T044, T045 evidence); phase 4 video people-hub-media/phase-4/phase-4-onboarding.mp4 from walkthrough screens (checked by contact sheets)
2026-12-05 09:3x | coordinator | ruling batch 03 Q1 | internal refusal messages of makeToolRunner kept as built (never shown to users)
2026-12-05 09:5x | reviewer/auditor | verdict batch 03 | PASS / IN SCOPE
2026-12-05 09:5x | coordinator | close batch 03 | CLOSE: PASS
2026-12-05 10:0x | coordinator | batch 04 start | builder2: T001 seed, then T016-T020 (loop, prompt, surface test, action)
2026-12-05 10:4x | coordinator | rulings batch 04+05 | Q1/Q2 the surface checks leave out test files (tests import what they test); note for the planner's final doc pass. Q3 add the 403 and AbortError tests in batch 07 (T032 code review)
2026-12-05 11:0x | reviewer/auditor | verdict batch 04+05 | PASS / IN SCOPE
2026-12-05 11:0x | coordinator | close batch 04+05 | CLOSE: PASS
2026-12-05 11:0x | coordinator | batch 06 start | builder2: T021, T022, T028-T030, T035
2026-12-05 11:4x | coordinator | ruling batch 06 Q1 | T035 clean-copy run and test:race in batch 08 (reseeds allowed there); coordinator copies .env.local into the clean copy with cp, never printed
2026-12-05 12:0x | coordinator | screen check batch 06 | first real OpenAI calls as Sara: 3 of 8 pass; data limits hold (no other person's fact even under injection); 5 reply-kind/date failures → amendment D2 (prompt, contracts/assistant.md §5 first, as T024 requires). Evidence: delivery/d2-evidence.md
2026-12-05 12:3x | reviewer/auditor | verdict batch 06 | PASS / IN SCOPE
2026-12-05 12:3x | planner5 | D2 | prompt: kind first from a numbered list (first fit wins), examples for the three failed kinds, 'who approves my leave?' still answered, dates use the next occurrence and name the year; new [Rule] T017a; quick check of the 8 questions in quickstart §4; buildReply unchanged; analyze 0 critical/high
2026-12-05 12:3x | coordinator | close batch 06 | CLOSE: PASS
