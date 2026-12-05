# Plan and Tasks: [MODULE NAME]

**Branch**: `feature/[NNN-short-name]` | **Date**: [DATE] | **Spec**: [link to spec.md]
**Target time**: [hours for the whole module, spec to live]

<!--
  This one file holds the plan and the task list.
  `/speckit-plan` fills every section down to Complexity Tracking.
  `/speckit-tasks` fills the Tasks section.
  Keep it short. Name files and decisions; leave out what Module 0 already settled.
-->

## Summary

[What the module adds, in two or three sentences, and the approach.]

## Technical context

- **Builds on**: [what this module uses from Module 0 and earlier modules]
- **New here**: [new tables, columns, routes, packages or settings; "none" if none]
- **Speed**: every page loads in under 2 seconds with 500 employees

## Constitution Check

*Fill before the design. Check again after it.*

| Principle | How this module meets it |
|---|---|
| I. Spec-Driven Development | |
| II. Server-Enforced Permissions | |
| III. Test-First Business Rules | |
| IV. Data Integrity by Design | |
| V. Every Change Is Audited | |
| VI. Rules as Data | |
| VII. Grounded, Read-Only AI | |
| VIII. Plain Language, Usable Screens | |
| IX. Ship Whole Modules | |
| X. Delivery | |

## Decisions

<!-- One line each: what was chosen, and why. -->

- [Decision]: [reason]

## Data changes

<!-- Tables, columns, constraints and the migration file. "None" if none. -->

- [table.column]: [type, rule, migration file]

## Files

<!-- The real paths this module adds or changes, grouped by story. -->

```text
[path]    # [what it holds]
```

## Contracts

<!--
  Only for rule code and AI tools. One file per subject in `contracts/`.
  Each says what goes in, what comes out, who may call it, and what it refuses.
  Write "none" when the module has neither.
-->

- [contracts/name.md]: [what it covers]

## How to check

- **Rule tests**: [which test files prove which rules]
- **Browser check**: [the screens to open as each role, and the screenshots to save]
- **Evals** (AI modules only): [small set before a prompt, model or tool change; the release gate
  before a release whose prompt or tools changed; the full set before a release with a new model]
- **Live check**: [one scripted check per role on the live URL]

## Parallel work

<!-- Which stories or screens can go to separate agents, each in its own worktree. -->

- [Part]: [stories or files] → branch `feature/[NNN-short-name]-[part]`

## Complexity Tracking

> Fill only if the Constitution Check finds a breach that must stay.

| Breach | Why it is needed | Simpler choice and why it does not fit |
|---|---|---|

## Tasks

<!-- Filled by `/speckit-tasks`, in the shape of `.specify/templates/tasks-template.md`. -->
