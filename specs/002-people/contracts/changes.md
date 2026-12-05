# Contract: Saving changes (Phase 2)

How a change is saved, which rules it must pass, and what goes in the activity log. Covers
FR-012 to FR-028 and FR-033 to FR-038. Table details are in `data-model.md`.

## 1. `saveChange(grant, work)`

**Lives in**: `lib/data/write.ts` (imports `server-only`). The **only** code that opens a
transaction. Phases 3 and 4 reuse it.

`LogEntry` is written in `lib/domain/change-log.ts` (amendment B5). `write.ts` and
`people-decisions.ts` both import it from there, so no file in `lib/domain/` imports from
`lib/data/`, not even a type. `WorkResult` and `WriteTx` stay in `write.ts`.

```ts
type LogEntry = {
  action: string;                               // for example 'employee.edit'
  entityType: string;                           // 'employee'
  entityId: string;
  before: Record<string, unknown> | null;       // null for a create
  after: Record<string, unknown> | null;
};

type WorkResult<T> =
  | { outcome: 'saved'; result: T; log: LogEntry }
  | { outcome: 'no_change'; result: T }
  | { outcome: 'refused'; result: T };

function saveChange<T>(grant: Grant, work: (tx: WriteTx) => Promise<WorkResult<T>>): Promise<T>;
```

| `work` returns | `saveChange` does |
|---|---|
| `saved` | Inserts one `activity_log` row with `tx`: `actor_id` = `grant.user.id`, the rest from `log`. Commits. Returns `result` |
| `no_change` | Writes no log row. Rolls back. Returns `result` |
| `refused` | Writes no log row. Rolls back, so nothing `work` wrote is kept. Returns `result` |
| throws | Rolls back. The error goes on to the caller |
| (the log insert fails) | Rolls back. The change is not saved either |

Rules:

- `WriteTx` is a branded type. Only `write.ts` can make one, and it does not export the brand.
  Its query shape comes from the `sql` client exported by `lib/data/db.ts` (the handle `sql.begin`
  gives its callback). `write.ts` imports `sql` from `./db` and never imports `postgres`, not even
  as a type: the lint rule `peoplehub/database-boundary` allows that only in `lib/data/db.ts`.
- Every function that runs `insert`, `update` or `delete` takes a `WriteTx` and uses it for the
  query. No such query uses the shared `sql` client.
- `saveChange` never calls `can()`. The caller already holds a grant from the guard, and each
  change function checks it with `assertGrant` or `grantedEmployeeId` (section 5).
- Before it opens the transaction, `saveChange` checks that `authorize()` made the grant:
  `assertGrant(grant, grant.action)` (amendment B4). The grant's `user.id` becomes the log's
  `actor_id`, so a forged or copied grant must never reach the log, even if a later change
  function forgets its own check (Principles II and V). This does not replace the change
  function's check, which also says which action is allowed.
- One call writes at most one log row.

**Required tests** (`lib/data/write.test.ts`, with `@/lib/data/db` mocked by a fake `begin` that
records queries and can be told to fail; written first). The grant in each test is a real one from
`authorize()`, with the session and the employee lookup mocked as in `lib/auth/guard.test.ts`
(section 5, "Grants in tests"):

- `saved`: exactly one `activity_log` insert, made with the same handle `work` got, after `work`'s
  own queries, with `actor_id` from the grant.
- `no_change` and `refused`: no `activity_log` insert, and the transaction is rolled back.
- `work` throws: no `activity_log` insert; the error reaches the caller.
- The log insert fails: `saveChange` rejects, and the fake transaction was not committed.
- A grant forged with a cast, and a copy of a real grant (`{ ...grant }`): `saveChange` throws,
  `begin` is never called, and `work` never runs (B4).

