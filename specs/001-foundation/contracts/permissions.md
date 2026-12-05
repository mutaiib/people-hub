# Contract: `can(user, action, target)`

**Lives in**: `lib/domain/permissions.ts`. Pure: no database, no clock, no network.
**Source of truth**: PRD §5 table, FR-007, FR-010, FR-011, FR-012.

## Inputs

**User** (the signed-in person): `id`, `role` (`hr_admin`, `manager`, `employee`), `status`
(`onboarding`, `active`, `exited`).

**Target** (what they want to act on). The caller fills in the ids; `can()` never looks them up.

| Target kind | Fields | Used by |
|---|---|---|
| `none` | – | actions on no one record |
| `section` | `section` | `section.view` |
| `employee` | `employeeId`, `managerId` | employee and leave-view actions |
| `leave_request` | `employeeId` (who asked), `managerId` (their manager) | leave decisions, cancel |
| `onboarding_task` | `owner`, `employeeId` (the new hire), `managerId` (their manager) | task completion |

Terms: **self** means `target.employeeId === user.id`. **Direct report** means
`target.managerId === user.id`. An indirect report is "someone else".

## Order of checks

1. User status is `exited` → **no**, for everything (FR-012).
2. Action not in the list below → **no**.
3. The row for that action decides.

## Actions

| Action | Target | HR Admin | Manager | Employee | PRD §5 row |
|---|---|---|---|---|---|
| `employee.create` | none | Yes | No | No | Add, edit, exit employees |
| `employee.edit` | employee | Yes | No | No | same |
| `employee.exit` | employee | Yes | No | No | same |
| `leave.apply` | employee | Self only | Self only | Self only | Apply for and cancel own leave |
| `leave.cancel` | leave_request | Self only | Self only | Self only | same |
| `leave.approve` | leave_request | All, never self | Direct reports, never self | No | Approve or reject leave |
| `leave.reject` | leave_request | All, never self | Direct reports, never self | No | same |
| `leave.view` | employee | All | Self and direct reports | Self | View balances and leave history |
| `leave.configure` | none | Yes | No | No | Configure leave types and holidays |
| `onboarding.complete_task` | onboarding_task | see below | see below | see below | Complete onboarding tasks |
| `activity_log.view` | none | Yes | No | No | View activity log |
| `section.view` | section | see below | see below | see below | FR-007 |

**`onboarding.complete_task`**, first match wins:

1. Task owner is `new_hire` and the new hire is the user → **yes**, for any role ("own tasks").
2. Task owner is `hr` or `it` and the user is an HR Admin → **yes**.
3. Task owner is `manager`, the new hire is the user's direct report, and the user is a Manager or
   an HR Admin → **yes** ("own joiners"). An HR Admin counts here only as that person's manager
   (assumed).
4. Otherwise → **no**.

**`section.view`** (FR-007):

| Section id | HR Admin | Manager | Employee |
|---|---|---|---|
| `home` | Yes | Yes | Yes |
| `people` | Yes | Yes | Yes |
| `my_leave` | Yes | Yes | Yes |
| `approvals` | Yes | Yes | No |
| `leave_settings` | Yes | No | No |
| `onboarding` | Yes | Yes | Only while their status is `onboarding` |
| `activity_log` | Yes | No | No |
| `assistant` | Yes | Yes | Yes |

## Notes

- **Self-approval** is refused before the role is checked, so it holds for HR Admins too (FR-011,
  LV-5). The database refuses it as well.
- **No manager**: a request from someone with no manager has `managerId` empty. No manager matches
  it, so only an HR Admin can decide it (LV-5).
- **Role decides, not the tree.** Someone with the `employee` role cannot approve leave even if a
  person is recorded as reporting to them.
- Permission says *who may try*. Whether the action is valid right now (for example, "cancel only
  before the start date") is a leave rule for phase 3.
- Later modules add actions in their own `contracts/permissions.md`: the directory and your own
  contact details (002), and more in 003 to 006.
- Changed in 006 (Story 10, check 9): choosing an Employee as someone's manager makes them a
  Manager. The role still decides.

## Required tests (FR-015)

Every cell above has at least one test row. These named cases must exist:

- Manager, leave of someone who is not their report → no.
- Manager, leave of an indirect report → no.
- Employee, another employee's balances → no.
- Self-approval as HR Admin, as Manager, as Employee → no.
- Exited HR Admin, Manager and Employee → no for every action.
- Manager with no manager: can approve a direct report; cannot approve their own request; an HR
  Admin can.
- Employee with status `onboarding` sees `onboarding`; an Active employee does not.
- Unknown action → no.
- A completeness test fails if an action has no test row for any role.
