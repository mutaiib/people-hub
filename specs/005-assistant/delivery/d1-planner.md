# D1 planner report: the HR assistant moves to OpenAI

**From**: planner5 | **Date**: 2026-12-04 | **Model**: Claude Fable 5.2 (`claude-fable-5-2`)
**Scope**: amendment D1 only. Documents only. No app code, no git command, no phase 1 to 4 sync.

## Summary

The phase 5 documents now describe an assistant that calls OpenAI's Chat Completions API with
`fetch`, model `gpt-4.1-mini`, key `OPENAI_API_KEY`. The tools, the data limits, the reply rules
and the screen are unchanged. `/speckit-analyze` found one critical point and one high point,
and both need the owner:

1. **The constitution still says "Claude API"** (lines 167 and 195). I did not edit it; only
   `/speckit-constitution` and the owner may. The plan records the difference as a breach.
2. **The spec says "Agents never see or handle" the key** (`spec.md:663-664`), but T004 now has
   the coordinator copy it. I did not change the spec, because you asked me to change it only
   where it names Claude. One sentence needs the owner's approval (wording below).

Nothing was checked against the real OpenAI API. No key was used. The field names in the
contract come from my knowledge of the API and from the owner's working file in
`../interview-starter`.

## What changed

| File | Change |
|---|---|
| `spec.md` | Nothing. It never names Claude or any AI service |
| `plan.md` | Summary, Technical Context, Constitution Check (one recorded breach), requirement map (FR-030, FR-031, FR-034), file list, Complexity Tracking (now eight rows), Open Points 2 to 4 |
| `research.md` | Sections 1, 5, 7, 8 and 12 rewritten. Section 1 says why OpenAI (the owner's decision) and why no SDK |
| `data-model.md` | The setting is `OPENAI_API_KEY` |
| `contracts/assistant.md` | §3 (tool definition shape), §6 (the client, new, with tests), §7 (the loop), §8 (surface checks 1, 3, 4, 6) |
| `contracts/release.md` | Review lines 12, 15 and 19 |
| `contracts/readme.md` | README sections 6, 9 and 10 |
| `quickstart.md` | Sections 1, 2, 3 and 5: the key's name, what to search for, a "no AI package" line |
| `tasks.md` | T002, T003, T004, T009, T013 to T018, T027, T035, T037; the rules for every task; the `[Rule]` list; notes. Still 43 tasks |
| `release-checklist.md` | Nothing. No line names the AI service or its key |
| `AGENTS.md` | "Skills to use": the HR assistant line. No Principle VII wording names Claude, so nothing else changed |
| `delivery/prd-change.md` | New. The exact PRD line, and the two constitution lines |

Not touched: the PRD, the constitution, `CLAUDE.md`, `delivery/planning-report.md` (an earlier
report; it still describes the Claude design), phases 1 to 4.

## The design, in short

- **The call.** One `POST` to `https://api.openai.com/v1/chat/completions` from
  `lib/assistant/client.ts`, with the key in the `Authorization` header. No package, no retry.
- **The body.** Seven fields: `model` `gpt-4.1-mini`, `max_completion_tokens` 4096,
  `temperature` 0, `store` false, `messages`, the three `tools` (each `strict`), and
  `response_format` as a strict JSON schema for the `kind` and `text` reply.
- **The 20-second timeout.** Each call gets 20 seconds, or the time left if that is less. The
  25-second limit for the whole question stays. Without it, four calls of 20 seconds could reach
  80, past the spec's 30 (FR-028, SC-008).
- **Refusals.** Same rule: the fixed "can't answer… ask the HR team" reply. OpenAI signals a
  refusal two ways (a `refusal` text, or `finish_reason` `content_filter`); both count.
- **Grounding.** Unchanged: no source read means no answer shown, and PeopleHub writes the
  source line.
- **Failures.** All still end in "isn't available". The log reason is `auth` (401, 403),
  `rate_limited` (429), `api_<status>`, `timeout`, `connection`, `bad_reply` or `error`.

## Choices I made that D1 did not spell out

Tell me if you want any of these changed.

1. **The 25-second total stays beside the 20-second call timeout** (reason above).
2. **`temperature: 0` and `store: false`** are sent. The first keeps answers steady. The second
   asks OpenAI not to keep the request.
3. **Two tools in one turn are allowed** (`parallel_tool_calls` is not sent). It saves a round.
   OpenAI does not promise `strict` tool input in that case, so the loop parses the input in a
   try and each tool still checks its own input.
4. **`MAX_TOKENS` stays 4096 and `MAX_ROUNDS` stays 4.**
5. **The client now has its own test file** (`lib/assistant/client.test.ts`, `fetch` replaced by
   a spy). It was a one-line SDK wrapper before; now it is hand-written HTTP that carries the key.
6. **T015 is `[Rule]` everywhere.** Before, its line had the tag but the `[Rule]` list and the
   "Not `[Rule]`" note left it out. It lost its `[P]`, because T013 now creates the same file's
   types first.
7. **T002 installs nothing.** It checks that no AI package is listed and that Node has `fetch`.
   The surface test fails if `openai` or `@anthropic-ai/sdk` is ever added.
8. **T004 is tagged `(coordinator)`**, a new tag defined in `tasks.md`. T037 no longer sets the
   key in Render; T004 does.
9. **The plan's "no fallback model" open point is gone.** It was about a `claude-api` skill
   default. The Complexity Tracking row stays, reworded.
10. **The README says what is sent to OpenAI**: the question, the policy text and the asker's own
    balance numbers, never who is asking.

## `/speckit-analyze` result

Read-only run over `spec.md`, `plan.md`, `tasks.md` and the other phase 5 documents, for D1 only.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | `.specify/memory/constitution.md:167`, `:195`; `plan.md` Constitution Check | The Technology line says "AI: Claude API", and the skills table says `claude-api`. The plan now uses OpenAI. No principle is breached; Principle VII names no service | Owner runs `/speckit-constitution` with the two lines in `delivery/prd-change.md` (a PATCH, 1.0.1 → 1.0.2). Until then the plan records the breach in Complexity Tracking, as the Gates ask |
| C2 | Constitution | HIGH | `AGENTS.md:63`; `constitution.md:195`, `:222` | `AGENTS.md` now says "no skill" for the HR assistant. The constitution says `AGENTS.md` may not contradict it | Closed by the same constitution change as C1 |
| F1 | Inconsistency | HIGH | `spec.md:663-664`; `tasks.md` T004; `plan.md` Open Points 3; `quickstart.md` §1 | The spec's assumption says the owner places the key and "Agents never see or handle its value". T004 has the coordinator copy it | Owner approves a spec change. Proposed: "The owner provides the key. The coordinator copies it into the server's settings for the laptop and the live site without printing it. No other agent sees or handles its value." |
| F2 | Inconsistency | MEDIUM | `../PeopleHub-PRD.md:118`; `plan.md` Summary | PRD §6 still says "Claude API" | Owner makes the change in `delivery/prd-change.md` |
| U1 | Underspecification | MEDIUM | `contracts/assistant.md` §6, §7 | The request and reply field names are not checked against the live API. T023 is the first real call | Accept. A task rule says: on an unexpected error from OpenAI, stop and report; the planner changes the contract first |
| F3 | Inconsistency | LOW | `.delivery/roles/_common.md` (scope rules); `tasks.md` T004 | `_common.md` knows only the `(owner)` tag. `(coordinator)` is defined in `tasks.md` alone | Coordinator may add one line to `_common.md` |
| F4 | Inconsistency | LOW | `delivery/planning-report.md` | The earlier report still describes the Claude design | Leave it. It is a dated record; this report replaces it for the AI service |
| F5 | Inconsistency | LOW | `plan.md` Open Points 1 and 9 | Both are out of date since develop was merged in (phases 1 to 4 code is here; `CLAUDE.md` points at 002) | Left for the phase sync, as asked |

**Coverage**: 59 functional requirements and 18 success criteria, each with at least one task
(100%). D1 changed three coverage rows: FR-030 (adds the client test), FR-032 (adds T004) and
FR-034 (adds T015). No task is unmapped.

**`[Rule]` check**: every task that touches the tools, their data, the loop, the client, the
action or `can()` has the tag (T006 to T009, T011 to T020, T031 to T033). None is missing.

**Metrics**: 77 requirements · 43 tasks · 100% coverage · 0 ambiguities · 0 duplications ·
1 critical issue (C1).

**Stale-term check**: no phase 5 document outside `delivery/` still names `ANTHROPIC_API_KEY`,
`new Anthropic(`, `stop_reason`, `tool_use`, `output_config` or `claude-opus-5-5`.
`@anthropic-ai/sdk` appears only in lists of packages that must not be installed.

## What needs a decision

1. **Owner: the constitution** (C1, C2). Two lines, through `/speckit-constitution`. The exact
   text is in `delivery/prd-change.md`. I recommend doing this before `/speckit-implement`.
2. **Owner: the spec sentence about the key** (F1). Approve the proposed wording, or keep the
   spec and have the owner place the key, in which case T004 goes back to `(owner)`.
3. **Owner: the PRD row** (F2). One line, in `delivery/prd-change.md`.
4. **Owner: a monthly budget on the OpenAI project.** The spec counts on a spending limit with
   the provider. I can't see whether one is set.
5. **Coordinator**: the ten choices above, if any should change.

## Hooks

The Spec Kit commit hooks before and after analyze were skipped. Only the coordinator commits.

---

# After the coordinator's rulings (second pass)

**Rulings**: `delivery/log.md`, last line (dated 2026-12-05 01:0x). The first half of this report
is kept as written; where it says the constitution and the spec are unchanged, this part
replaces it.

## What I did

1. **Constitution amended with `/speckit-constitution`**: version 1.0.1 → 1.1.0.
   - Technology line: "**AI:** OpenAI API with tool use, called only from the server."
   - Skills table: "HR assistant | none: plain HTTP to the OpenAI API, as the feature's contract
     says".
   - No principle changed. The Models rule (planning on Claude Fable) is unchanged; it is about
     the agents, not the assistant.
   - A Sync Impact Report is at the top of the file. The templates need no change. `AGENTS.md`
     already agrees.
   - "Last Amended" is 2026-12-04, the date this machine's clock gives. The log line is dated
     2026-12-05. Change the date if you want it to match the log.
2. **`spec.md` lines 663-664** now read: "The coordinator copies the owner's key into
   `.env.local` and Render without printing it. No agent reads, prints or copies the key."
3. **Follow-on edits, so the documents agree with the new constitution**:
   - `plan.md`: the "one breach" paragraph is gone; the Constitution Check says the constitution
     names the OpenAI API (1.1.0); Complexity Tracking's first row and Open Points 2 are
     reworded. Still eight rows.
   - `research.md` section 1 and `delivery/prd-change.md`: the constitution part is marked done.
4. **Hooks**: the Spec Kit commit hooks were skipped again. Nothing is committed.

## `/speckit-analyze`, second run

**Result: 0 critical, 0 high.**

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | closed | `constitution.md` Technology line, skills table | Now names the OpenAI API (1.1.0). The plan agrees | – |
| C2 | Constitution | closed | `AGENTS.md:63`; `constitution.md` skills table | Both say no skill, plain HTTP to OpenAI | – |
| F1 | Inconsistency | closed | `spec.md:663-664`; `tasks.md` T004 | The spec and T004 both say the coordinator copies the key without printing it | – |
| F2 | Inconsistency | MEDIUM | `../PeopleHub-PRD.md:118` | The AI row still said "Claude API" when I checked. The log says the coordinator changes it (ruling 3) | Coordinator makes the one-line change in `delivery/prd-change.md`. The Word copy is the owner's |
| U1 | Underspecification | MEDIUM | `contracts/assistant.md` §6, §7 | Field names are not checked against the live API until T023 | Accept. The task rule says stop and report on an unexpected error |
| F3 | Inconsistency | LOW | `.delivery/roles/_common.md`; `tasks.md` T004 | The `(coordinator)` tag is defined only in `tasks.md` | Coordinator may add a line to `_common.md` |
| F4 | Inconsistency | LOW | `delivery/planning-report.md` | The earlier report still describes the Claude design | Leave it as a dated record |
| F5 | Inconsistency | LOW | `plan.md` Open Points 1 and 9 | Out of date since develop was merged in | Left for the phase sync |
| F6 | Wording | LOW | `spec.md:664`; `tasks.md` T004 and Notes; `plan.md` Open Points 3; `quickstart.md` §1 | The spec says "No agent reads, prints or copies the key". The other files say "no other agent" or "no builder or reviewer agent". They mean the same: the coordinator moves the key without reading or printing it | Align the wording in the phase sync, if wanted |

**Coverage**: 59 functional requirements and 18 success criteria, each with at least one task
(100%). 43 tasks, none unmapped. Every task on the `[Rule]` list has its tag.

**Metrics**: 77 requirements · 43 tasks · 100% coverage · 0 ambiguities · 0 duplications ·
0 critical · 0 high · 2 medium · 4 low.

**Next**: `/speckit-implement` may start once the coordinator has changed the PRD row (F2).

## Files changed in this pass

`.specify/memory/constitution.md`, `specs/005-assistant/spec.md`, `specs/005-assistant/plan.md`,
`specs/005-assistant/research.md`, `specs/005-assistant/delivery/prd-change.md`, and this report.