**Coverage test** (`tests/write-coverage.test.ts`): reads every `.ts` and `.tsx` file under `app/`
and `lib/` and fails, naming the file, if (a) a file other than `lib/data/write.ts` contains
`.begin(`, or (b) a file contains `insert into`, `update … set` or `delete from` inside a
`` sql` `` template (writes must use the `tx` handle). `scripts/` is not scanned: the seed is not
an app write path.

What this test can't see, and the permission review (T060) checks by reading instead (amendment
B2): `sql.unsafe(…)`; the client imported or passed on under another name; and `truncate` or
`merge into` statements.

## 2. The four change functions

**Live in**: `lib/data/people-changes.ts` (imports `server-only`). Each takes a grant first and
does all its work inside one `saveChange` call. `addEmployee` checks the grant with `assertGrant`.
The other three act on one person: they take **no employee id**. They get it from the grant with
`grantedEmployeeId` (section 5), so a grant for one person can't change another.

Each one is thin. It locks, loads what the rules need through `tx`, and hands that to a pure
**decide** function in `lib/domain/people-decisions.ts` (section 3). The decide function returns
either the errors or exactly what to write and log. The change function then writes it. So every
"refuse if" below is decided in pure, tested code; the steps here show the order.

Every function starts its `work` with the people lock:
`select pg_advisory_xact_lock(7002)` through `tx` (research 4).

All four return the same shape:

```ts
type ChangeResult =
  | { ok: true; employeeId: string; changed: boolean }
  | { ok: false; fieldErrors: Partial<Record<FieldName, MessageKey>>; formError?: MessageKey;
      names?: Partial<Record<MessageKey, { first?: string; last?: string; count?: number }>> };   // what each message needs (B6)
```

`MessageKey` values and their words are in `contracts/routes.md` ("Messages"). The `MessageKey`
and `FieldName` types are written once, in `lib/domain/employee-input.ts`. Every other file
imports them from there, `components/people/text.ts` included (amendment B2).

### `addEmployee(grant, input)` · grant `employee.create`

1. Lock. Check the input (`checkEmployeeInput`). Load all employees' `id`, `manager_id`, `role`,
   `status`, `full_name`, `work_email`, and the department ids.
2. Refuse with field errors if: a field fails its rule; the email is taken; the department does
   not exist; `checkManager` refuses the manager.
3. Insert the employee with `status = 'onboarding'`.
4. Load the template tasks. Build the copies with `buildChecklist(template, joinDate)`. Insert
   them, each with a new id from `crypto.randomUUID()` (the `id` column has no default). When
   the template has no rows, run no checklist insert at all; the employee is still saved, with
   `checklist_tasks` 0 in the log (amendment B5).
5. Return `saved` with a log entry: `employee.create`, `before` null, `after` = the fields set
   plus `checklist_tasks`.

The employee, the tasks and the log row are saved together or not at all (FR-014).

### `editEmployee(grant, input)` · grant `employee.edit`

1. Lock. Load the current row. If there is none → `formError: 'not_found'`. If Exited →
   `formError: 'exited_read_only'`.
2. Check the input. Load the same lists as for add.
3. Refuse with field errors if: a field fails its rule; the email is taken by **another** person;
   the department does not exist; `checkManager` refuses (only when the manager changed);
   `checkRoleChange` refuses (only when the role changed, B6: the rule is about a role *changing*
   to Employee, FR-025). The count it gets is `countDirectReports` (section 3): Exited
   reports are not counted (B3).
4. `diffFields(current, new)`. If nothing changed → `no_change`.
5. Update only the changed columns and `updated_at`. Return `saved` with `employee.edit` and the
   diff.

The manager is checked only when it changed. So HR can still edit the job title of someone whose
manager no longer qualifies. The role is checked only when it changed, for the same reason: if
old data holds an Employee with reports, HR can still edit that person's other fields.

### `exitEmployee(grant, today)` · grant `employee.exit`

1. Lock. Load the current row. None → `formError: 'not_found'`. Load the `id`, `manager_id`,
   `role`, `status` and `full_name` of every person whose `manager_id` is this person, Exited
   ones included. The query does not filter by status: the pure rule decides who counts.
2. `countDirectReports` (section 3) gives the count, leaving out Exited people (B3). Then
   `checkExit`. Refuse with `formError: 'already_exited'` or `'exit_has_reports'`.
3. Update: `status = 'exited'`, `exit_date = today`, `demo_login_order = null`,
   `demo_login_note = null`, `updated_at`. `today` is passed in by the caller from
   `todayInZone(COMPANY_TIME_ZONE, new Date())`.
4. Return `saved` with `employee.exit` and the diff of those four fields.

Nothing else changes: leave requests, allocations and checklist tasks stay (FR-022).

### `editOwnContact(grant, input)` · grant `employee.edit_own_contact`

1. Lock. Load the row for `grantedEmployeeId(grant, 'employee.edit_own_contact')`. `can()` allows
   that action only on yourself, so this is always the signed-in person. The id never comes from
   the form. If the row is Exited → `formError: 'exited_read_only'` (amendment B7). The guard
   turned an Exited person away before the lock, but HR may have exited them in between; the
   row read under the lock is the one that counts (research 4), and an Exited record is
   read-only (FR-018). `decideOwnContact` makes this check, as `decideEdit` does.
2. Check `phone` and `emergency_contact`. Refuse with field errors if either is too long.
3. `diffFields`. Nothing changed → `no_change`.
4. Update the two columns and `updated_at`. Return `saved` with `employee.edit_own_contact`.

## 3. Pure rules

All in `lib/domain/`, with no database, clock or network. Tests are written first and seen to
fail (Principle III).

### `people-decisions.ts`

One pure function per change. Each puts the smaller rules below together and returns either a
refusal or the full list of what to write.

```ts
type Snapshot = {
  people: (Person & { workEmail: string })[];   // every employee
  departmentIds: string[];
  template: TemplateTask[];                     // used by decideAdd only
};

