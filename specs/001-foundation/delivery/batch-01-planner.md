# Batch 01: planner answers (T001, T002, T003)

Date: 2026-12-03. Answers to `batch-01-builder.md`, sections 4 and 5.
I changed no spec, plan or tasks file. One proposal below waits for the owner.

## Summary

| Item | Ruling |
|---|---|
| Q1 ESLint 10 | Keep it. The docs name no ESLint version |
| Q2 `astryx init` | Do not run it |
| Deviation 1 `@types/node` `^22` | Allowed |
| Deviation 2 two Next options removed | NOT IN DOCS. Design gap. Proposal below, not applied |
| Deviation 3 two Next options added | Allowed |
| Deviation 4 files not copied, scaffold flags | Allowed |
| Deviation 5 `.gitignore` merge | Allowed |
| Deviation 6 `app/page.tsx` and `app/layout.tsx` | Allowed |

Paths below are inside `specs/001-foundation/` unless they start with another folder.

## (a) Q1: keep ESLint 10?

**Yes, keep it.**

- The plan lists "ESLint" as a dev dependency and gives no version (`plan.md:28-29`).
- T001 says to scaffold with `npx create-next-app@latest` and move its files in (`tasks.md:43`).
  ESLint 10 is what that scaffold gave. No doc asks for another version.
- The docs judge lint by one check only: `npm run lint` passes (`tasks.md:47`, `tasks.md:92`,
  `tasks.md:170`). The builder reports it passes.
- Render builds with `npm ci && npm run build` (`tasks.md:48`). The builder reports `npm ci` runs
  clean in a fresh copy, so the warning does not block the deploy.

Changing the ESLint version would itself be a change the docs do not name. If `npm run lint` or
`npm ci` starts to fail because of this peer range, the builder stops and reports it. That would be
a design gap for me to propose a fix for, not something to fix in place.

## (b) Q2: run `npx astryx init`?

**No.**

- T001 says to keep `AGENTS.md` and `CLAUDE.md` untouched (`tasks.md:43`). `init` writes into them
  (`node_modules/@astryxdesign/core/README.md:14` and `:97`).
- T002 limits the setup to what the README says in "Next.js + Tailwind" (`tasks.md:44`). `init` is
  in the README's "Quick Start" (`README.md:92-98`), not in that part (`README.md:153-246`).
- T002's done-check is met without it: `npx astryx component Button` prints the docs
  (`tasks.md:44`). The same command is how every later task looks up a component (`tasks.md:31-32`).

No doc asks for the Astryx guide in `AGENTS.md`. If the owner wants it there, that is the owner's
change to make.

## (c) The six deviations

### 1. `@types/node` from `^20` to `^22`: allowed

- The plan fixes Node.js 22 (`plan.md:25`). So do `quickstart.md:8` and `research.md:287`.
- T002 names `vitest` as an install (`tasks.md:44`), and the plan names Vitest (`plan.md:28-29`).
  The install could not finish with `^20`.
- No doc names `^20`. It is not a new package: the scaffold already had it.

### 2. `cacheComponents` and `partialPrefetching` removed: NOT IN DOCS (design gap)

No doc names `next.config.ts` or either option. T001 lists what the scaffold must have: App Router,
TypeScript, ESLint, Tailwind, no `src/`, alias `@/*` (`tasks.md:43`). It is silent on the rest.

It is a design gap, not a behaviour gap. What the visitor gets is already fixed, and the removal
is in line with it:

- Every signed-in page is rendered fresh for each request and sent with `Cache-Control: no-store`
  (`research.md:131-133`, `contracts/routes.md:30`).
- The status address is never cached (`research.md:251`, `contracts/status.md:19`).
- T044 must write `export const dynamic = 'force-dynamic'` (`tasks.md:152`).

The builder did not test the clash. The Next.js docs in the installed package confirm it (this
supports the proposal; it is not one of the feature docs):

- "The `dynamic` export is not supported when Cache Components is enabled"
  (`node_modules/next/dist/docs/app/getting-started/route-handlers.md:53`).
- `dynamic` is "removed when Cache Components is enabled" since v16.0.0
  (`node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/index.md:25`).

So with `cacheComponents` on, T044 could not be done as written. I found no doc text on
`partialPrefetching`; it exists in the config types only. I cannot say from any doc that it clashes
with anything.

**Smallest fix (proposed, not applied).** One sentence added to T001 in `tasks.md`:

```diff
-... Set `"strict": true` in `tsconfig.json`. Delete the sample page content in `app/page.tsx`. Done when `npm run build` passes.
+... Set `"strict": true` in `tsconfig.json`. Delete the sample page content in `app/page.tsx`. In `next.config.ts`, do not turn on `cacheComponents` or `partialPrefetching`: every page is rendered fresh per request (research.md section 4), and T044 needs `export const dynamic`. Done when `npm run build` passes.
```

