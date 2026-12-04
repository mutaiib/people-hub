# Constitution 1.0.1: planner report

Date: 2026-12-04. Decision: `specs/001-foundation/delivery/log.md`, coordinator at 01:30. The
change was proposed in `specs/001-foundation/plan.md`, Open Points 1.

**Done:** `/speckit-constitution` run. `.specify/memory/constitution.md` is now version 1.0.1.
Nothing committed.

**Two things the owner should see before this is committed** (section 3): the approval rests on
delegated authority, and "wording only" is a fair but not a strict description.

## 1. What changed in the constitution

### The release gate ("Gates")

```diff
-- A release merges into `main` when the phase's exit criteria in PRD §7 pass on the live URL.
+- Render deploys only `main`, so a release reaches the live URL in this order:
+  1. The release branch's production build and checks pass, against the project's one database.
+  2. The release merges into `main`, and Render deploys it.
+  3. The phase's exit criteria in PRD §7 are checked on the live URL.
+  4. The `vX.Y.0` tag goes on only when they pass. If one fails, fix it with a `hotfix/*` branch
+     and check again before tagging.
```

### One line under "Branches (Gitflow)", so it agrees with the gate

```diff
-- `main` is production. Render deploys it, and every merge into it gets a `vX.Y.Z` tag.
+- `main` is production. Render deploys it, and every release on it gets a `vX.Y.Z` tag once its
+  checks pass (see Gates).
```

I was asked to keep everything else. This line had to move with the gate: under the new order a
merge that fails its live check gets no tag of its own, so "every merge gets a tag" would have
been false.

### Version and report

- Version line: `1.0.1 | Ratified 2026-12-03 | Last Amended 2026-12-04`.
- Sync Impact Report: a new entry for 1.0.0 → 1.0.1 at the top; the 1.0.0 entry is kept below it.

No principle changed. No section was added or removed.

## 2. What else I checked or changed

| File | Result |
|---|---|
| `.specify/templates/plan-template.md`, `spec-template.md`, `tasks-template.md` | No change. None states the release gate |
| `AGENTS.md:55` | No change. "Each PRD phase ships as `release/X.Y.0`, merged into `main` and `develop`, tagged `vX.Y.0`" still agrees |
| `specs/001-foundation/plan.md`, Open Points 1 | Marked "Resolved by constitution 1.0.1 (2026-12-04)". The closing "If you agree…" sentence is removed |
| `specs/001-foundation/tasks.md`, "Owner decisions" | The release-gate line now says it is resolved, and gives the order |
| `specs/001-foundation/quickstart.md:132`, T054 | No change. Both point to "Open Points" in plan.md, which now shows the answer |

The skill's hooks: the "before" hook would initialise a git repository (there already is one) and
the "after" hook offers a commit. I ran neither; only the coordinator runs git.

## 3. For the owner

1. **Approval.** The constitution says each change is one "the owner approves"
   (Governance). The owner's note at 23:20 kept "constitution conflicts" as something the
   coordinator still asks about; the later note at 23:41 gave full autonomy. I acted on the
   coordinator's instruction. The change is not committed, so the owner can still say no at no
   cost. I suggest the owner confirms it before `release/0.1.0` merges.
2. **PATCH or MINOR.** The constitution defines PATCH as "wording only". This change does more
   than reword: a release now merges into `main` *before* its live check, where the old text said
   after. I kept it as PATCH, as asked, because the old text could not be followed at all (Render
   deploys only `main`), so no working rule was loosened. If the owner reads it as a material
   change, the version should be 1.1.0. Nothing else would differ.
3. **What the new order means in practice.** For a short time after a merge, the live site runs a
   release that has not yet passed its live checks. Step 1 (the production build checked against
   the same database) is what keeps that risk small.
4. **Outside my usual area.** My role file limits me to `specs/**`. The constitution lives in
   `.specify/memory/`. I edited it because the coordinator asked for this command by name and the
   constitution says it may be changed only through it.

## 4. Suggested commit message

`docs(constitution): release gate works with Render deploying main (v1.0.1)`
