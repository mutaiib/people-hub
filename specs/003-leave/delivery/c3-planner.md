# C3: planner amendment after the batch 09 rulings (003-leave)

**Who**: planner (Fable 5.2) | **When**: 2026-12-04 | **Not committed.** Docs only; no app code touched.
Asked: `delivery/batch-09-builder.md` section 4 (Q1 to Q4) and the coordinator's rulings in
`delivery/log.md` (22:0x).
Files changed: `contracts/permissions.md`, `research.md` (section 2), `contracts/changes.md`,
`plan.md` (three lines), `quickstart.md` (section 4), `tasks.md`, `delivery/batch-plan.md`,
`delivery/parking-lot.md`. `spec.md` and `data-model.md` are unchanged.

## Read first

- **One code change comes out of this round: catch-up 2, a new task T061a, `[Rule]`, first in
  batch 10.** Guard tests first, then the code.
- **The code is one line in the guard plus one column in one query, not one line alone.** The
  guard can't know the requester has exited unless `getLeaveRequestFacts` tells it. So that read
  also returns the requester's status, as `getEmployeeFacts` does for a person. The "three ids
  and nothing else" wording is updated wherever it stood. Strike this if you want the status
  kept out of the facts; the other way is to clear the manager inside the query, which no guard
  test could watch fail first.
- **One message changes for a Manager.** If a Manager has Approvals open while the person exits,
  "Approve" now says "You don't have access to this", not "<first name> has exited. This request
  can't be decided." Both refuse and save nothing. HR Admins still see the "has exited" message.
- **T061a is a new task id.** C1 and C2 added none. A guard change needs a `[Rule]` tag, and
  T062 (the walkthrough) has none, so the text could not go inside T062.
- **I added two walkthrough boxes** to quickstart section 4. No unit test reads the real query,
  so the browser is the only proof of the new column. They come last because they exit Sara.
- **I ran nothing.** I read code and docs; no test, build or query.

## 1. Q1: the ruling, as written into the docs

**Ruling**: `leaveRequestTarget()` gives the request of an Exited requester `managerId: null`, as
`employeeTarget()` does for the person (spec.md:335; least privilege).

| What | Before C3 | After C3 |
|---|---|---|
| A Manager opens `/approvals/<id>/reject` for an Exited former report's request | The form, with first name, leave type, dates and reason (F1, CR1) | "You don't have access to this", nothing about the request |
| A Manager approves or rejects it | Refused by the rule: `requester_exited` | Refused by the guard: `no_access`. Nothing saved, no log row |
| An HR Admin | Page opens; the rule refuses with `requester_exited` | The same. The HR rule does not read `managerId` |
| `leave.cancel` | Self only | The same. It reads `employeeId` |
| Approvals list (`filterDecidable`) | Leaves out Exited requesters before it filters | The same |
| The target | Four fields | The same four fields. No status in the target; `can()` unchanged |

Where it is written:

- `contracts/permissions.md`, "Exited people": the old bullet ("does **not** do this") is replaced
  by the rule, its effect for each role, and why the first version was wrong. Steps 3 and 4 of
  `leaveRequestTarget` and the "Required tests" list are updated.
- `research.md` section 2: a new paragraph, "Exited people and request targets (amendment C3)",
  with the reason, the changed message, and what was turned down.

**Turned down**: a check in the reject page (a rule outside `can()`); clearing the manager in the
SQL of `getLeaveRequestFacts` (the rule would sit where no guard test sees it); leaving it.

## 2. Catch-up 2 (batch 10)

| # | Batch | `[Rule]` | Where it is written |
|---|---|---|---|
| 2 | 10, before T062 | Yes (Opus, test-first) | `tasks.md` T061a; `contracts/permissions.md` "Required tests" |

**Tests first**, in `lib/auth/guard.test.ts`, a new block
`describe("leaveRequestTarget (Exited people)")` after "employeeTarget (Exited people)". Facts:
Sara's request, `managerId` Arjun, `requesterStatus: 'exited'`.

