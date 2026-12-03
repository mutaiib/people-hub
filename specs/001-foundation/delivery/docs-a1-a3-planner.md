# Doc changes A1 to A3: planner report

Date: 2026-12-03. Approvals: `delivery/log.md`, entries 23:19 (A1), 23:21 (A2) and 23:24 (A3).

**Done:** the three changes are in `tasks.md` and `plan.md`. Nothing else changed. No task was
ticked or unticked. Nothing committed.

**`/speckit-analyze` result:** no critical finding. Two findings need a decision before batch 02b
starts (F1 and F2 below). Three are notes.

## 1. The changes

Each task is one long line. `…` stands for text I did not touch. `git diff tasks.md plan.md` shows
the full lines: 3 lines changed in `tasks.md`, 1 in `plan.md`.

### A1: T001 (`tasks.md:43`)

```diff
-… Delete the sample page content in `app/page.tsx`. Done when `npm run build` passes.
+… Delete the sample page content in `app/page.tsx`. In `next.config.ts`, do not turn on `cacheComponents` or `partialPrefetching`: every page is rendered fresh per request (research.md section 4), and T044 needs `export const dynamic`. Set `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.ts` so Next does not write into `AGENTS.md`. Done when `npm run build` passes.
```

The code already matches: `next.config.ts` has both settings off and neither option on. No rework.

### A2: `config.toml` becomes `config.jsonc`

T007 (`tasks.md:49`):

```diff
-- [ ] T007 [P] Run `npx supabase init` to create `supabase/config.toml`. …
+- [ ] T007 [P] Run `npx supabase init` to create `supabase/config.jsonc`. …
```

Source tree (`plan.md:190`):

```diff
 supabase/
-├── config.toml
+├── config.jsonc
 └── migrations/<timestamp>_foundation.sql
```

