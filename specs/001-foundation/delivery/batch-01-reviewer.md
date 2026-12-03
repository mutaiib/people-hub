VERDICT: PASS

# Batch 01: reviewer report (T001, T002, T003)

Date: 2026-12-03. Reviewer: Opus. Checked only uncommitted changes. Skipped `.delivery/`,
`specs/001-foundation/delivery/` and `.env.local` (not opened).

This batch only sets up the project, so the test-first gate does not apply. It has no `[Rule]`
tasks. The builder's report says so, and none of the tasks in tasks.md lines 43 to 45 carry the
tag.

## 1. What I ran myself

| Check | Result |
|---|---|
| `npm test` | Exit 0. `tsc --noEmit` passes, then Vitest says "No test files found, exiting with code 0" |
| `npm run lint` | Exit 0 |
| `npm run build` | Exit 0. Routes are `/` and `/_not-found` |
| `AGENTS.md` and `CLAUDE.md` checksums before and after the build | Not changed |
| `git status` on `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.specify/`, `specs/` | Only `tasks.md` changed: ticks for T001 to T003, nothing else |
| Vitest aliases | I wrote a throwaway test in my scratchpad (not in the repo) that imports `server-only` and `@/tests/stubs/server-only`. It passed. On its own, the real `server-only` throws, so the stub alias works. I deleted the test afterwards |
| `package-lock.json` | Its root dependencies match `package.json`. All 635 packages come from `registry.npmjs.org` |

## 2. Task by task

**T001**: meets the task text.
- `tsconfig.json` has `"strict": true` and `@/*` mapped to `./*`. It is the same as the
  create-next-app 16.5.0 template, so nothing else changed there.
- There is no `src/` folder. App Router is used. ESLint and Tailwind are wired in.
- `.gitignore` was merged, not replaced. Line 2 is `.env*` and line 3 is `!.env.example`, which is
  the last env line. The scaffold lines were added, and every existing line is still there.
- `app/page.tsx` has no sample content left (it returns `null`).
- `eslint.config.mjs` and `app/favicon.ico` are byte-for-byte the same as the scaffold's.

**T002**: meets the task text.
- `app/globals.css` matches the README's "Next.js + Tailwind" `globals.css` line for line
  (`node_modules/@astryxdesign/core/README.md:161-172`).
- `app/providers.tsx` matches the README (`:203-218`), with `neutralTheme` from
  `@astryxdesign/theme-neutral/built`.
- `app/layout.tsx` matches the README (`:222-235`), plus the title "PeopleHub" and `lang="en"`,
  as the task asks.
- Every package T002 names is installed. The only package outside the task's two `npm i` lines is
  `@tailwindcss/turbopack`. It comes from the scaffold: create-next-app 16.5.0 adds it in place of
  `@tailwindcss/postcss` when Turbopack and Tailwind are both chosen, and then it leaves out
  `postcss.config.mjs`. I checked this in the create-next-app 16.5.0 source in the npx cache. The
  `turbopack.rules` block in `next.config.ts` comes from the same place. Plan.md:27-28 names Tailwind,
  so this is allowed.
- I did not repeat the browser check for the styled `Button`. I am relying on the builder's report.
  The temporary page is gone: only `/` and `/_not-found` are built.

**T003**: meets the task text.
- All seven scripts in `package.json:10-16` match the task word for word.
- `vitest.config.mts` has the `@/` alias, `include: ["**/*.test.ts"]`, `passWithNoTests: true`,
  and the `server-only` alias pointing to `tests/stubs/server-only.ts`.
- The stub is not completely empty: it has one comment line and `export {}`. The `export {}` is
  needed. Without it, `isolatedModules` (tsconfig.json:13) treats the file as a global script, and
  `tsc --noEmit` fails. I accept it.

## 3. The builder's deviations (report section 5)

1. **`@types/node` `^20` → `^22`**: accepted. `vitest@5.1.2` needs `@types/node` at
   `^22.0.0 || >=24.0.0`, and the scaffold pins `^20`. `^22` matches "Node.js 22" in plan.md:25
   and quickstart.md:8. No `--force` was used.
2. **Removed `cacheComponents: true` and `partialPrefetching: true`**: accepted. They came from
   create-next-app (`--yes`), not from any task or plan line. Without them, Next uses its default
   (`cacheComponents: false`, config-shared.d.ts:2016). `partialPrefetching` only works when
   `cacheComponents` is on (config-shared.d.ts:1882), so they go together. I did not confirm the
   builder's guess that `cacheComponents` would clash with T044's `export const dynamic`. That
   guess is not needed to justify removing them.
3. **`agentRules: false` and `experimental.agentUpgrade: false`**: accepted. Next documents both as
   the switches that stop `next dev` from writing into `AGENTS.md` (config-shared.d.ts:1899-1907
   and :376-381). T001 says to keep `AGENTS.md` untouched, and the build I ran left it unchanged.
   Note for the planner (not a finding): no plan document records these two settings. If they are
   not written down, a later task could remove them, and then `next dev` would start editing
   `AGENTS.md` again.
4. **README, sample SVGs and the scaffold's `AGENTS.md`/`CLAUDE.md` not copied**: accepted. None
   of them is in the plan, and the tasks.md notes put the README out of scope.
5. **`.gitignore` merge**: accepted (see T001).
6. **`page.tsx` returns `null`; Google fonts dropped from the layout**: accepted. The layout
   follows the Astryx README. The font comes from `@astryxdesign/theme-neutral/fonts.css`.

## 4. Findings

None. Nothing blocks this batch, and nothing needs a change.

## 5. Questions for the coordinator to pass on (I have not answered them)

1. **ESLint 10 peer warning** (builder question 1). `eslint-config-next@16.5.0` comes with plugins,
   such as `eslint-plugin-react@7.37.5`, that list ESLint only up to 9. Lint passes today. T005 adds
   a rule to `eslint.config.mjs`, so the planner should decide before T005 whether ESLint 10 stays.
   Plan.md:29 says only "ESLint", with no version.
2. **Workspace root warning** (builder question 3). Next sees `/home/joj/pnpm-lock.yaml`, which is
   outside the repo, and ignores it. The build passes and nothing in the repo causes it. If the
   planner wants the warning gone, the fix is a `turbopack.root` setting, which no plan names.
   I suggest leaving it alone.
3. **Browser sessions** (builder question 4). The builder's first browser command attached to the
   owner's default Chrome session, which had Supabase and Render tabs open, and listed its tabs.
   Only reading happened, but `_common.md` says not to touch anything outside the repo. Later
   batches should always use a named browser session of their own.
