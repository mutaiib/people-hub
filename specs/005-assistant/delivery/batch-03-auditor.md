VERDICT: IN SCOPE

# Audit: 005-assistant batch 03 (T013, T014, T015)

2026-12-04. Branch `feature/005-assistant`, HEAD `1b97669`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 03 builder report.

## What I ran

- `npm test` (database variables unset, key empty): 2144 passed, 1 skipped. `npm run lint`: clean.
- Searches for key-shaped strings, the key's name, network calls and who imports the new files.
- Not run: `build`, anything against the database or OpenAI.

## Scope and process

- Five new files: `lib/assistant/tools.ts` and `client.ts`, their tests, and
  `tests/helpers/fake-assistant-client.ts`. No change to the guard, `can()`, data, domain, a page
  or a package.
- `tasks.md`: ticks only on T013 to T015. T001 and T004 stay open.
- `[Rule]` tasks ran on three Opus subagents, by the report. Failing-first output is shown: all
  45 tool tests and all 8 client tests failing on the stubs. 2091 + 53 = 2144.

## Checks

| Check | Result |
|---|---|
| Three tools | Names, order, descriptions and schemas as `contracts/assistant.md` §3, each strict; `year` is the only input |
| Grant checks | `assertGrant` twice, `grantedEmployeeId`, own record only, one user for all three; all before any data call |
| HR Admin and Manager refusals | Each its own test with a real, valid `leave.view` grant for Sara; the asker's own grants must build first. No data call |
| Other refusals | Wrong action, two users, forged and copied grants. Real grants everywhere else |
| Input checks | Both year checks and the unknown name, with the contract's messages; extra fields ignored; data errors not caught |
| Balances | Five fields per card, `leaveTypeId` dropped; a test proves no request field, id or name is in the content |
| Client (D1) | One `fetch` to `API_URL`: POST, the two headers, JSON body, timeout signal, `no-store`. No retry, no log, error body not read |
| Body fields | `ChatRequest` has the contract's seven fields and `response_format` shape; the client sends the body unchanged. The body itself is built in T017, so check it there |
| No network in tests | `fetch` is a spy in `client.test.ts` (it throws unless a test sets a reply); the other new tests mock the data and never call it |
| Key | No key-shaped string in the files searched. The name only, in `lib/config.ts`, `.env.example` (empty), `render.yaml` and one test constant; the test value is `test-key` |
| No AI package | `package.json` unchanged; the only new `fetch(` and AI address are in `client.ts` |

## For the coordinator (none changes the verdict)

1. Builder Q1: the contract names no message for the runner's own two refusals. The tests for
   them (HR Admin, Manager, two users) accept any error other than "not built". That is enough
   here; if the planner fixes the wording in §3, tighten the tests to it (on Opus).
2. Nothing has been sent to OpenAI, so it is not yet known that OpenAI accepts these tool
   definitions. T023 is the first real call.
