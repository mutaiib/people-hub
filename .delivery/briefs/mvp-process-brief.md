# Brief: the MVP delivery process (standing way of working)

Owner's request (2026-12-05): write the way of working that suits shipping an MVP into the
constitution, AGENTS.md, CLAUDE.md, the README's "How it was built" part, the role files in
`.delivery/roles/` and the Spec Kit skill files, using the skills we have. Phrase every rule as
what to do. No history, no "we used to", no mention of past problems.

## What to keep (non-negotiable)
- Security and data rules: one permission check every request passes (Principle II); the
  domain rules module (III); writes with their log row in one transaction (IV, V); the AI sees
  only what its tools return for the asker (VII). Secrets never printed.
- Scope from the PRD. PRD changes are added in red with a date and a reason, never by editing
  the original text.
- Gitflow (main live, develop, feature/*, release/*, hotfix/*), controlled commits, a delivery
  log per module.

## The process to write down
1. **Module 0, foundations, proven first.** Stack, database client settings (pooler mode,
   prepared statements, pipelining, timeouts) proven by a stress test; deploy to the real host
   and measure speed there; theme and layout system chosen and set; sign-in and the permission
   check. Later modules build on settled ground.
2. **One short spec per module.** User stories with acceptance checks and the PRD IDs; at most
   about two pages. Plan and tasks in one file. Contracts only for rule code and AI tools.
3. **Tests first for rule code only** (permissions, domain rules, one-transaction writes, AI
   tools and checks). Screens get a browser check with screenshots.
4. **Parallel by default.** Independent modules and screens go to separate agents, each in its
   own worktree. The coordinator merges.
5. **One review per module**, code and security together, on a strong model. Rule code is
   reviewed as it is written.
6. **Decide small questions in place.** The builder or coordinator decides, notes one line in
   the commit and the decision log, and goes on. The spec changes only when what users see or
   what a rule allows changes.
7. **AI features ship with evals.** A small set (about 12 cases, one run, every kind and every
   safety category) before any prompt, model or tool change; the full set before a release whose
   model, prompt or tools changed. Rules live in code and tools, not in the prompt: dates,
   numbers and who-can-see-what are worked out by the server; answers are checked before they
   show.
8. **Ship each module live.** Release branch, deploy, one scripted live check per role, tag.
   Screenshots and a short video per module.
9. **Models.** A strong model plans and writes rule code; a fast model builds screens; keep
   hand-offs few: one agent carries a module from spec to tested code.
10. **Time-box and report.** Each module has a target time; the coordinator reports progress
    and a revised time every hour.
11. **Secrets.** Never printed or copied into the transcript; values pass through shell
    variables; page snapshots are masked; keys live in `.env.local` (mode 600) and the host's
    settings.

## Where it goes
- Constitution: amend with /speckit-constitution (MAJOR if a principle's meaning changes).
  Keep the principle numbers stable where possible; add a "Delivery" principle for the process.
- AGENTS.md: rewrite the process sections to match; keep the security and scope rules.
- CLAUDE.md: point to the current plan and the process in one paragraph.
- `.delivery/roles/*.md`: builder, reviewer (merge auditor into reviewer: one review per
  module), planner, _common.
- Spec Kit skill files: speckit-specify (short spec), speckit-plan and speckit-tasks (one file;
  [Rule] tag kept), speckit-implement (parallel agents; [Rule] on a strong model), speckit-analyze.
  After edits, the model lines must still be valid.
- README: a short "How this was built" section describing the process.
- Use the plain-language skill for every text.
