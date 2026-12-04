VERDICT: PASS

TEST-FIRST: FAILS FOR THE RIGHT REASON (B6 on T039/T002, T046→T047, T048→T049, T053→T054; I re-ran them myself, see section 5)

# Batch 06: reviewer report (002-people): B6 catch-up, US5 exit, US6 own contact

Tasks: the B6 catch-up (T002, T035, T036, T039, T040, T043, T044), then T046–T056. Reviewer:
Opus 5.5.

## 1. What I checked

- Uncommitted changes only. I read every diff and the four new files in full: the exit and
  contact pages, `exit-confirm.tsx` and `contact-form.tsx`. I read the tests by name. From
  `specs/002-people/delivery/` I opened only the builder report.
- Compared against:
  - tasks.md (the B6 lines and T046–T056)
  - `contracts/changes.md` §2 (`exitEmployee`, `editOwnContact`), §3 (`decideExit`,
    `decideOwnContact`, the per-key `names`) and §5
  - `contracts/routes.md` ("Confirm exit", "Edit my contact details", "Actions", "Messages", tab
    titles)
  - `contracts/permissions.md` (`employee.edit_own_contact`)
  - data-model.md ("Who counts as a direct report", "activity_log")
  - the constitution (II–V, VIII) and AGENTS.md
- `npm test`: **27 files, 951 passed, exit 0.** `npm run lint`: **exit 0.** I didn't run the
  build; the builder reports it passed.
- [Rule] on Opus: the builder report says the B6 rule code, T046–T050 and T053/T054 each ran in a
  fresh Opus subagent. The builder (Sonnet) did the B6 text, form and page work, and T051, T052,
  T055 and T056. That matches AGENTS.md.

## 2. The three things the brief asked me to check

**Exit is refused when someone reports to the person, but Exited reports don't count.**
- `exitEmployee`, after the lock, loads everyone whose `manager_id` is this person, with no status
  filter in the query. That's `people-changes.ts`, `loadPeopleReportingTo`. It passes them to
  `countDirectReports`, which leaves out Exited people (B3). Then it calls `decideExit`.
- `decideExit` uses `checkExit` in its B2 order: already Exited, then reports.
- Tests:
  - only an Exited report → the exit is saved
  - one Active and one Exited report → `exit_has_reports` with count 1
  - the reports query has no status filter
  - 1 and 12 reports → refused with the count
  - an Exited person with 2 reports → `already_exited`
- The confirm page decides the same way from `getProfile`'s direct reports, which also leave out
  Exited people (B3). The action decides again under the lock.
- In the browser: Meera (12 reports) was refused, Ananya was refused until her reports moved, and
  Amar could be exited once his 8 reports moved, with Aditi (Exited) not counted.

**Only you can edit your own contact details; HR edits other people's through "Edit".**
- `can()` allows `employee.edit_own_contact` only on yourself, for every role (batch 01).
- `editOwnContactAction`:
  - calls `employeeTarget`, then `authorize('employee.edit_own_contact', target)`
  - reads only `phone` and `emergencyContact` from the post
  - passes no id
- `editOwnContact` uses `grantedEmployeeId(grant, 'employee.edit_own_contact')`, so the row is
  the grant's target, which is always the person signed in. It updates only from a fixed column
  list (`phone`, `emergency_contact`) plus `updated_at`.
- Tests: another action's grant throws; **HR's `employee.edit` grant for the same person throws**;
  the row is the grant's target even when the input holds another `id` or `employeeId`; the update
  sets only the two columns whatever else the input holds.
- The profile shows "Edit my contact details" only when that action is allowed, so only on your
  own profile.
- In the browser: Arjun's post with extra fields changed only his phone; Arjun and Sara were
  refused on other people's contact pages; Priya edits her own contact here and other people's
  through "Edit".

**One transaction with one log row.**
- Both functions do all their work inside one `saveChange`: lock first, load through `tx`, one
  `update employees` through `tx`, then `saveChange` writes the one log row on the same handle.
