VERDICT: IN SCOPE

# Batch 15r: auditor report (fix round 1 and 1b: T049 not-found landmark, T047 time zone)

Uncommitted changes only. Builder notes: batch-15-builder.md sections 10 and 11.

## Out of scope items
None.

## Trace of the round

| File:line | State now | Task |
|---|---|---|
| app/not-found.tsx:5, :8 | Same as the batch 15 version: comment kept, no `as="main"` (round 1 added it back, round 1b removed it) | T049 |
| scripts/measure.ts:60-61 | Time zone string and `todayInZone` gone; ids come from the fixed date `2026-01-01`. I checked: the six ids are the same for 2026-01-01 and 2026-12-04. T047's `generateCompany({ size: 150, today })` and "the same ids every run" still hold | T047 |

The other app and component changes are the batch 15 ones. No new file, dependency, route, export or
screen text. package.json unchanged. No commit (HEAD c1f3cd7).

## Document changes in the tree (not part of this round)
- specs/001-foundation/spec.md:173-174 (FR-006, narrow window).
- specs/001-foundation/contracts/routes.md (menu button, tab titles, "Loading", library text, new
  refusal wording).
- specs/001-foundation/tasks.md (T047-T049 ticks, new unticked T049a, T049a in two tables).

These look like the planner's amendment that the batch 15 brief announced. The builder says they did
not edit tasks.md in this round. Git cannot show who wrote them, so please confirm it was the planner.
None of T049a's code is in the diff. Until T049a is built, app/sign-in/page.tsx:21 ("That person
can't sign in.") and the tab titles lag behind routes.md. That is expected, not a finding.

## Landmark check in the running app
`npm run build` (exit 0), `next start -p 3457`, browser session `auditor`, auto-connect unset.

| Case | `<main>` | `[role=main]` | Main landmarks | Nested | h1 inside it | Shell | Result |
|---|---|---|---|---|---|---|---|
| Signed out, `/no-such-page` (lands on `/sign-in`) | 1 | 0 | 1 | no | "Sign in to PeopleHub" | no | pass |
| Sara signed in, `/no-such-page`, full load | 0 | 1 | 1 | no | "Page not found" | yes | pass |
| Sara signed in, `/people/nothing/here`, full load | 0 | 1 | 1 | no | "Page not found" | yes | pass |

Shell seen: "Skip to content", side navigation with "PeopleHub", Home, People, My leave,
HR assistant, "Sara Khan", "Employee", "Switch user". The accessibility tree has one `main`, holding
"Page not found" and "Go to Home". No console messages.

So the shell stays around "Page not found". A finding that says not-found replaces the shell does
not match this build. (That finding was not mine: my batch 15 report listed none.)

Screenshot: /tmp/claude-1000/s/867411626501/scratchpad/notfound-auditor.png

Not run by me: `npm test`, lint, `npm run measure`.

## Coordinator: please check the reviewer's run (shared tree and session)
- Another agent ran `npm start` from this repo on port 3000 (started 01:56:24), while my
  `npm run build` was still writing `.next` (finished 01:56:29). Their server may have served a
  half-replaced build. If the reviewer checked against it, have them rebuild, restart and check again.
- The brief told me to use browser session `reviewer`. My `npm start` failed (port 3000 taken), and
  before I saw that I had opened `/no-such-page` signed out and run one read-only count in that
  session, against their server. If they were using it then, their page moved. I discarded that
  result and repeated everything on port 3457 in session `auditor`.
- My own browser session lost its tab selection a few times and once the sign-in; I signed in again
  and repeated the check. Both signed-in results above are from complete runs.
- I stopped only my own server and browser. I did not stop anyone else's process.
- Next time: give each agent its own session name and port, and let only one build at a time.