type Refusal = { ok: false; fieldErrors: Partial<Record<FieldName, MessageKey>>; formError?: MessageKey;
                 names?: Partial<Record<MessageKey, { first?: string; last?: string; count?: number }>> };

decideAdd(raw, snapshot, newId: string)
  → Refusal | { ok: true; employee: NewEmployeeRow; tasks: ChecklistTask[]; log: LogEntry }

decideEdit(current: EmployeeRow | null, raw, snapshot)
  → Refusal | { ok: true; changed: false } | { ok: true; changed: true; set: Partial<EmployeeRow>; log: LogEntry }

decideExit(current: EmployeeRow | null, directReportCount: number, today: string)
  → Refusal | { ok: true; set: Partial<EmployeeRow>; log: LogEntry }

decideOwnContact(current: EmployeeRow, raw)
  → Refusal | { ok: true; changed: false } | { ok: true; changed: true; set: Partial<EmployeeRow>; log: LogEntry }
```

- `names` carries what a message needs. It is keyed by message key (amendment B6), so two
  messages in one refusal each get their own values and neither can show the other's name:

  | Key | `names[key].first` | `names[key].last` | `names[key].count` |
  |---|---|---|---|
  | `manager_loop` | the chosen manager's full name | the employee's full name | – |
  | `role_has_reports`, `exit_has_reports` | the person's full name | – | how many report to them |
  | `already_exited` | the person's full name | – | – |
  | `exited_read_only` | the person's full name | – | – |

  Every name here is a **full name, as stored** (not a name typed in the same save: a refused
  save changes nothing, so the stored name is the person's name). Where a message wants a first
  name, `messageText` in `components/people/text.ts` takes it with `firstName()`. That is the one
  place the "first word" rule is written; no file in `lib/domain/` cuts a name. Every other key
  has no entry in `names`.
- A refusal lists every field error it finds, not only the first.
- They never read the clock or make ids: `today` and `newId` are passed in.

**Required tests** (`people-decisions.test.ts`), using a small hand-made company:

- `decideAdd`: a good input → status `onboarding`, one task per template row with the right due
  dates, a log entry with `before` null and `checklist_tasks` equal to the number of tasks; an
  empty form → every required key at once; a taken email in another letter case, and one taken by
  an Exited person → `email_taken`; an unknown department → `department_required`; a manager whose
  role is Employee → `manager_not_allowed` (since 006: ok, with a promotion); "No manager" → ok; an empty template → ok with no
  tasks and `checklist_tasks` 0.
- `decideEdit`: `current` null → `not_found`; Exited → `exited_read_only` with the full name in
  `names.exited_read_only.first`; nothing changed →
  `changed: false`; one field changed → `set` and the log hold only that field; own email kept →
  ok; email of another person → `email_taken`; own manager → `manager_self`; a loop →
  `manager_loop` with both names; manager unchanged but no longer allowed, job title changed →
  ok; role to Employee with reports → `role_has_reports` with the count; a loop **and** a role
  change to Employee with reports in one save (Vikram: manager Arjun, role Employee) → both field
  errors, `names.manager_loop` holds Arjun's and Vikram's full names and `names.role_has_reports`
  holds Vikram's full name and his count (B6); an Employee who already has reports, job title
  changed, role unchanged → ok (B6); a new name typed in a save that is refused → `names` holds
  the stored name (B6); role to Employee when
  the only reports are Exited → ok, and with 2 Active and 1 Exited → count 2 (B3); status in `raw` is
  ignored.
- `decideExit`: `current` null → `not_found`; already Exited → `already_exited` with the full
  name in `names.already_exited.first` (B6; `messageText` cuts the first name); 1 and 12 reports
  → `exit_has_reports` with the count; 0 reports → `set` holds `status`, `exit_date` = `today`
  and the two cleared `demo_login` fields; the log holds `demo_login_order` only when it was set.
- `decideOwnContact`: a new phone → `set` and log hold only `phone`; nothing changed →
  `changed: false`; a phone of 31 characters → `phone_too_long`; any other key in `raw` (job
  title, role, manager, an id) is ignored; `current` is Exited → `exited_read_only` with the
  full name in `names.exited_read_only.first`, whatever `raw` holds, and no `set` (B7).

Test grants in the data tests are real grants from `authorize()` (section 5, "Grants in tests").
A cast object is refused by `assertGrant` and `grantedEmployeeId`.

**Required tests for the change functions** (`lib/data/people-changes.test.ts`, with
`@/lib/data/db` mocked by the fake transaction in `tests/helpers/fake-tx.ts`, the same one
`write.test.ts` uses): a grant for another action throws before any query; for `editEmployee`, `exitEmployee`
and `editOwnContact`, the row loaded and updated is the grant's target and a grant whose target
is not an employee throws; the lock is the first query; a refusal runs no `insert` or `update` and writes no log row; a save runs its writes and
exactly one `activity_log` insert through the same handle; `editOwnContact` when the row loaded
under the lock is Exited → `exited_read_only`, no `update` and no log row (B7); error `23505` on the email index
(`constraint_name` `employees_work_email_lower_key`) becomes `email_taken`; `exitEmployee` when
the only report row loaded is Exited → the exit is saved, and when one Active and one Exited row
are loaded → `exit_has_reports` with count 1 (B3).

### `reporting.ts`

```ts
type Person = { id: string; managerId: string | null; role: Role; status: EmployeeStatus; fullName: string };