No change to `spec.md`, `plan.md` or the contracts. The code already matches the proposed text, so
there is no rework either way.

**Analyze check on the proposal.** I checked the proposed sentence against spec, plan and tasks by
hand, using the `/speckit-analyze` checks. I did not run the command itself, because it would
analyze `tasks.md` as it is on disk, and I may not apply the change yet.

- Coverage: no requirement gains or loses a task. T001 still maps to no FR (setup).
- Consistency: agrees with `research.md:131-133`, `contracts/routes.md:30`, `contracts/status.md:19`
  and `tasks.md:152`. No doc says the opposite.
- Constitution: no principle touched. No new dependency, file, route or screen text.
- `[Rule]` tag: T001 stays untagged; the sentence touches none of the `[Rule]` areas.
- Findings: none.

If the owner approves, I apply the diff and run `/speckit-analyze` on the real file.

**Owner's other choice.** Keep `partialPrefetching` out of the sentence and have the builder put
that one option back, since no doc gives a reason to remove it. I recommend the diff as written:
the plan asks for nothing that needs the option.

### 3. `agentRules: false` and `experimental.agentUpgrade: false` added: allowed

- T001 says to keep `AGENTS.md` untouched (`tasks.md:43`). `next dev` wrote into it. These two
  settings are how the builder meets that sentence, and the builder showed the file stays unchanged
  after `next dev` and `next build`.
- They add no dependency, file, route, table, column or screen text, and change nothing a visitor
  sees.
- `AGENTS.md` shows no change in `git status` now, so the restore left no trace.

The docs do not name the two settings. I rule them allowed because they serve a sentence the docs
do state. If the owner wants them written down, the same T001 sentence in item 2 can carry them:
"Set `agentRules: false` and `experimental.agentUpgrade: false` so Next does not write into
`AGENTS.md`." That is optional.

### 4. Files not copied, and the scaffold flags: allowed

- Scaffold `README.md`: a README is out of scope for this phase (`tasks.md:310-311`). The PRD puts
  the README in phase 5 (`../PeopleHub-PRD.md:141`).
- Five sample SVGs: T001 says to delete the sample page content (`tasks.md:43`). They were used
  only by it. The plan's source tree has no `public/` folder (`plan.md:135-200`).
- Scaffold `AGENTS.md` and `CLAUDE.md`: T001 says to keep ours untouched (`tasks.md:43`).
- `--no-react-compiler`: the plan's dependency list does not name the React compiler
  (`plan.md:26-29`).
- `--disable-git`: the folder already is a repo, and "Do not commit. The owner commits"
  (`tasks.md:35`).
- `--skip-install`, `--no-agent-feedback`: they change how the scaffold ran, not what is in the
  repo. No doc speaks to them, and nothing in the repo depends on them.

Note, not asked: `app/favicon.ico` was copied. T001 says "move its files in" (`tasks.md:43`), so it
is allowed. The plan's tree does not list it, but it does not list `package.json` or
`tsconfig.json` either.

### 5. `.gitignore` merge: allowed

- T001 says "merge (do not replace)" (`tasks.md:43`). The diff only adds lines; every old line is
  still there.
- T001 says `!.env.example` must be the last env line, after `.env*` (`tasks.md:43`). It is.
  `*.pem` now follows it, but that is not an env line.
- `.env*` files stay ignored and `.env.example` stays tracked, as `research.md:296-297` requires.
  T004's done-check tests exactly this (`tasks.md:46`).

### 6. `app/page.tsx` returns `null`; `app/layout.tsx` follows the Astryx README: allowed

- T001: "Delete the sample page content in `app/page.tsx`" (`tasks.md:43`). The content goes; the
  file stays.
- T030: "Remove the scaffold's `app/page.tsx` so `/` is served by `app/(app)/page.tsx`"
  (`tasks.md:105`). So the file must exist until T030.
- T002: wire up Astryx "exactly as" the README's "Next.js + Tailwind" says, and use the provider
  in `app/layout.tsx` with title "PeopleHub" and `lang="en"` (`tasks.md:44`). I compared
  `app/globals.css`, `app/providers.tsx` and `app/layout.tsx` with `README.md:161-234`. They match;
  the only addition is the title, which T002 asks for.
- The README's layout has no Google font (`README.md:222-234`); the font comes from the theme's
  `fonts.css` (`README.md:164`). Dropping the scaffold's fonts follows from "exactly as".

One thing to know: until T030, `/` is an empty page. `contracts/routes.md:29` says no address ends
in a blank page. That rule is checked on the finished phase (T037, T053), and T030 closes it. It is
not a fault in this batch.

## Builder's items 3 to 5 in section 4

Not asked, and no ruling needed. They are notes about the laptop and the browser session. No doc
speaks to them.

## Waiting on the owner

1. Approve or reject the T001 sentence in deviation 2 (and say whether to add the optional
   sentence from deviation 3).
