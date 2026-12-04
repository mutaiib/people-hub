VERDICT: IN SCOPE

# Audit: 005-assistant batches 01+02 (T002, T003, T005-T012; T001 open)

2026-12-04. Branch `feature/005-assistant`, HEAD `e29b1e4`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 01 builder report.

## What I ran

- `npm test` (database variables unset, key empty): 2091 passed, 1 skipped. `npm run lint`: clean.
- Searches for key-shaped strings, the key's name, AI packages and network calls.
- Not run: `build`, `db:check`, `db:seed`, anything against the database or OpenAI.

## Scope and process

- Only what the tasks name: one setting, three actions and their rules, the pure reply rules, the
  limiter, the screen text, the two reads, and their tests. No page, guard, migration or package
  change.
- `tasks.md`: ticks only, ten tasks. T001 is rightly open (`db:seed` not run, builder Q1). T004 and
  T013 on are open.
- `[Rule]` tasks ran on three Opus subagents, by the report. Failing-first output is shown for
  T006, T008, T011 (scanner, new block, reads) and T005/T010. The counts fit the tests.

## Checks

| Check | Result |
|---|---|
| Permission rows and `can()` | Three actions before `activity_log.view` (27 in all); yes only for target `none`; the Exited check still comes first. No other rule changed. The named rows and cases are there |
| Reply rules | As `contracts/assistant.md` §1. An answer with nothing read becomes `not_in_sources`; every other kind drops the AI's text |
| The two reads | `assertGrant` first with its own action; one query each on the shared client; year as a parameter; nothing about a person |
| Real grants in tests | From `authorize()` and `employeeTarget()`. A cast grant and a copy appear only in the tests that refuse them |
| `target-source` | `lib/data/assistant.ts` is in `PER_PERSON_FILES`; `userId` and `email` added; the `lib/assistant/` block has the one named exception |
| The key | Name only: `lib/config.ts`, `.env.example` (no value), `render.yaml` (`sync: false`). No key-shaped string in the files searched |
| No AI package, no network | `package.json` unchanged and lists none; no `fetch(` or AI address in the new code |
| Limiter and text | As contract §2 and `contracts/routes.md`, word for word; "Try again" is re-exported |

## For the coordinator (none changes the verdict)

1. **The builder searched `.env.local`.** It ran a silent `grep -q` for the key's name. No value was
   read or printed, but T001 asks only `test -f` and "never open it", and the key is T004's, which
   is yours. Say in later briefs whether that check is allowed.
2. T001 stays open until you rule on `db:seed`, which reloads the live site's data.
3. The id-parameter scanner reads exported functions, not methods of a returned object. So
   `tryTake` is never actually seen, and a later method that takes a person inside such an object
   would pass. The contract says "exported function", so this meets it. Remember it at T018.
4. Builder Q2 (`parseFinal` with a non-string `text` on a fixed kind gives null): this follows the
   contract's "a `text` that is a string". No change needed unless you want it looser.
