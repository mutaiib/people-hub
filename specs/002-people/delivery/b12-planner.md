# B12: the directory is search-first (002-people, hotfix)

Planner: Fable 5.2, 2026-12-04. Docs only. No app code changed. Nothing committed.
Folder: `people-hub-rel`, branch `hotfix/directory-search-first` (from `main` e493c63).
Asked for by: the owner's direction and the coordinator's decision, the last two lines of the 002
log in the `people-hub` folder (2026-12-04 15:1x). I did not touch that folder or its 003 docs.

## 1. What changes for the person using it

The page has two jobs: find a person, and see who is in a team.

**Opening view** (`/people`, no search and no filter):

- the search form, as now;
- **"147 people work here"** (one person: "1 person works here");
- **"Browse by department"**: each department by name, as a link to `/people?department=<id>`,
  with its number of people beside it ("39 people");
- no table of people.

**Results view** (a search or any filter is set):

- the count and the table, as now, at most **50** rows by name;
- when more match: **"Showing the first 50 of 63 people. Add more to your search to narrow it
  down."**

Both views are the same for every role. The numbers count Onboarding and Active people. B11's
100-row rule is gone.

## 2. Decisions I made inside the brief

| Point | Decision | Why |
|---|---|---|
| Which view shows | `isFiltered` from `parseDirectoryQuery`, unchanged | The address alone decides. A `[Rule]` file stays untouched, so T073 is not `[Rule]` |
| A department with nobody | Listed, "0 people", still a link | A department that vanishes looks like a fault |
| Nobody in the company | The form, then "There are no people yet."; no count, no department list | The existing empty text; nothing new to word |
| "Clear search" | Leads to the opening view | It already links to `/people` |
| Loading | One skeleton for both views; `loading.tsx` unchanged | A loading screen can't read the address |
| The count read | `listDepartmentCounts(grant)`, one grouped query, through `employee.list` | No new grant or action. The page adds the counts up for the "work here" line |
| Queries per page | Two on each view, as before | Departments for the form, then counts or rows |
| The speed script | One address added: `/people?department=<id>`, the biggest department | A department list is now a main path, and at 500 it is the busiest results view |
| T072 | Left unticked, marked "Stopped; replaced by T074" | It did not pass, and it must not be run as written |

## 3. Files changed (all under `specs/002-people/`)

| File | Change |
|---|---|
| `spec.md` US1 | Story text: the two jobs. Scenario 1 is the opening view; 2 and 3 reworded; 7 now covers the numbers; new scenario 8, the 50-row line. Independent test reworded |
| `spec.md` FR-001 | The opening view, the results view, 50 rows, same for every role, no pages |
| `spec.md` Edge Cases | "Large directory" rewritten; "Search text" corrected; new: a department with nobody, nobody in the company |
| `contracts/routes.md` "Directory" | Split into "The opening view", "The results view" and "States". Every text, and each state: loading, empty company, no results, 1 to 50, more than 50, error |
| `contracts/changes.md` §4 | `listDirectory`: limit 50, called only with a search or filter. New `listDepartmentCounts`, with its grant, its query and its required tests |
| `research.md` 6 | New part "A search-first directory": what happened, the two jobs, the decision, why 50, what was turned down (paging, "Show more", 100 rows, a sample of rows, department boxes, search as you type, Exited in the numbers, hiding empty departments). B11's part kept and marked replaced |
| `research.md` 11 | T072's result recorded; the new address; T074 runs it |
| `data-model.md` "What the directory and profile read" | New row for the opening view; the directory row now says 50 |
| `quickstart.md` section 3 | "Sara" lines 1 to 9 rewritten for the two views (9 lines where there were 8); line 18 is the 50-row line; one "Priya" line reworded |
| `quickstart.md` sections 4 and 5 | Step 3a: the two views at 497 people. Step 4: SC-001 from the browser's own page timings |
| `plan.md` | Performance goals; `department-list.tsx` and `people.ts` in the file tree; Open Points 11 (10 marked replaced) |
| `tasks.md` | T073 and T074; T072 marked stopped; order line; coverage rows for FR-001, FR-006, SC-001, SC-008; "Not built here" |

## 4. The two tasks

| Task | What | Model |
|---|---|---|
| **T073** | Tests first: `directoryCount` at 50 with the new sentence, new `worksHere(n)`, `listDirectory` with 50, new `listDepartmentCounts`. Then `people.ts`, `text.ts`, new `department-list.tsx`, `page.tsx`, `directory-table.tsx` (drops its empty-company branch), `scripts/measure.ts`. A `better-interface` pass on the opening view. Browser check: "Sara" lines 1 to 9 and 18 | Sonnet (not `[Rule]`) |
| **T074** | After the coordinator releases the hotfix: seed 500, warm, measure (SC-008), step 3a at 497 people (FR-001), SC-001 from page timings in three rounds, reseed. Passing it also ticks T065 | – |