checkManager(employeeId: string | null, managerId: string | null, people: Person[])
  → { ok: true } | { ok: false; reason: 'manager_self' | 'manager_loop' | 'manager_required' | 'manager_not_allowed'; chain?: string[] }

countDirectReports(personId: string, people: Person[]) → number     // B3: Exited people are not counted

checkRoleChange(newRole: Role, directReportCount: number)
  → { ok: true } | { ok: false; reason: 'role_has_reports'; count: number }

checkExit(status: EmployeeStatus, directReportCount: number)
  → { ok: true } | { ok: false; reason: 'already_exited' | 'exit_has_reports'; count: number }
```

`checkManager`:

- `managerId` null ("No manager") → ok.
- `employeeId` is null for an add: the new person has no reports, so no loop is possible.
- Checks in order: manager not in `people` → `manager_required`; same as `employeeId` →
  `manager_self`; manager Exited or role `employee` → `manager_not_allowed`; walking up from the
  manager through `managerId` reaches `employeeId` → `manager_loop`.
- Changed in 006 (Story 10, check 9): role `employee` is no longer refused. Only an Exited manager
  gives `manager_not_allowed`. `managerToPromote` names the Employee chosen, and the same save
  makes them a Manager, with its own log entry.
- For a loop, `chain` holds the full names from the chosen manager up to the employee. The message
  uses the first and the last.
- The walk stops after `people.length` steps, so bad data that already has a loop can't hang it.

`countDirectReports(personId, people)` (amendment B3) is the one place that says who counts as a
direct report: a person whose `managerId` is `personId` and whose status is not `exited`
(`data-model.md`, "Who counts as a direct report"). `decideEdit` and `exitEmployee` get their
count from it, and pass that count to `checkRoleChange` and `checkExit`. Those two do not change.

`checkExit` checks in this order (amendment B2): status `exited` → `already_exited`; then a count
above 0 → `exit_has_reports`. `count` is the number it was given, in both cases.

**Required tests** (`reporting.test.ts`): no manager; a valid move; own manager; a loop of two
(A's manager set to B, where B reports to A); a loop of three; a loop of five; a move to an
unrelated branch that is not a loop; a manager who is Exited; a manager whose role is Employee
(since 006: ok); a manager whose role is HR Admin (ok); an id that is not in the list; data that already holds a
loop (returns, does not hang); an add (`employeeId` null). `checkRoleChange`: to Employee with 0
reports (ok), with 1, with 12; to Manager with 12 (ok); HR Admin to Employee with 3. `checkExit`:
0 reports (ok), 1, 12, already Exited, an Onboarding person with 0 (ok), an Exited person with 2
reports → `already_exited` (B2). `countDirectReports` (B3): nobody reports → 0; 3 Active reports
→ 3; 2 Active, 1 Onboarding and 1 Exited → 3; only Exited reports → 0; other people's reports
and the person themselves are not counted.

### `onboarding-copy.ts`

```ts
type TemplateTask = { title: string; owner: OnboardingOwner; sortOrder: number; dueOffsetDays: number };
type ChecklistTask = { title: string; owner: OnboardingOwner; sortOrder: number; dueDate: string };

