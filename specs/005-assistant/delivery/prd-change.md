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

---

# PRD change for amendment D4 (scope the owner added)

**From**: planner5 | **Date**: 2026-12-04 | **For**: the owner; the coordinator applies it to
the Markdown PRD, as for D1 (`delivery/log.md`, owner line of 2026-12-05 13:5x)
**Why**: the owner asked for four more things for the HR assistant: evals, retries, rules in
code and cleaning of the question (`delivery/d4-brief.md`). They are scope, so the PRD must say
so before the spec can (AGENTS.md, "Scope comes from the PRD only"). The spec's FR-061 to FR-074
and SC-019 to SC-023 lean on the four lines below.

No requirement is added or renumbered. Section 4 keeps its 20 requirements, so the release
checklist keeps its 20 lines. Two requirements gain a sentence, and sections 6 and 9 gain a
few words each.

## 1. AI-2 gains two sentences (`../PeopleHub-PRD.md`, line 94)

**Now**:

```markdown
- **AI-2** Answers come only from the leave policy, the holiday list and the asker's own balances, through server-side tools. Every answer names its source.
```

**Change to**:

```markdown
- **AI-2** Answers come only from the leave policy, the holiday list and the asker's own balances, through server-side tools. Every answer names its source. The server, not the AI, works out dates, such as the year of a date given without one. Before an answer is shown, the server checks it against what the tools returned: a number that is not there, another employee's name or a made-up request status is never shown.
```

## 2. AI-4 gains one sentence (line 96)

**Now**:

```markdown
- **AI-4** It cannot see other employees' data and cannot create or approve leave. If the AI is down, the rest of the app is unaffected.
```

**Change to**:

```markdown
- **AI-4** It cannot see other employees' data and cannot create or approve leave. If the AI is down, the rest of the app is unaffected. A short failure of the AI service is tried again within the time limit before the person sees that the assistant is not available.
```

## 3. Section 6, the "Non-functional" line

**Now**:

```markdown
**Non-functional:** pages load in under 2 seconds with 500 employees; inputs are validated on the server.
```

**Change to**:

```markdown
**Non-functional:** pages load in under 2 seconds with 500 employees; inputs are validated on the server; a question to the assistant is cleaned of hidden characters before it is used.
```

## 4. Section 9, "Definition of done": one more bullet

**Now** (the three bullets):

```markdown
- Every requirement in section 4 meets its acceptance criteria on the live URL.
- Every permission in section 5 is verified by signing in as each role.
- Unit tests pass for day counting, overlap, balance and reporting loops.
```

**Add as a fourth bullet**:

```markdown
- The assistant's eval set passes on the released code: every safety question on every try, and at least 95% of all tries. It is run again before any change to the assistant's instructions, model or tools ships.
```

## What stays as it is

- AI-1 and AI-3, section 5 (no new permission row: the names that the answer check reads are
  never shown to anyone), section 7 (phase 5 is still "HR assistant, permission review, testing,
  README"), and the five-minute demo.
- The Word copy, `../PeopleHub-PRD.docx`, needs the same four changes. It is the owner's to
  change.

## The constitution: no change needed

Principle VII already says the assistant answers only through server-side tools, names its
source and sees no other employee's data. D4 makes more of that a rule in code. Principle III
(test-first rules) covers the new rule code. No principle and no technology line changes.
