# Batch 03: planner answers (002-people), amendment B3

**Who**: planner (Fable) | **When**: 2026-12-04 05:18 | **Not committed.**
Questions: `delivery/batch-03-builder.md` section 5.
Files changed: `data-model.md`, `contracts/changes.md`, `contracts/routes.md`, `quickstart.md`,
`tasks.md`, and for the filter form also `research.md` and `plan.md`. `spec.md` is not changed (see "For the coordinator").

## Q1. Exited people still count as direct reports → amended (B3)

**The rule now**: a direct report is a person whose manager is X **and who is not Exited**. It
holds everywhere: the profile list, "Working or On leave", the exit rule, the role-change rule
and the count in every message.

**Why this is the smallest rule that fits the PRD and the spec** (the docs did not answer it;
`data-model.md` only said an Exited person has no reports of their own):

- PRD ER-4: "an employee with direct reports cannot be exited **until they are reassigned**". So
  a report must be someone HR *can* reassign.
- Spec FR-018: an Exited record is read-only. Spec FR-022: an exit changes nothing else, so the
  Exited person keeps `manager_id`. An Exited report can therefore never be reassigned.
- Spec US5 scenario 3: once HR has moved a manager's reports, the exit works. For Amar Patel,
  Gaurav Rai and Divya Ghosh in the sample data it never could, if Exited people counted.
- Only one reading keeps all four true: an Exited person is no longer a report.

**Turned down**: clearing `manager_id` on exit (breaks FR-022 and loses who the manager was);
letting HR edit an Exited person's manager (breaks FR-018); counting them in the list but not in
the rules (two meanings of one word).

**What stays**: the Exited person keeps `manager_id`, and their own profile still names that
manager (FR-007). They just no longer appear under the manager.

**Where the rule lives**: one new pure function, `countDirectReports(personId, people)` in
`lib/domain/reporting.ts`, tested first. `decideEdit` and `exitEmployee` take their count from
it. `checkRoleChange`, `checkExit` and `decideExit` do not change. The exit query loads the
people who name this manager without a status filter, so the tested rule decides, not the SQL.
The two reads (`getProfile`, `listReportsOnLeave`) filter with `status <> 'exited'`.

| Document | Change |
|---|---|
| `data-model.md` | New paragraph "Who counts as a direct report"; the Role change and Exit rows point to it; the line under "What the directory and profile read" corrected (it said the list "excludes nobody") |
| `contracts/changes.md` §2 | `editEmployee` step 3 and `exitEmployee` steps 1 and 2 use `countDirectReports` |
| `contracts/changes.md` §3 | `countDirectReports` signature, meaning and five required tests; two more `decideEdit` cases; two more `exitEmployee` cases |
| `contracts/changes.md` §4 | `getProfile` and `listReportsOnLeave` leave out Exited people |
| `contracts/routes.md` | Profile "Direct reports" and Confirm exit say Exited people are not listed or counted |
| `quickstart.md` | New "Priya" line 17, at the end of her list, so no existing line number moved |
| `tasks.md` | Ticked tasks, to redo test-first as with B1 and B2: T014 and T015 (`[Rule]`, the new function), T026 (the two reads, plus a browser check on Amar Patel and Aditi Reddy). Not yet started: T039, T040, T048, T049, T052 |

Batch 05 (T042 onward) can start once T014, T015 and T026 carry B3. T039 and T040 need it first.

## Q2. Quickstart "On leave" SQL uses `current_date` → amended

The builder is right. FR-011 and `research.md` 9 say "today" is the company time zone's date,
and the page gets it from `todayInZone()`. The SQL now uses
`(now() at time zone 'Asia/Kolkata')::date` in both places, with a note to use the value of
`COMPANY_TIME_ZONE` if it differs. Changed: `quickstart.md` section 3, "Arjun", line 1.

## Q3. No count when there are no rows → accept, one clause added