buildChecklist(template: TemplateTask[], joinDate: string) → ChecklistTask[]
```

One copy per template task, in `sortOrder`. `dueDate` = `addDays(joinDate, dueOffsetDays)`.

**Required tests**: 8 in gives 8 out with the same titles, owners and order; 0 in gives 0 out; an
offset of 0 gives the join date; a due date that crosses a month end (`2026-01-30` + 5 →
`2026-02-04`); a year end (`2026-12-30` + 5 → `2027-01-04`); a leap day (`2028-02-27` + 2 →
`2028-02-29`); a negative offset (`2026-03-01` − 1 → `2026-02-28`); the input list is not changed.

### `change-log.ts`

```ts
diffFields(before: Record<string, unknown>, after: Record<string, unknown>)
  → { before: Record<string, unknown>; after: Record<string, unknown> } | null
```

Compares the keys of `after`. Returns only the keys whose values differ, with old and new values.
Returns `null` when none differ. `null` and `undefined` count as the same; `''` is not used (empty
text is stored as null before the compare).

**Required tests**: one field changed; three changed; none changed → null; a value to null; null
to a value; null against undefined → no change; keys in `before` that are not in `after` are
ignored.

### `dates.ts` (add to 001's file)

`isCalendarDate(text)`: true only for a real date written `YYYY-MM-DD`. `addDays(date, n)`:
calendar-day maths on `YYYY-MM-DD` text, done in UTC so no time zone can shift it. `addDays`
throws if `date` is not a real calendar date (`isCalendarDate(date)` is false). It never returns
a wrong date. Callers check the date first: `checkEmployeeInput` does, before `buildChecklist`
runs (amendment B2). `addDays` also throws if its result is not a real `YYYY-MM-DD` date (past
year 9999), instead of returning broken text (amendment B4). The join date's year limit
(`data-model.md`) keeps a person's typing from ever reaching that.

**Required tests**: `2026-02-29` → false; `2028-02-29` → true; `2026-13-01`, `2026-1-5`, `''`,
`'tomorrow'` → false; the `addDays` cases listed under `onboarding-copy.ts`; `addDays('tomorrow', 1)`
and `addDays('2026-02-30', 1)` → throw (B2); `addDays('9999-12-20', 30)` → throws (B4).

### `employee-input.ts`

```ts
checkEmployeeInput(raw: Record<string, string | undefined>)
  → { ok: true; value: EmployeeInput } | { ok: false; fieldErrors: … }