- A refusal or a no-change save writes nothing and rolls back.
- An exit touches no other table (FR-022). The test checks that the only writes are the update and
  the log insert.
- Exit log: `status` and `exit_date` before and after, plus the `demo_login` fields only when they
  were set (data-model, research §8).
- Contact log: `employee.edit_own_contact` with only the changed fields.
- The builder checked the rows in the database in the browser run.

## 3. Per task

| Task | Result | Notes |
|---|---|---|
| B6 T039/T040 | OK | `names` is keyed by message key, with full names as stored. `checkRoleChange` runs only when the role changed. The private first-name helper is gone. The three new tests are there (a loop plus a role change in one save, each with its own names; an Employee who already has reports and edits only the title → ok; the stored name, not the typed one). The existing assertions moved to the per-key shape. This settles the known question 1 from batch 05: in the browser the builder saw "8 people report to **Vikram**" beside the loop message. |
| B6 T002/T035/T036 | OK | `messageText` takes one key's entry and cuts the first name itself for `role_has_reports`, `exit_has_reports` and `already_exited`. It keeps the full name for `exited_read_only` and both names for `manager_loop`. Both B6 tests are there. The forms pass `names?.[key]` (`ErrorSummary`, `Fields`, `ContactForm`). `FormState.names` has the per-key shape. |
| B6 T043/T044 | OK | `getEmployeeForEdit` gets the manager's name and job title through a left join in the same query. The page's extra `employeeTarget`, `authorize('employee.view')` and `getProfile` for the manager are gone. The Exited view keeps the heading. |
| T046/T047 | OK | Every §3 `decideExit` case is there. `set` is always the four columns (`ExitSet`), with `exit_date = today` passed in; it never reads the clock. |
| T048/T049 | OK | Every listed case is there, including both B3 cases, a target that isn't an employee, the lock first, and the row as the grant's target (two people). |
| T050 | OK | `employeeTarget` (`not_found`), then `authorize('employee.exit')` (`no_access`). `today` comes from `todayInZone(COMPANY_TIME_ZONE)`, never from the post. Refusals keep their per-key names. `revalidatePath`, then a redirect to the stored id with `?notice=exited`. There's one `eslint-disable` for the two unused form arguments the task's signature names (builder deviation 5). That's fine. |
| T051 | OK | `employeeTarget` → `notFound()`; `authorize('employee.exit')` → `<NoAccess />`; then `authorize('employee.view')` + `getProfile` for the name, status and reports, as routes.md says. It shows `already_exited` or `exit_has_reports` with no button, otherwise `<ExitConfirm />`. `generateMetadata` gives "Exit <full name>?". The profile's "Exit employee" button shows only when `employee.exit` is allowed and the person isn't Exited. |
| T053/T054 | OK | Every `decideOwnContact` case in §3 is there, and every listed `editOwnContact` case (section 2 above). The action follows the task: it passes `{ phone, emergencyContact }` and no id, then redirects with `?notice=contact_saved` or no notice. |
| T055 | OK | `employeeTarget` → `notFound()`; `authorize('employee.edit_own_contact')` → `<NoAccess />`; `getContact(gate.grant)` fills the form. `generateMetadata` gives "Edit my contact details", or "Page not found" when there's no target. The button shows only when the action is allowed. |
| T052, T056 | OK | Every quickstart line passed in the browser, including "Exit while signed in": Sara's next click went to `/sign-in`, and she left the sign-in list. |

**Screen text against `routes.md`.** It all comes from `text.ts`:
- Exit: "Back to <first name>'s profile"; "Exit <full name>?"; the explanation, with the first
  name; "Exit employee" and "Cancel"; the `exit_has_reports` and `already_exited` messages with the
  first name and the right singular or plural; "Nisha has exited."
- Contact: "Back to my profile"; "Edit my contact details"; "Phone (optional)" and "Emergency
  contact (optional)" with the help text; "Save changes" and "Cancel"; "Contact details saved."
- Profile: the three buttons.

