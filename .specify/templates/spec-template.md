# Module Specification: [MODULE NAME]

**Branch**: `feature/[NNN-short-name]` | **Created**: [DATE] | **Status**: Draft
**PRD requirements covered**: [IDs, for example ER-1, ER-2, LV-3]
**Input**: "$ARGUMENTS"

<!--
  Keep this spec to about two pages (roughly 100 lines).
  Say what users see and what each rule allows. Leave out how it is built.
  Use the HR users' own words (`plain-language` skill).
-->

## What this module does

[Two or three sentences: who uses it, and what they can now do.]

## User stories *(mandatory)*

<!--
  One story per thing a user does. Order them by importance (P1 first).
  Each story stands alone: it can be built, checked and shown without the others.
  Each acceptance check is one line that a test or a browser check can prove.
-->

### Story 1: [short title] (P1) · [PRD IDs]

As a [role], I [do what], so that [why].

**Acceptance checks**

1. Given [state], when [action], then [what the user sees].
2. Given [state], when [action], then [what the user sees].

### Story 2: [short title] (P2) · [PRD IDs]

As a [role], I [do what], so that [why].

**Acceptance checks**

1. Given [state], when [action], then [what the user sees].

[Add stories as needed.]

## Rules *(mandatory when the module has rule code)*

<!--
  What each rule allows and refuses: permissions, dates and numbers, limits, edge cases.
  One line each. These become the rule tests.
-->

- **R-1**: [who may do what, or how a number is worked out]
- **R-2**: [edge case: what happens at the boundary]

## Left out

- [What this module leaves to a later module, or what the PRD marks out of scope]

## Assumptions

- [A default chosen where the PRD is silent]