checkContactInput(raw) → the same shape, for phone and emergency contact
```

`FieldName` is one of `fullName`, `workEmail`, `jobTitle`, `departmentId`, `managerId`, `role`,
`joinDate`, `phone`, `emergencyContact`. The keys of `raw`, the keys of `EmployeeInput`, the keys
of `fieldErrors` and the `name` of each form field are these same nine names (amendment B2).
`EmployeeInput` always holds `phone` and `emergencyContact`; they are null when the form has no
such field (Add) or the field is empty. Column names (`full_name`, …) appear only in the queries
and in the log's `before` and `after` (`data-model.md`).

Trims every value, turns empty optional text into null, lower-cases nothing, and applies the
field rules in `data-model.md`. The file exports the one reading of the manager value (the text
`none`, and what it becomes); `people-decisions.ts` imports it and does not repeat it (amendment
B5). The manager value `none` becomes null; an empty manager value is
`manager_required`. It does not check uniqueness or existence; the change function does.

**Required tests**: each required field empty → its key; a name of 120 (ok) and 121 characters; an
email with no `@`, with a space, with no dot after `@`, of 255 characters; a good email with
spaces around it (ok, trimmed); role not one of the three; manager empty, `none`, an id; join date
through `isCalendarDate`; join dates `1899-12-31` and `2101-01-01` → `join_date_invalid`,
`1900-01-01` and `2100-12-31` → ok (B4); phone of 30 (ok) and 31; emergency contact of 200 (ok) and 201; empty
phone → null.

## 4. Read functions

**Live in**: `lib/data/people.ts` (imports `server-only`). Each takes a grant first. A function
about no one person checks it with `assertGrant`. A function about one person takes **no id**: it
calls `grantedEmployeeId(grant, …allowed actions)` and reads that person only.

| Function | Grant | Returns |
|---|---|---|
| `listDirectory(grant, { q, departmentId, status })` | `employee.list` | `{ rows, total }` (amendment B11, kept). `rows`: the directory rows (data-model), by name, at most `DIRECTORY_LIMIT`, which is now **50** (amendment B12; 006 Story 11, check 1 replaces the cut with pages). `total`: how many people match the filters, before the cut. One query: the `where` and `order by` as before, plus `count(*) over ()` and `limit`. No match → `{ rows: [], total: 0 }`. `total` is a number, and no row carries it. B12 changes only the number. The page calls it only when a search or filter is set |
| `listDepartmentCounts(grant)` (amendment B12) | `employee.list` | One item for every department, by name: `{ id, name, count }`. `count` is how many Onboarding and Active people are in it (`status in ('onboarding', 'active')`), 0 for a department with nobody. One grouped query: `departments` left-joined to `employees` on the department and those two statuses, `group by` the department, `order by` its name. `count` is a number (the database gives it as text). It reads no person's name or any other field. The page calls it only for the opening view, and adds the counts up for "<n> people work here" |
| `listDepartments(grant)` | `employee.list`, `employee.create` or `employee.edit` | `id`, `name`, by name |
| `getProfile(grant)` | `employee.view` | The granted person's profile fields and direct reports (not Exited ones: `status <> 'exited'`, B3), or null |
| `getContact(grant)` | `employee.view_contact`, `employee.edit` or `employee.edit_own_contact` | `phone`, `emergencyContact` |
| `listReportsOnLeave(grant, today)` | `employee.view_team_today` | The ids of the granted person's direct reports (not Exited ones, B3) who are on leave today |
| `listManagerChoices(grant)` | `employee.create` or `employee.edit` | `id`, `fullName`, `jobTitle`, by name |
| `getEmployeeForEdit(grant)` | `employee.edit` | The granted person's editable fields, plus `status`, plus their current manager's `fullName` and `jobTitle` (null with no manager; B6). The edit page uses these to keep a manager who is no longer a valid choice in the list, with no second read |

Amendment B12 adds no grant and no permission action: `listDepartmentCounts` passes through
`assertGrant(grant, 'employee.list')`, the grant the page already holds for the directory. Every
role has it, so every role sees the same numbers. They are numbers anyone could already get by
choosing each department in turn.

**Required tests for `listDepartmentCounts`** (in `lib/data/people.test.ts`, mocks as for
`listDirectory`): it runs one query; the query text holds `group by` and both statuses; queued
rows with `count` as text come back as numbers, in the order given; a department with `count`
"0" is kept; no rows gives `[]`; a grant for another action throws before any query.

And one grant-free read in `lib/data/employees.ts`, used only by the guard (research 2):
`getEmployeeFacts(id)` → `{ id, managerId }` or null.

## 5. Guard additions

### Grants carry their target

In phase 1 a grant names the user and the action only. A grant Sara gets for her own record would
also pass a data function asked about someone else. Phase 2 has the first per-person reads, so it
closes this before any of them ships (decided 2026-12-04, from a question in 001's guard work).

001 as built already has this (001 task T050), and phase 2 keeps it: the grant's fields are
`readonly`; `authorize()` freezes the grant; the user in it is a frozen copy (`SignedInUser`);
and `authorize()` adds each grant to a `WeakSet`, `issuedGrants`, so `assertGrant` refuses any
object `authorize()` did not make.

```ts
export type Grant = {
  readonly [GRANT_BRAND]: true;
  readonly user: SignedInUser;    // as in 001: Readonly<CurrentUser>
  readonly action: Action;
  readonly target: Target;        // new: the exact target can() said yes to
};

