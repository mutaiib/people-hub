VERDICT: IN SCOPE

# Batch 01 audit: T001, T002, T003 (scope and process)

Date: 2026-12-03. Uncommitted changes only. I did not open `.env.local`. I did not audit
`.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## The builder's 6 deviations

| # | Deviation | Ruling | Why |
|---|---|---|---|
| 1 | `package.json:31` `@types/node` `^20` to `^22` | In scope | T002 names `vitest`. The installed `vitest` asks for `@types/node` `^22.0.0 \|\| >=24.0.0`. `plan.md:25` says Node.js 22. No new package |
| 2 | `next.config.ts`: scaffold's `cacheComponents` and `partialPrefetching` removed | In scope | No task or plan line asks for either. Removing them adds nothing. The T044 clash the builder expects is untested, and I do not rely on it. Nothing from T044 was built |
| 3 | `next.config.ts:4-8` `agentRules: false`, `experimental.agentUpgrade: false` | In scope | T001 (`tasks.md:43`) says keep `AGENTS.md` untouched, and T002 needs `npm run dev`. Next's own types say `next dev` writes into `AGENTS.md` for these two settings. `AGENTS.md` now shows no diff against `HEAD` |
| 4 | Scaffold `README.md`, sample SVGs, `AGENTS.md`/`CLAUDE.md` not copied; extra scaffold flags | In scope | Leaving files out adds nothing. A README is out of scope (`tasks.md` Notes, line 311). T001 protects `AGENTS.md` and `CLAUDE.md` and removes sample content |
| 5 | `.gitignore` merged with scaffold entries | In scope | T001 says merge, not replace. Existing lines are kept. `!.env.example` (line 3) is still the last env line, after `.env*`. `*.pem` (line 4) is not an env line |
| 6 | `app/page.tsx` returns `null`; Google fonts dropped; title and `lang` | In scope | T001 deletes the sample page content. T030 removes the file later. T002 says follow the Astryx README and set title "PeopleHub" and `lang="en"` |

## Trace of changes

| File | Task |
|---|---|
| `.gitignore` | T001 |
| `app/favicon.ico`, `eslint.config.mjs`, `tsconfig.json`, `app/page.tsx` | T001 (scaffold) |
| `next.config.ts` | T001 (scaffold; Tailwind loader at lines 9-16), T001/T002 (lines 4-8) |
| `app/globals.css` | T002. Layer order and imports match the README block line for line |
| `app/providers.tsx`, `app/layout.tsx` | T002 |
| `package.json`, `package-lock.json` | T001 (scaffold), T002 (installs), T003 (scripts) |
| `vitest.config.mts`, `tests/stubs/server-only.ts` | T003 |
| `specs/001-foundation/tasks.md` | Ticks for T001-T003 |

- Dependencies: the T002 packages are all there. The others (`next`, `react`, `react-dom`,
  `@types/*`, `typescript`, `eslint`, `eslint-config-next`, `tailwindcss`,
  `@tailwindcss/turbopack`) belong to the T001 scaffold with TypeScript, ESLint and Tailwind. I saw
  no other direct dependency.
- Scripts: the seven T003 scripts match the task text. `dev`, `build`, `start` and `lint` are the
  scaffold's.
- Screen text: only "PeopleHub" (`app/layout.tsx:6`), which matches the app name in
  `contracts/routes.md`.
- Routes, tables, exports: no app page beyond `/`. No tables. Exports are only those the scaffold,
  T002 and T003 need.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass: T001, T002, T003 only |
| Spec, plan, contracts unchanged | Pass. The only `tasks.md` change is the three ticks |
| `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.specify/` unchanged | Pass |
| No commits | Pass: `HEAD` is still `fa7eb71` |
| No `NEXT_PUBLIC_*` | Pass: none in `app/`, `tests/`, root `.ts`/`.mjs`/`.mts` or `package.json` |
| Nothing from a later task | Pass: no `.env.example`, `lib/`, `scripts/`, `supabase/` or `render.yaml` |
| Temporary `Button` page deleted | Pass: only `app/page.tsx` exists |

## Notes (they do not change the verdict)

1. `app/favicon.ico` adds a `/favicon.ico` route (seen in `.next/app-path-routes-manifest.json`).
   It is not in the plan's file tree, and the builder's report lists only `/` and `/_not-found`. I
   count it as part of the T001 scaffold. I did not look at the image. If it is the scaffold's
   default brand icon, the coordinator may want it raised with the planner.
2. Builder report section 4, item 4: the first browser command used a session attached to a Chrome
   with Supabase and Render tabs open, and the builder listed those tabs. `_common.md` says never
   touch anything outside this repo. The builder reports read-only use and reported it openly. It
   left no change in the repo. Later browser batches should use a named session from the start.

## Not checked

- I had no clean copy of the scaffold, so "this line came from `create-next-app`" rests on the
  builder's report and on what T001 asks for.
- I did not re-run the build, tests, lint or the browser check.