## 4. Grants and guards

- Each new page and action asks the guard itself, and every target comes from `employeeTarget`.
- Each data function takes only its own grant: `getProfile` with `employee.view`, `getContact`
  with `employee.edit_own_contact`, `exitEmployee` with `employee.exit`, and `editOwnContact`
  with `employee.edit_own_contact`.
- Neither new change function has an id parameter, and `tests/target-source.test.ts` is green.
- Neither new client component imports anything from `lib/data` or `lib/auth`. `text.ts` now takes
  the `MessageNames` type from `lib/domain/people-decisions.ts`. It's type-only, and `lib/domain`
  is allowed (research §7, B5).

## 5. Test-first, re-run by me

These ran in a scratch copy from `git archive HEAD` with this batch's three test files added. I
made no change to the working tree, and I deleted the copy afterwards.

- **With the code at HEAD:** 56 failed and 49 passed. That's 7 B6 `decideEdit` + 1 B6
  `editEmployee` (the Exited refusal's names shape) + 2 B6 `messageText` + 8 `decideExit` + 13
  `exitEmployee` + 25 own-contact. This matches the builder's counts.
  - The B6 failures are assertions on the old shape or old behaviour, for example "names the
    person by the stored name…" and "accepts a job title change for an Employee who already has
    reports". That's the right reason: the B6 code isn't in yet.
  - The rest fail because the functions are missing.
- **With stubs that export `decideExit`, `decideOwnContact`, `exitEmployee` and `editOwnContact`
  and throw:** none of those tests passes (54 failed: the 46 new-function tests plus the 8 B6
  ones that still fail). So no new test passes without real code behind it.

## 6. Findings

No blocker or major findings. Two minor ones, both already with the planner (B7):

1. **minor, T054**, `lib/data/people-changes.ts`, `editOwnContact`: there's no check that the row
   isn't Exited under the lock. Builder question 2.
   - **Rule:** FR-018 and §2 ("Exited record read-only"). `editEmployee` refuses an Exited row
     under the lock, but `editOwnContact` doesn't. The guard refuses an Exited *user*, so this
     only matters in a race: HR exits Sara between Sara's `authorize()` and her lock, and her
     phone still saves onto an Exited record.
   - **Fix (if the planner agrees):** `decideOwnContact` or `editOwnContact` refuses with
     `exited_read_only` when `current.status === 'exited'`, test first. It's cheap, and it matches
     `decideEdit`.
2. **minor, T051**, `components/people/exit-confirm.tsx`: after the action refuses, the
   explanation and the "Exit employee" button stay under the message. Builder question 4.
   - **Rule:** routes.md "Confirm exit": "When people report to them: no button. Show the
     `exit_has_reports` message…". The page's own refusal follows this; the action's refusal
     doesn't, until a reload.
   - **Fix (if the planner agrees):** `ExitConfirm` hides the explanation and button when
     `state.formError` is set, and shows the back link. It's a rare case: a report has to be added
     while the confirm page is open.

## 7. Notes (not findings)

- **Live database again.** The browser checks exited four people (Sara included), moved reports,
  edited contacts, added a person and made one SQL change. Then they reseeded. This is the single
  shared database (research §10, A5). Same open point as batches 03–05.
- Builder question 1: the wording in `changes.md` §3 ("`names.already_exited.first`, the first
  name") doesn't match B6 (full names). The code follows B6. This is a doc fix for the planner.
- Builder question 3: a crafted post that leaves out or repeats a contact field clears it. That's
  the sender's own record under their own permission, so there's no privilege problem, and it's
  the same rule as batch 04's `readFields`. I accept it.
- The builder saw a database connection timeout and a "destination stream errored" message on the
  dev server again (also in batch 03), and some saves took 6–8 seconds. Neither came back after
  the next request. T063 (timing) should watch for them on the deployed build.
- Not checked in the browser: HR exiting herself, `no_access` and `not_found` inside a form, the
  error screens, keyboard use and narrow screens. These are for T059/T061.
