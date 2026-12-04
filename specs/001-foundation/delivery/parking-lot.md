# Parking lot: 001-foundation

Good ideas that are NOT in tasks.md. Never built from here. Each needs a PRD or spec change first.
Format: `- YYYY-MM-DD | who | idea | why it came up`

- 2026-12-04 | owner | Visual design pass with Astryx themes/templates and better-interface skills | Owner request; scheduled after the MVP works end to end, as its own spec (Principle VIII)
- 2026-12-04 | builder | Make the browser-import scan (T036) also catch relative paths into lib/data and lib/auth | T036 names only the @/ paths, so a relative import would slip past the test
- 2026-12-04 | builder | Move db-migrate.sh to the Supabase CLI --remote option before CLI v4 | The CLI warns that --db-url is deprecated and will be removed in v4
- 2026-12-04 | builder (T049) | After 'Try again' fails again, keep focus and show a visible change | Deferred to the design pass
- 2026-12-04 | builder (T050) | Security headers (no framing of sign-in, etc.) | Needs a spec; candidate for 005 release hardening
