# PRD change the owner needs to make (D1)

**From**: planner5 | **Date**: 2026-12-04 | **For**: the owner
**Why**: the owner decided the HR assistant uses the owner's OpenAI key, not the Claude API
(`delivery/log.md`, 2026-12-04 23:1x, owner line and coordinator decision D1).

No agent edits the PRD. This file gives the exact change. The PRD is `../PeopleHub-PRD.md` (and
its Word copy, `../PeopleHub-PRD.docx`, which needs the same change).

## The one line that must change

**Where**: section "6. Technical approach", the stack table, the row "AI"
(`../PeopleHub-PRD.md`, line 118).

**Now**:

```markdown
| AI | Claude API from the server, with tool use | Grounded answers; key never reaches the browser |
```

**Change to**:

```markdown
| AI | OpenAI API from the server, with tool use | Grounded answers; key never reaches the browser |
```

Only the first two words of the middle cell change: "Claude API" becomes "OpenAI API". The
reason cell stays as it is.

## Lines that name Claude and should stay

These two lines are about how the product was built, not about the HR assistant. They are still
true, so they need no change:

- Line 5, the header table: "48 hours, solo, with Claude Code".
- Line 133, section 7: "Claude Code writes code from the criteria in section 4; I review every
  change and own the rules and tests."

## Nothing else in the PRD changes

AI-1 to AI-4 in section 4 name no AI service. They ask for grounded answers, a named source, a
"can't answer" reply, and an assistant that sees only the asker's data, changes nothing and can
be down without stopping the app. All of that is unchanged.

## The constitution: done

The constitution named the Claude API in two places (the Technology line and the skills table).
Both were amended with `/speckit-constitution` on the coordinator's ruling: version 1.1.0, with
a Sync Impact Report at the top of `.specify/memory/constitution.md`.

`AGENTS.md` has already been changed to match (its "Skills to use" line for the HR assistant).