| Test name | Before the code |
|---|---|
| "returns managerId null for a request of an Exited person who still has a manager" | **Fails** (`managerId` is Arjun's id) |
| "returns the manager's id for a request of a person who is %s, as before" (`active`, `onboarding`) | Passes; pins what must not change |
| "refuses Arjun %s of his Exited former report's request" (`leave.approve`, `leave.reject`) | **Fails** (`ok` is true) |
| "allows Arjun %s of the same request while she is Active, so the status decided it" (same two) | Passes |
| "allows Priya %s of the Exited person's request (the rule refuses it later, not the guard)" (same two) | Passes |

So three cases must fail for the right reason. The mock's type gains an optional
`requesterStatus`; no existing test changes, here or in the two `lib/data/` test files that mock
the facts.

**Then the code, and only this**:

1. `lib/data/leave-facts.ts`: add `e.status as "requesterStatus"` to the query and the field to
   the type; fix the two comments that say "three facts".
2. `lib/auth/guard.ts`, `leaveRequestTarget`: the one line
   `const managerId = facts.requesterStatus === "exited" ? null : facts.managerId;`, with a
   comment naming the contract, and return it.

Nothing else: not `can()`, not `filterDecidable`, not `lib/domain/`, no page, no action.

## 3. Q2, Q3, Q4: parked

Three lines added at the end of `delivery/parking-lot.md`, each with the reason from the ruling.

| # | What | Why parked |
|---|---|---|
| Q2 | Approve and reject do not check again, under lock 7003, that the decider is still HR or the manager | The window is the instant between the guard and the save; the decision is logged with the decider's name |
| Q3 | End date before start date: the live count says "These dates have no working days" | Wording only; the server refuses with `end_before_start` |
| Q4 | The reject page shows the form for an Exited person's request; the message comes on submit | Wording only; the refusal is safe. After C3 only an HR Admin who types the address can reach it |

## 4. Every doc change, in one list

| Document | Change |
|---|---|
| `contracts/permissions.md` | "Exited people": the rule for `leaveRequestTarget`, its effects, why. `leaveRequestTarget` steps 3 and 4. "Required tests": the new block, by test name |
| `research.md` section 2 | New paragraph on request targets; "three ids" now "three ids and the requester's status" |
| `contracts/changes.md` | `getLeaveRequestFacts` shape (section on reads). `decideApprove` step 3: a note on who still reaches `requester_exited`; the step and its tests do not change |
| `plan.md` | Three lines: the `guard.ts` and `leave-facts.ts` file-list lines, and the "fifth grant-free read" row |
| `quickstart.md` section 4 | New last part, "An Exited requester (amendment C3)": two boxes and a reload |
| `tasks.md` | "(C3)" marker in the format list. New T061a. T062: needs T061a, ticks the two new boxes. Polish order line. FR-025 row. The "phase 1 and 2 code changed" note |
| `delivery/batch-plan.md` | Batch 10 starts with T061a (9 tasks); counts now 67 tasks, 35 `[Rule]` |
| `delivery/parking-lot.md` | Three lines (Q2, Q3, Q4) |

`tasks.md` also holds the builder's ticks for T059 to T061. I left them as they are.

## 5. What I could not check

- **None of this has run.** The "fails / passes before the code" column comes from reading
  `guard.ts` and the existing tests.
- **The new walkthrough boxes assume Priya can exit Sara while Sara has a Pending request**, and
  that the approve refusal shows on the Approvals row. Spec FR-025 says an Exited person may have
  Pending requests; I did not try the exit in a browser.
- **How the Approvals page words a `no_access` refusal of "Approve"** is taken from
  `contracts/routes.md` (message table), not from the screen.

## 6. `/speckit-analyze` after C3

71 requirements (59 FR, 12 SC), 67 tasks (T061a is new), 35 `[Rule]`, 56 ticked. Coverage 100%:
every FR and SC is named in the tasks, plan or contracts; no requirement added or removed.
Constitution: no conflict. `[Rule]` check: T061a changes the guard and the facts it reads, and is
tagged `[Rule]`; T062 gains only walkthrough text and stays untagged. No unmapped task: T061a
maps to FR-025, FR-044 and the spec edge case "Requester has exited".
0 critical, 0 high, 0 medium, 5 low. 0 ambiguities, 0 duplications, no placeholder left.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | `contracts/permissions.md` ("Exited people"); `lib/auth/guard.ts`, `lib/data/leave-facts.ts` | Until T061a is built, the code keeps the manager for an Exited requester and the contract says it is cleared | Closes with T061a |
| I2 | Inconsistency | LOW | `tasks.md` T006, T059 (both ticked) | T006 still describes facts of three ids; T059's "Manager is refused an Exited former report's leave" was ticked with the gap F1 open | Leave the ticked text as the record. T061a and the contract hold the current rule |
| I3 | Inconsistency | LOW | `tasks.md`, "Tests" paragraph; T061a | "Every `[Rule]` code task has its own test task just before it"; T061a holds the tests and the code in one task, as catch-up 1 did in T060 | Accept. The task orders tests first and asks for the failing output |
| U1 | Underspecification | LOW | `lib/data/leave-facts.ts`; `quickstart.md` section 4 | The new query column has no automated test; the guard tests mock the read | The two new walkthrough boxes cover it in T062 |
| I4 | Inconsistency | LOW | `delivery/batch-plan.md` (batch 10) | Batch 10 is "walkthrough" and now starts with one `[Rule]` task | Stated in its row. Its fix rule already said `[Rule]` fixes are test-first on Opus |

C2's I1 is closed (catch-up 1 is built: batch 09). C2's I2, U1, U2 and C1's accepted findings
still stand.

**Next actions**: none blocks. Batch 10 starts with T061a on Opus, then T062. The optional commit
hooks before and after analyze were not run; only the coordinator commits.
