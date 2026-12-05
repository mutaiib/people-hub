# Data Model: Foundation (Phase 1)

**Feature**: `specs/001-foundation` | **Date**: 2026-12-03

Nine tables, as PRD §6 names them. Phase 1 creates all nine and loads sample data. Screens that
change this data arrive in phases 2 to 5.

Rules for every table:
- `id` is a `uuid` primary key (the activity log uses a running number).
- Row level security is on, with no policies. `anon`, `authenticated` and `service_role` have no
  grants.
- Calendar dates are `date`. Moments in time are `timestamptz`.
- No table has a balance, "used" or "remaining" column (FR-018).

## Enums

| Enum | Values |
|---|---|
| `employee_role` | `hr_admin`, `manager`, `employee` |
| `employee_status` | `onboarding`, `active`, `exited` |
| `leave_request_status` | `pending`, `approved`, `rejected`, `cancelled` |
| `onboarding_owner` | `hr`, `it`, `manager`, `new_hire` |

## 1. `departments`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `name` | text | required, unique |
| `created_at` | timestamptz | default now |

## 2. `employees`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `full_name` | text | required, 1–120 characters |
| `work_email` | text | required; unique ignoring case (ER-1) |
| `job_title` | text | required |
| `department_id` | uuid | required → `departments.id` |
| `manager_id` | uuid | optional → `employees.id`; must differ from `id` (ER-4) |
| `role` | employee_role | required |
| `status` | employee_status | required, default `onboarding` |
| `join_date` | date | required |
| `exit_date` | date | required when status is `exited`, empty otherwise |
| `phone` | text | optional |
| `emergency_contact` | text | optional |
| `demo_login_order` | smallint | optional, unique; set only for the six sign-in users |
| `demo_login_note` | text | optional; the label on the sign-in list |
| `created_at`, `updated_at` | timestamptz | default now |

- Checks: `manager_id <> id`; an Exited person has no `demo_login_order`.
- Indexes: `manager_id`, `department_id`, `status`, and the unique lower-case email.
- Never stored: salary, government ID numbers (FR-020).
- Not enforced here: reporting loops, and "no exit while someone reports to you" (ER-4). They are
  phase 2 domain rules. The seed checks its own tree for loops.

**Status changes** (screens come later; shown so later phases agree):

```text
onboarding ──all tasks done (phase 4)──▶ active ──HR exits them (phase 2)──▶ exited
```

There is no way back from `exited` in the MVP (assumed). An Exited person cannot sign in and has no
rights (FR-012).

## 3. `leave_types`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `code` | text | required, unique (`annual`, `sick`, `casual`, `unpaid`) |
| `name` | text | required, unique |
| `days_per_year` | numeric(4,1) | optional; empty means no yearly allowance (Unpaid) |
| `is_paid` | boolean | required |
| `is_active` | boolean | required, default true |
| `sort_order` | smallint | required |

## 4. `leave_allocations`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `employee_id` | uuid | required → `employees.id` |
| `leave_type_id` | uuid | required → `leave_types.id` |
| `year` | smallint | required |
| `days` | numeric(4,1) | required, 0 or more |

- Unique: one row per employee, leave type and year.
- Days granted for the year, on 1 January, with no carry-forward (PRD §8). Nothing here says how
  many days are used or left.

## 5. `leave_requests`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `employee_id` | uuid | required → `employees.id` |
| `leave_type_id` | uuid | required → `leave_types.id` |
| `start_date`, `end_date` | date | required; end is not before start |
| `half_day` | boolean | default false; only when start and end are the same day |
| `reason` | text | optional |
| `status` | leave_request_status | required, default `pending` |
| `decided_by` | uuid | optional → `employees.id`; never the same as `employee_id` (LV-5) |
| `decided_at` | timestamptz | set together with `decided_by` |
| `decision_comment` | text | required when status is `rejected` |
| `created_at` | timestamptz | default now |

- Index: `(employee_id, start_date)`.
- No stored day count. Working days are computed from dates, weekends and holidays (phase 3).

**Status changes** (phase 3 builds them):

```text
pending ──▶ approved ──▶ cancelled (only before the start date)
pending ──▶ rejected
pending ──▶ cancelled
```

## 6. `holidays`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `holiday_date` | date | required, unique |
| `name` | text | required |

## 7. `onboarding_tasks`

One table holds both the template and each new hire's own checklist.

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `employee_id` | uuid | optional → `employees.id`; **empty means a template row** |
| `title` | text | required |
| `owner` | onboarding_owner | required |
| `sort_order` | smallint | required |
| `due_offset_days` | smallint | template rows only: days after the join date |
| `due_date` | date | checklist rows only |
| `done_by` | uuid | optional → `employees.id` |
| `done_at` | timestamptz | set together with `done_by` |