I searched `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `quickstart.md`,
`contracts/`, `AGENTS.md` and the constitution for `config.toml`. These two places were the only
ones. None is left.

### A3: T005 (`tasks.md:47`)

```diff
-… the `postgres` package may be imported only in `lib/data/db.ts` and `scripts/**`; `@/lib/data/db` may be imported only in `lib/data/**` and `scripts/**`. Done when `npm run lint` passes.
+… the `postgres` package may be imported only in `lib/data/db.ts` and `scripts/**`; the database client `lib/data/db.ts` may be imported only in `lib/data/**` and `scripts/**`, whether the import is written as `@/lib/data/db` or as a relative path (for example `../lib/data/db` or `../data/db`). Done when `npm run lint` passes, and `npx eslint --stdin --stdin-filename <file>` fails with `no-restricted-imports` for `import { sql } from "../lib/data/db"` as `app/x.ts` and for `import { sql } from "../data/db"` as `lib/auth/x.ts`, but passes for `import { sql } from "./db"` as `lib/data/x.ts`.
```

Why this wording:

- It names the file that is protected, not one spelling of its path. That is what
  `research.md:104` asks: "only `lib/data/` may import the database client".
- The done-check has three cases a builder can run without adding a file to the repo: two that
  must fail (from `app/` and from another `lib/` folder) and one that must pass (inside
  `lib/data/`). They are three of the rows the reviewer ran in `batch-02-reviewer.md`, section 4.
- It does not name how to write the rule. The reviewer's `patterns` entry
  (`batch-02-reviewer.md`, F1) passes all three cases.

## 2. `/speckit-analyze` result

I ran it on the changed files. It reads only; it changed nothing. The before and after hooks offer
an optional commit; I skipped both, because only the coordinator commits.

### Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| F1 | Inconsistency | MEDIUM | `tasks.md:47`, `eslint.config.mjs:19-34` | T005 is ticked, but the code does not meet its new done-check: a relative import of `lib/data/db` still passes lint. I was told not to change ticks | Batch 02b fixes the lint rule and runs the three cases. Until then, read T005's tick as "old text done" |
| F2 | Constitution (`[Rule]` tag) | HIGH if it applies; needs a decision | `tasks.md:47`, `tasks.md:22-23`, `AGENTS.md:29-30` | T005 has no `[Rule]` tag. The lint rule is not the guard itself, so the `AGENTS.md` list does not plainly name it. But `research.md:102-106` lists it as one of three things that stop a route from skipping the guard, and the other two tasks of that kind that touch the guard are tagged (T035, and T013 for the table lockdown) | Run batch 02b's lint fix on Opus. That is safe under either reading. Tagging T005 `[Rule]` is a one-word change to `tasks.md` and one more ID at `tasks.md:206`; I did not make it, because it was not in A1 to A3 |
| F3 | Underspecification | MEDIUM | `tasks.md:47` | T005 says the `postgres` package may be imported only in two places, but the done-check does not test an import of a file inside the package (`postgres/…`). The reviewer showed today's rule misses it (`batch-02-reviewer.md`, section 4) | If wanted, add one failing case to the done-check: `import x from "postgres/src/index.js"` as `app/x.ts`. Not applied: outside A3 |
| F4 | Underspecification | LOW | `tasks.md:47`, `research.md:104` | A dynamic `import("@/lib/data/db")` is not covered. `no-restricted-imports` does not look at dynamic imports, and no doc names a second rule | Leave it. T050 (security review) is the backstop. If the owner wants it closed, it needs a line in research.md section 3 and in T005 |
| F5 | Underspecification | LOW | `tasks.md:49`, `tasks.md:67` (T012) | Nothing has yet shown that `supabase db push` reads `config.jsonc`. T012 is the first real run | No doc change. If T012's push fails on the config file, stop and report; that would reopen A2 |

No other finding. The earlier fixes (D1 to U6, `tasks.md:11`) still hold; the three changes touch
none of them.

### Coverage

| Check | Result |
|---|---|
| Requirements (FR-001 to FR-023, SC-001 to SC-007) | 30 |
| Requirements with at least one task | 30 (100%) |
| Tasks | 55, each ID used once. 6 ticked, 49 open |
| Tasks with no requirement | Setup and polish tasks only, as before (T001 to T009, T048 to T053). The three changed tasks are all setup |
| Placeholders | None new. `TODO(T040)` in T016 is on purpose |
| Terminology | `config.jsonc` is now the only name used |
| Order and dependencies | Unchanged. T001's new text points at T044 and research.md section 4; both exist |

### Constitution

- Principle I: the docs changed before the code for A3. For A1 and A2 the code came first and the
  docs now match it; the owner approved both.
- Principle II: A3 makes the lint layer do what research.md says. See F2 for the model question.
- No other principle is touched. No new dependency, file, route, table, column or screen text.

### Metrics

- Critical: 0. High: 0 or 1 (F2, by decision). Medium: 2. Low: 2.
- Ambiguity count: 0. Duplication count: 0.

## 3. Next steps

1. Coordinator decides F2: which model runs the lint fix in batch 02b, and whether to tag T005.
2. Batch 02b: change `eslint.config.mjs` to meet T005's new done-check, then tick T007.
3. Coordinator decides whether F3 is worth one more case in T005. I can apply it on request.

## Round 2

Coordinator decisions on the findings: F2 yes, F3 yes, F4 and F5 no change. Applied to `tasks.md`
only. No task ticked or unticked. Nothing committed.

### F2: T005 is now `[Rule]`

`tasks.md:47`:

```diff
-- [X] T005 [P] Add an ESLint `no-restricted-imports` rule in `eslint.config.mjs`: …
+- [X] T005 [P] [Rule] Add an ESLint `no-restricted-imports` rule in `eslint.config.mjs`: …
```

`tasks.md:206`, the `[Rule]` list:

```diff
-T010, T011, T013, T018, …
+T005, T010, T011, T013, T018, …
```

### F3: one more failing case in T005's done-check

`tasks.md:47`, against the round 1 text:

```diff
-… fails with `no-restricted-imports` for `import { sql } from "../lib/data/db"` as `app/x.ts` and for `import { sql } from "../data/db"` as `lib/auth/x.ts`, but passes for `import { sql } from "./db"` as `lib/data/x.ts`.
+… fails with `no-restricted-imports` for `import { sql } from "../lib/data/db"` as `app/x.ts`, for `import { sql } from "../data/db"` as `lib/auth/x.ts`, and for `import x from "postgres/src/index.js"` as `app/x.ts`, but passes for `import { sql } from "./db"` as `lib/data/x.ts`.
```

### What this means for batch 02b

- The lint fix is `[Rule]` work, so it runs on Opus (`AGENTS.md`, Models).
- T005's done-check now has four cases: three that must fail and one that must pass.
- T005 is still ticked from batch 02, and the code does not yet meet the new text (finding F1).
  Batch 02b closes that.
- `batch-plan.md` lists batch 02 with no `[Rule]` task. That file is the coordinator's; I did not
  change it.

I did not run `/speckit-analyze` again. These two edits are the fixes it recommended for F2 and F3,
and they touch no other line.