## 5. Numbers I checked

I ran `generateCompany()` at both sizes in the hotfix folder (read only; no database).

| | 150 people | 500 people |
|---|---|---|
| "people work here" | 147 | 497 |
| Engineering / Finance / Operations / People / Product / Sales | 39 / 19 / 21 / 6 / 29 / 33 | 109 / 89 / 91 / 6 / 99 / 103 |
| Search "a" | 147 | 497 |
| Search "an" | 41 | 137 |
| Search "sara" | 1 | 1 |
| Exited | 3 | 3 |

So in the demo company every department list is whole, and the 50-row line shows for a search
such as "a". At 500, five of the six departments show the 50-row line. The quickstart uses these
numbers. They come from the generator, not from the screen: T073 confirms them in the browser
and stops if one differs.

## 6. For the coordinator

1. **SC-008 may fail again for a reason B12 does not touch.** T072 found loads near 2.5 seconds
   on two placeholder pages that read no employees, and the second run was slow on three other
   addresses. T074 keeps the rule "every address under 2 seconds on every load". If one is slow,
   it runs the measure once more, reports both runs and stops. Whether a random stall on the
   free server fails SC-008 is your call, or the owner's. I did not change the rule.
2. **SC-001's timing is page loads only.** Step 4 adds up the load times of three pages, three
   times over, from the browser's navigation timing. That leaves out typing "sara" and two
   clicks. I think it is the fair machine measure, but it is not a person with a stopwatch. If
   you want that too, the owner can time it once by hand.
3. **At 500 people a department link shows 50 of about 100.** That is the design as given. The
   line tells the person to add a name. The demo company does not show it for departments.
4. **`/people` no longer lists Onboarding and Active people together.** There is no address for
   "everyone". That is the point of B12, but three older lines assumed it. I reworded them:
   "Search text" in the spec's edge cases, "Sara" line 9 and the "Priya" exit line in the
   quickstart.
5. **Uncommitted in the folder besides these docs**: `delivery/t072-live-builder.md`, already
   there when I started. I left it alone.

## 7. `/speckit-analyze` on 002 after B12

Read-only, run in the hotfix folder. Spec, plan, tasks, contracts, data-model, research,
quickstart and the constitution were checked against each other. The optional commit hooks were
not run: only the owner asks for commits.

42 requirements with an FR number and 9 success criteria. 74 tasks (T073 and T074 added). The
`[Rule]` list is unchanged. Coverage 100%: every FR and SC has a task. Open tasks: T065, T072
(stopped), T073, T074.

Constitution: no conflict. I: docs before code, and FR-001 still names ER-2. II: the new read
demands the `employee.list` grant; no new action. III: no domain rule changes. VI: departments
are read as data; nothing assumes six. VIII: every text and state is in `contracts/routes.md`,
and T073 has a `better-interface` pass. Scope: the reason is the owner's words about the page,
inside ER-2, not the demo audience. `[Rule]` check: T073 writes nothing on the `AGENTS.md` list.

0 critical, 0 high, 2 medium, 3 low.

| ID | Category | Severity | Where | Summary | What to do |
|---|---|---|---|---|---|
| C1 | Coverage | MEDIUM (carried) | SC-008; T074 | Still proven only on the live URL, and it failed there twice for reasons that may not be the directory | Item 1 above. T074 reports both runs and stops |
| A1 | Ambiguity | MEDIUM | SC-001; quickstart section 4, step 4 | "Under 10 seconds" is now the sum of three page loads, without the person's typing and clicking | Item 2 above. Accept, or add one hand timing by the owner |
| I1 | Inconsistency | LOW | tasks T072 | An open checkbox that must not be run | Marked in bold in its first words; the order line says "stopped". Leave it |
| I2 | Inconsistency | LOW | tasks T025 (ticked) | Its text names "Sara" lines "1 and 3 to 8", which are now different lines | History of finished work. T073 names the current lines. Leave it |
| U1 | Underspecified | LOW | routes "States", Loading | The skeleton keeps its table-like lines, though the opening view has a short list | Accepted in the contract. A closer shape can go in the parking lot |

No stale "first 100" or "Search to find others" is left outside the parts marked as B11's
record (research 6, plan Open Points 10, the ticked T071).

**Next step**: nothing blocks T073.