// new
export function grantedEmployeeId(grant: Grant, ...allowedActions: Action[]): string;
```

- `authorize(action, target)` puts a frozen copy of `target` in the grant
  (`Object.freeze({ ...target })`). It still freezes the grant and still adds it to
  `issuedGrants`. So neither can be changed after `can()` has answered. Its arguments and its
  result shape do not change.
- `grantedEmployeeId` first makes the same checks as `assertGrant` (it calls
  `assertGrant(grant, ...allowedActions)`): `authorize()` made this grant, and its action is in
  `allowedActions`. Then it throws unless the grant's target has kind `employee`. It returns
  `grant.target.employeeId`. A cast or copied grant gets no id.
- `assertGrant` does not change. It stays the check for functions about no one person.
- **Rule for data functions**: a function in `lib/data/` that reads or changes one employee has no
  employee id parameter. The id comes only from `grantedEmployeeId`.
- **Rule for targets**: a target of kind `employee` is made only by `employeeTarget()` below.
  Pages and actions never write `{ kind: 'employee', … }` by hand, because `can()` trusts the
  `managerId` it is given.

**Required tests** (add to `lib/auth/guard.test.ts`, first):

- `authorize()` on success returns a grant whose `target` equals the target passed in.
- The grant and its target are frozen: assigning to `grant.action`, `grant.target` or
  `grant.target.employeeId` throws in strict mode, and the values stay the same.
- Changing the caller's own target object after `authorize()` does not change the grant.
- `grantedEmployeeId`: the right action and an employee target → that id; a grant for another
  action → throws; a grant whose target kind is `none` or `section` → throws; a grant forged with
  a cast, and a copy of a real grant (`{ ...grant }`), each with an employee target → throws.
- Sara's grant for `employee.view_contact` on herself returns Sara's id, never another id.
- 001's tests in the same file stay green: the grant is frozen, a forged grant and a copy fail
  `assertGrant`, and the signed-in person is a frozen copy.

**Type check** (`lib/auth/grant.type-test.ts`, read by `tsc` only): add `target` to the
`Pick<Grant, …>` line and to the hand-made `forged` object, so the brand is still the only thing
that object lacks; add one `@ts-expect-error` line showing `grant.target` can't be assigned.

**Grants in tests**: every test that needs a grant (here, in `lib/data/write.test.ts` and in
`lib/data/people-changes.test.ts`) gets it from `authorize()`. The test file mocks
`@/lib/auth/session` (`readSessionEmployeeId`), `@/lib/data/employees` (`getSessionUser`,
`getEmployeeFacts`), `next/navigation` (`redirect`) and React's `cache`, the same way
`lib/auth/guard.test.ts` does, then calls `authorize(action, target)` and uses the grant it
returns. For a test, the employee target may come from `employeeTarget()` with `getEmployeeFacts`
mocked. No test casts an object to `Grant`, except the tests that prove a forged grant is refused.

**Coverage test** (`tests/target-source.test.ts`): reads every `.ts` and `.tsx` file under `app/`
and `lib/` except `lib/auth/guard.ts`, `lib/types.ts` (where the `Target` type is written) and test
files. It fails, naming the file, if a file contains
`kind: "employee"` or `kind: 'employee'` (a hand-made employee target). It also reads
`lib/data/people.ts` and `lib/data/people-changes.ts` and fails if any exported function has a
parameter named `employeeId` or `managerId`. A name bound by destructuring in the parameter list
counts too: `({ employeeId })` and `({ id: employeeId })` both fail. So does the property name on
the left: `({ employeeId: id })` fails as well, because the caller still passes an employee id
(amendment B5). What the scan can't see is a plain object parameter read later as
`input.employeeId`; the permission review (T060) checks that by reading. The rule is about
exported functions, the ones a page or action can call. A helper that is not exported may take an
id, when every caller in its file gets that id from `grantedEmployeeId` or from input the decide
function has checked (the new manager's id); T060 checks that by reading too (amendment B8). While one of the two files
does not exist yet, its check is skipped; once the file exists the check must run, and a missing
file must fail: T028 makes it so for `people.ts`, T033 for `people-changes.ts` (amendment B2).

### `employeeTarget`

`employeeTarget(employeeId: string)` in `lib/auth/guard.ts`:

1. Calls `requireUser()` (a signed-out visitor is sent to `/sign-in` before anything is looked
   up).
2. Returns null if `employeeId` is not a UUID: it does not match `UUID_PATTERN` from
   `lib/domain/sign-in.ts` (the pattern 001's sign-in and `verifySession` use).
3. Calls `getEmployeeFacts`. Returns null if there is no such person.
4. Otherwise returns `{ kind: 'employee', employeeId, managerId }`, where `employeeId` is the id
   **as the database stores it** (`facts.id` from `getEmployeeFacts`), not the text that was
   typed. So an id typed in upper case gives the same target as the same id in lower case, and
   "self" in `can()` (`target.employeeId === user.id`) never depends on letter case (amendment B1,
   2026-12-04).

It never calls `can()`. The caller passes the target to `authorize()`.

**Required tests** (add to `lib/auth/guard.test.ts`, first): not signed in → redirect to
`/sign-in` and `getEmployeeFacts` is not called; a non-UUID → null and no lookup; an unknown id →
null; a known id → the target with the right `managerId`; a person with no manager → `managerId`
null; a known id typed in upper case → the target's `employeeId` is the stored (lower-case) id
that `getEmployeeFacts` returned, not the typed text (B1).