The contract gives only "1 person" and "<n> people" (`contracts/routes.md`, "Directory"), and
T002's `peopleCount(n)` has no zero form. So showing only the empty or no-results text is right.
`contracts/routes.md` now says so in one sentence. No code change.

## Q4. `q` cut after trimming; cut by JavaScript units; exact match for `department` and `status` → accept, no change

- T020 says "`q` is trimmed and cut to 100 characters", in that order. A trailing space after
  the cut, or half an emoji, can only happen in a search of 100 or more characters, and the
  worst result is "No people match your search".
- T020 says status is "one of `onboarding`, `active`, `exited`, anything else null", and
  `research.md` 6 says unknown filter values are treated as empty. The form only ever sends the
  exact values. So `Active` typed by hand is ignored, as designed.

## For the coordinator

1. **Spec wording (your call; not applied).** B3 is a reading of ER-4, FR-018, FR-021 and FR-022
   together, so the contracts trace to the spec as it stands. But the spec never says it in
   words. If you want it there, the smallest change is one line under Assumptions, after
   "Reports are moved one at a time": *"An Exited person is no longer a direct report. They keep
   their manager on their own profile, but they are not listed or counted under that manager."*
2. **The definition is written twice in code**: once as the pure rule, once as
   `status <> 'exited'` in two read queries. That is on purpose (a profile should not load every
   employee to list a team), and T060 checks the two agree.

## Added to B3: the filter form is a client component (auditor's finding, coordinator's ruling)

The auditor found `components/people/directory-filters.tsx` is a client component, though T023
said "Server components" (`delivery/batch-03-auditor.md`). The coordinator ruled to accept it
(log, 2026-12-04 05:19). The documents now follow the build:

| Document | Change |
|---|---|
| `tasks.md` T023 | The badge and the table are server components. The filter form is a small client component, because the Astryx text field and selects hold their value in React state. It still submits a plain GET form to `/people`, imports nothing from `lib/data` or `lib/auth`, and refills from the address |
| `research.md` 6 | The same, as part of the decision, with the cost (the fields need browser code to be changed; a typed or bookmarked address does not) and what was turned down (plain `<input>` and `<select>`, which break "Astryx components only"). The "Why" no longer claims the form works without browser code |
| `plan.md` | The file tree marks `directory-filters.tsx` as a client component |

Checked against the rest: `tests/no-public-env.test.ts` already forbids this file from importing
`lib/data` or `lib/auth`; the search still runs on the server on submit (log decision M4); no
requirement asks for a form that works without browser code. No code change is needed.

## `/speckit-analyze` after B3

51 requirements, 67 tasks, coverage 100% (FR-021 and FR-025 gain test cases, not tasks).
Constitution: no conflict. Principle III is better served: the "who counts" rule is now a tested
pure function. `[Rule]` check: the new rule and its callers sit in `[Rule]` tasks (T014, T015,
T039, T040, T048, T049). T026 is not `[Rule]`; it changes two read filters only.
0 critical, 0 high, 2 medium, 1 low (I1 below is now closed).

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| U1 | Underspecification | MEDIUM | `spec.md` Assumptions; FR-021 | The spec does not say in words that an Exited person is not a direct report | Item 1 above |
| I1 | Inconsistency | CLOSED | `research.md` 6; T023; built `directory-filters.tsx` | The docs said server component; the build is a client component | Closed by the coordinator's ruling; docs amended (section "Added to B3") |
| I2 | Inconsistency | LOW | T014, T015, T026 | Ticked tasks carry B3 text not built yet | Expected, as with B1 and B2 |
| U2 | Underspecification | MEDIUM (carried) | `data-model.md`, `work_email` | `@company.com` passes (batch 02, item 4) | Still waiting for your decision |

**Decided by the coordinator, 2026-12-04**: U1 → one line added to `spec.md` Assumptions ("An
Exited person is no longer anyone's direct report"). U2 (`@company.com` passes) → accepted as
is, no change.
