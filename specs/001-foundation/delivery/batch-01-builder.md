# Batch 01: builder report (T001, T002, T003)

Date: 2026-12-03. Stopped after T003. Nothing committed.

## 1. Tasks done

| Task | Result | Done-check |
|---|---|---|
| T001 | Done, ticked | `npm run build` passes. `strict: true`. Sample page content removed. `!.env.example` is the last env line, after `.env*` |
| T002 | Done, ticked | `npm run build` passes. `npx astryx component Button` prints the docs. A temporary page with one Astryx `Button` rendered styled in `npm run dev` (dark fill, white text, 10px corners, Figtree font, no console errors). The page is deleted |
| T003 | Done, ticked | `npm test` type-checks, then Vitest passes with no test files |

No `[Rule]` tasks in this batch, so no Opus subagent ran.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M .gitignore
 M specs/001-foundation/tasks.md          (ticks for T001–T003 only)
?? app/favicon.ico
?? app/globals.css
?? app/layout.tsx
?? app/page.tsx
?? app/providers.tsx
?? eslint.config.mjs
?? next.config.ts
?? package-lock.json
?? package.json
?? tests/stubs/server-only.ts
?? tsconfig.json
?? vitest.config.mts
?? specs/001-foundation/delivery/batch-01-builder.md   (this report)
```

`batch-plan.md`, `log.md` and `parking-lot.md` in `delivery/` are not mine. `next-env.d.ts` exists but git ignores it. `AGENTS.md`, `CLAUDE.md`, `.claude/` and `.specify/` show no change.

## 3. Test output

`npm test`:

```
> tsc --noEmit && vitest run

 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub

No test files found, exiting with code 0

include: **/*.test.ts
exclude:  **/node_modules/**, **/.git/**
```

Other checks:
- `npm run build`: passes. Routes are `/` and `/_not-found`.
- `npm run lint`: passes, exit 0.
- Clean copy in the scratchpad (no ignored files, so no `.env.local`, `.next` or `next-env.d.ts`): `npm ci` (505 packages, 0 vulnerabilities), `npm test`, `npm run build` and `npm run lint` all ran with no errors.

Installed versions: next 16.5.0, react 19.3.1, @astryxdesign/core 0.7.17, @stylexjs/stylex 0.19.2, postgres 4.2.0, vitest 5.1.2, tsx 4.23.15, supabase 3.5.0, typescript 5.9.3, eslint 10.16.0, tailwindcss 4.3.3.

## 4. Questions and warnings

1. **ESLint peer warning.** The scaffold pins `eslint@^10`. Some plugins inside `eslint-config-next@16.5.0` (for example `eslint-plugin-react@7.37.5`) only list ESLint up to 9.7+. `npm install` warns (`ERESOLVE overriding peer dependency`). Lint and `npm ci` pass today. I left it. Should T005 keep ESLint 10?
2. **`astryx init`.** The Astryx CLI prints "Astryx is not set up in this project yet… run `npx astryx init`". I did not run it: no task asks for it, and it writes into `AGENTS.md`. The component docs print without it.
3. **Build warning.** Next reports that it ignored `/home/joj/pnpm-lock.yaml`, which is outside this repo. It comes from this laptop. I changed nothing.
4. **Browser session.** My first `chrome-devtools-axi open` used the default session, which is attached to a Chrome with Supabase and Render tabs open. It failed with "Page 88 is no longer available". I then listed the tabs (read only) and did the check in my own session, `builder-b01`, which I stopped afterwards. Later browser batches should use a named session.
5. **`.env.local`.** It now exists (the log shows T008). I did not open it. `next dev` loaded it automatically during my last check. `git check-ignore` confirms it is ignored.

## 5. Deviations from the task text

1. **`@types/node` moved from `^20` to `^22`.** The install in T002 failed (`ERESOLVE`) because `vitest@5` needs `@types/node` 22 or newer. `^22` matches Node.js 22 in the plan. I did not use `--force`.
2. **Two scaffold defaults removed from `next.config.ts`: `cacheComponents` and `partialPrefetching`.** `create-next-app --yes` turned them on. No task or plan asks for them, and T044 needs `export const dynamic = 'force-dynamic'`, which I expect to clash with `cacheComponents` (not tested).
3. **Added `agentRules: false` and `experimental.agentUpgrade: false` to `next.config.ts`.** During the T002 check, `next dev` appended two blocks to `AGENTS.md`. T001 says to keep that file untouched. I restored it with `git show HEAD:AGENTS.md > AGENTS.md` (the only difference was those blocks), then ran `next dev` and `next build` again: the file stayed unchanged.
4. **Not copied from the scaffold:** its `README.md` (tasks.md Notes: a README is out of scope), the five sample SVGs in `public/` (used only by the sample page), and its `AGENTS.md`/`CLAUDE.md` (not generated, `--no-agents-md`). Other flags: `--disable-git --skip-install --no-react-compiler --no-agent-feedback`.
5. **`.gitignore` merge** added the scaffold's entries: `*.pem`, the `.pnp` and `.yarn` lines, `build/`, `*.tsbuildinfo`, `next-env.d.ts`, `.vercel`. Existing lines are kept.
6. **`app/page.tsx` returns `null`** until T030 removes it. `app/layout.tsx` dropped the scaffold's Google fonts and follows the Astryx README, with the title "PeopleHub" and `lang="en"`.

## 6. Parking-lot ideas

None.
