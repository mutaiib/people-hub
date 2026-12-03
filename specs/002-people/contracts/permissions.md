# Contract: `can()` additions for People (Phase 2)

**Adds to**: `specs/001-foundation/contracts/permissions.md`. Everything there still holds: the
inputs, the order of checks (Exited → no; unknown action → no; then the row), and the 12 actions.
**Lives in**: `lib/domain/permissions.ts` (pure) and `lib/types.ts` (`ACTIONS`).
**Source of truth**: PRD §5, ER-2, ER-3, spec FR-030.

## Terms (from 001)

**Self**: `target.employeeId === user.id`. **Direct report**: `target.managerId === user.id`.
Anyone else, including an indirect report, is "someone else".

## The three HR actions (unchanged from 001)

| Action | Target | HR Admin | Manager | Employee | PRD §5 row |
|---|---|---|---|---|---|
| `employee.create` | none | Yes | No | No | Add, edit, exit employees |
| `employee.edit` | employee | Yes | No | No | same |
| `employee.exit` | employee | Yes | No | No | same |

An HR Admin may edit or exit themselves (spec, Edge Cases).

## New actions

| Action | Target | HR Admin | Manager | Employee | Source |
|---|---|---|---|---|---|
| `employee.list` | none | Yes | Yes | Yes | ER-2 |
| `employee.view` | employee | Anyone | Anyone | Anyone | ER-2, ER-3 |
| `employee.view_contact` | employee | Anyone | Self only | Self only | Clarifications |
| `employee.view_today_status` | employee | Anyone | Direct reports only | No | ER-3, §5 |
| `employee.edit_own_contact` | employee | Self only | Self only | Self only | ER-3 |

Notes:

- `employee.view` covers job details, manager and direct reports. It answers yes for an Exited
  target too: anyone may find Exited people with the filter (ER-2).
- `employee.view_contact`: a Manager does **not** see a direct report's phone or emergency contact.
- `employee.view_today_status`: the target is the person whose status is shown. A Manager gets
  yes only when `target.managerId === user.id`. A Manager asking about themselves gets no. An
  Employee always gets no, even for themselves.
- `employee.edit_own_contact`: an HR Admin changing someone else's contact details uses
  `employee.edit`, not this action.
- An Exited **user** gets no for all of these (001, order of checks).
- Permission says who may try. Whether the change is valid (a loop, an Exited record, a taken
  email) is decided by the rules in `contracts/changes.md`.

## Which screen asks for which action

| Screen or action | Guard calls |
|---|---|
| Directory `/people` | `section.view` `people`, then `employee.list` |
| "Add employee" button | `employee.create` |
| Add page and add action | `employee.create` |
| Profile `/people/[id]` | `employee.view` |
| Phone and emergency contact on a profile | `employee.view_contact` |
| Working or On leave beside direct reports | `employee.view_today_status`, asked once with target `{ employeeId: <first direct report>, managerId: <profile person> }` |
| "Edit" button, edit page, edit action | `employee.edit` |
| "Exit employee" button, exit page, exit action | `employee.exit` |
| "Edit my contact details" button, page and action | `employee.edit_own_contact` |

A button shows only when the guard says yes for it. The page behind it and the action behind that
each ask again.

## Required tests

Add these rows to the data table in `lib/domain/permissions.test.ts`. Write them first and see
them fail (Principle III). 001's completeness test already fails if an action in `ACTIONS` has no
row for a role.

Every new action, for each role, against each relation it can meet: self, direct report, indirect
report, someone else (or "none" for `employee.list`). These named cases must exist:

- Employee, another employee's phone → no (`employee.view_contact`).
- Manager, a direct report's phone → no.
- HR Admin, anyone's phone → yes. Anyone, their own phone → yes.
- Manager, today status of a direct report → yes.
- Manager, today status of someone who is not their report → no.
- Manager, today status of an indirect report → no.
- Manager, their own today status → no.
- Employee, anyone's today status, their own included → no.
- HR Admin, anyone's today status → yes.
- `employee.edit_own_contact`: self → yes for all three roles; someone else → no for all three,
  HR Admin included; a Manager's direct report → no.
- Manager and Employee: `employee.create`, `employee.edit`, `employee.exit` → no, for self, a
  direct report and someone else (these rows exist in 001; keep them green).
- `employee.view` of an Exited target → yes for all three roles.
- An Exited user of each role → no for all five new actions.