- Check: a template row has an offset and no due date or done fields. A checklist row has a due
  date and no offset.
- A checklist row is a copy. It holds no link to the template row it came from, so editing the
  template never changes a checklist in progress (Principle IV).
- Index: `employee_id`.

**Status changes**: a checklist row is open until `done_by` and `done_at` are set (phase 4).

**The 8 template tasks the seed loads**, in this order. A checklist task is due on the join date
plus the offset, in calendar days (`lib/domain/onboarding-copy.ts`).

| Order | Title | Owner | Due (days after join) |
|---|---|---|---|
| 1 | Collect signed offer letter and joining forms | HR | 0 |
| 2 | Create work email and accounts | IT | 0 |
| 3 | Hand over laptop and access card | IT | 1 |
| 4 | Welcome meeting and team introductions | Manager | 1 |
| 5 | Read the leave policy | New hire | 3 |
| 6 | Add your phone number and emergency contact | New hire | 3 |
| 7 | Agree goals for the first 90 days | Manager | 14 |
| 8 | First month check-in with HR | HR | 30 |

## 8. `activity_log`

| Column | Type | Rules |
|---|---|---|
| `id` | bigint | primary key, running number |
| `actor_id` | uuid | required → `employees.id` |
| `action` | text | required, for example `employee.edit` |
| `entity_type` | text | required, for example `employee` |
| `entity_id` | text | required |
| `before` | jsonb | optional (empty for a create) |
| `after` | jsonb | optional |
| `created_at` | timestamptz | default now |

- Indexes: `created_at` (newest first) and `(entity_type, entity_id)`.
- Starts empty. Phase 1 has no screen that changes data, so nothing writes here yet. From phase 2,
  every write adds its row in the same transaction (Principle V, DA-2). Rows are never edited or
  deleted by the app.

## 9. `policy_documents`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | primary key |
| `title` | text | required |
| `body` | text | required; the policy in plain text |
| `updated_at` | timestamptz | default now |

## Relationships

```text
departments 1 ──── many employees
employees   1 ──── many employees            (manager_id: the reporting tree)
employees   1 ──── many leave_allocations ──── 1 leave_types
employees   1 ──── many leave_requests    ──── 1 leave_types
employees   1 ──── many onboarding_tasks     (rows with no employee are the template)
employees   1 ──── many activity_log         (actor)
```

## Sample data (what the seed loads)

Exact numbers, so tests can check them. The default size is 150; `--size 500` is for the speed
test only.

| What | Size 150 | Size 500 | Notes |
|---|---|---|---|
| Employees | 150 | 500 | |
| Active / Onboarding / Exited | 142 / 5 / 3 | 492 / 5 / 3 | |
| Allocations | 891 | 2,991 | 3 paid types × everyone for 2026, plus × everyone not Exited for 2027 |
| Leave requests | 20 | 20 | |
| Template tasks / checklist tasks | 8 / 40 | 8 / 40 | |

| What | How many | Notes |
|---|---|---|
| Departments | 6 | Engineering, Product, Sales, Finance, People, Operations (assumed) |
| Employees | 150 | 142 Active, 5 Onboarding, 3 Exited |
| HR admins | 2 | Priya and one colleague, in People (PRD §2: "2 people") |
| Leave types | 4 | Annual 18, Sick 10, Casual 6, Unpaid (no allowance) |
| Allocations | 891 | 3 paid types × 150 for 2026, plus × 147 (not Exited) for 2027 |
| Holidays | from the official list | India, 2026 and 2027, including 26 January. Not tested by count |
| Template tasks | 8 | owners spread over HR, IT, Manager and New hire (OB-1) |
| Checklist tasks | 40 | 8 for each of the 5 onboarding people, some done |
| Leave requests | 20 | a mix of statuses; none breaks a rule |
| Policy documents | 1 | a short leave policy |
| Activity log | 0 | |

**The six sign-in users** (surnames are assumed; the PRD gives first names only):

| Order | Person | Role | Status | Label on the sign-in list |
|---|---|---|---|---|
| 1 | Priya Nair | HR Admin | Active | HR Admin |
| 2 | Arjun Mehta | Manager | Active | Manager of a team of 8 |
| 3 | Sara Khan | Employee | Active | Employee on Arjun's team |
| 4 | Vikram Rao | Manager | Active | Manager with no manager |
| 5 | Kabir Das | Employee | Onboarding | New hire, still onboarding |
| 6 | Meera Iyer | Manager | Active | Manager with 12 direct reports |

**The four edge cases**: Vikram (top of the tree, no manager); Kabir (onboarding, reports to
Arjun); three Exited people with no reports; Meera (exactly 12 direct reports).
