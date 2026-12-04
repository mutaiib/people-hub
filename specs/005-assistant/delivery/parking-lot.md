# Parking lot: 005-assistant

Ideas and loose ends that are not in the spec. Nothing here is built without a task first.
Format: `date | who | what was seen | what could be done`

- 2026-12-04 | planner (sync check) | The 25-second budget of one question is checked between calls to the AI, not while a tool reads. A tool's reads are bounded only by the database client (`connect_timeout: 5`, `query_timeout: 10` each). With a very slow database one question can outlast 25 seconds on the server; the page's 30-second timer still ends the wait | Race each `runTool` call against the time left, and end in `unavailable`, reason `timeout`. Needs a line in `contracts/assistant.md` §7 and a `[Rule]` test first
- 2026-12-04 | planner (sync check) | "You don't have access to this" is typed in `components/no-access.tsx` and in the message lists of `components/people/text.ts` and `components/leave/text.ts`. T005 adds a fourth copy, `noAccessText`, for the panel's alert | One exported constant in `components/people/text.ts` (`COMMON_TEXT`), used by all four. Touches 002 and 003 files
- 2026-12-04 | planner (sync check) | No test holds `lib/assistant/` or `lib/data/assistant.ts` to "no transaction". The surface test refuses `.begin(` and `saveChange` there, and `tests/write-coverage.test.ts` refuses a write outside `saveChange`, so a transaction can't be opened today | Nothing to do unless a later phase gives the assistant a write
- 2026-12-04 | planner (sync check) | Spec FR-052 and User Story 6, scenario 10, say "the owner ships… no agent merges, tags or deploys". As built, the owner handed the release flow to the coordinator for every phase (001 log, 04:18) | A wording fix in the spec at the phase end, if the owner wants the spec to say who runs the steps
- 2026-12-04 | builder (batch 01+02) | In `tests/target-source.test.ts` the per-file test name still says "employeeId or managerId", though it now checks six names | Rename the test in a later task that touches the file
