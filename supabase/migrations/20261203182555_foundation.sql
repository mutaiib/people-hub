-- Foundation schema: the nine tables of data-model.md.
-- Row level security and grants are in the next migration.
-- No table stores a balance: balances are always worked out from allocations and requests.

create type public.employee_role as enum ('hr_admin', 'manager', 'employee');
create type public.employee_status as enum ('onboarding', 'active', 'exited');
create type public.leave_request_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type public.onboarding_owner as enum ('hr', 'it', 'manager', 'new_hire');

create table public.departments (
  id uuid primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key,
  full_name text not null check (char_length(full_name) between 1 and 120),
  work_email text not null,
  job_title text not null,
  department_id uuid not null references public.departments (id),
  manager_id uuid references public.employees (id),
  role public.employee_role not null,
  status public.employee_status not null default 'onboarding',
  join_date date not null,
  exit_date date,
  phone text,
  emergency_contact text,
  demo_login_order smallint unique,
  demo_login_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employees_not_own_manager check (manager_id <> id),
  constraint employees_exit_date_matches_status check ((status = 'exited') = (exit_date is not null)),
  constraint employees_exited_not_on_sign_in_list check (status <> 'exited' or demo_login_order is null)
);

create unique index employees_work_email_lower_key on public.employees (lower(work_email));
create index employees_manager_id_idx on public.employees (manager_id);
create index employees_department_id_idx on public.employees (department_id);
create index employees_status_idx on public.employees (status);

create table public.leave_types (
  id uuid primary key,
  code text not null unique,
  name text not null unique,
  days_per_year numeric(4,1),
  is_paid boolean not null,
  is_active boolean not null default true,
  sort_order smallint not null
);

create table public.leave_allocations (
  id uuid primary key,
  employee_id uuid not null references public.employees (id),
  leave_type_id uuid not null references public.leave_types (id),
  year smallint not null,
  days numeric(4,1) not null check (days >= 0),
  constraint leave_allocations_one_per_year unique (employee_id, leave_type_id, year)
);

create table public.leave_requests (
  id uuid primary key,
  employee_id uuid not null references public.employees (id),
  leave_type_id uuid not null references public.leave_types (id),
  start_date date not null,
  end_date date not null,
  half_day boolean not null default false,
  reason text,
  status public.leave_request_status not null default 'pending',
  decided_by uuid references public.employees (id),
  decided_at timestamptz,
  decision_comment text,
  created_at timestamptz not null default now(),
  constraint leave_requests_end_not_before_start check (end_date >= start_date),
  constraint leave_requests_half_day_is_one_day check (not half_day or start_date = end_date),
  constraint leave_requests_no_self_decision check (decided_by <> employee_id),
  constraint leave_requests_decider_and_time_together check ((decided_by is null) = (decided_at is null)),
  constraint leave_requests_rejection_has_comment check (status <> 'rejected' or decision_comment is not null)
);

create index leave_requests_employee_start_idx on public.leave_requests (employee_id, start_date);

create table public.holidays (
  id uuid primary key,
  holiday_date date not null unique,
  name text not null
);

-- A row with no employee is a template row. A row with an employee is that person's own copy.
create table public.onboarding_tasks (
  id uuid primary key,
  employee_id uuid references public.employees (id),
  title text not null,
  owner public.onboarding_owner not null,
  sort_order smallint not null,
  due_offset_days smallint,
  due_date date,
  done_by uuid references public.employees (id),
  done_at timestamptz,
  constraint onboarding_tasks_template_or_checklist check (
    (employee_id is null
      and due_offset_days is not null and due_date is null and done_by is null and done_at is null)
    or
    (employee_id is not null and due_date is not null and due_offset_days is null)
  ),
  constraint onboarding_tasks_done_fields_together check ((done_by is null) = (done_at is null))
);

create index onboarding_tasks_employee_id_idx on public.onboarding_tasks (employee_id);

create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.employees (id),
  action text not null,
  entity_type text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index activity_log_created_at_idx on public.activity_log (created_at desc);
create index activity_log_entity_idx on public.activity_log (entity_type, entity_id);

create table public.policy_documents (
  id uuid primary key,
  title text not null,
  body text not null,
  updated_at timestamptz not null default now()
);
