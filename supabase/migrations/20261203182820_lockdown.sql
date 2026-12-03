-- Lockdown: the Data API roles can reach none of the nine tables (Principle II, research.md §0).
-- Row level security is on with no policies. anon, authenticated and service_role keep no rights
-- on the tables. anon and authenticated keep no rights on the sequences or functions in public,
-- now or by default later.
-- The app's own connection owns the tables, so none of this limits it.

alter table public.departments enable row level security;
revoke all on public.departments from anon, authenticated;
revoke all on public.departments from service_role;

alter table public.employees enable row level security;
revoke all on public.employees from anon, authenticated;
revoke all on public.employees from service_role;

alter table public.leave_types enable row level security;
revoke all on public.leave_types from anon, authenticated;
revoke all on public.leave_types from service_role;

alter table public.leave_allocations enable row level security;
revoke all on public.leave_allocations from anon, authenticated;
revoke all on public.leave_allocations from service_role;

alter table public.leave_requests enable row level security;
revoke all on public.leave_requests from anon, authenticated;
revoke all on public.leave_requests from service_role;

alter table public.holidays enable row level security;
revoke all on public.holidays from anon, authenticated;
revoke all on public.holidays from service_role;

alter table public.onboarding_tasks enable row level security;
revoke all on public.onboarding_tasks from anon, authenticated;
revoke all on public.onboarding_tasks from service_role;

alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;
revoke all on public.activity_log from service_role;

alter table public.policy_documents enable row level security;
revoke all on public.policy_documents from anon, authenticated;
revoke all on public.policy_documents from service_role;

-- Sequences and functions that exist now (the activity log's running number is a sequence).
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

-- Tables, sequences and functions made later by the same role start with no rights for anon
-- and authenticated.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
