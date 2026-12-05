-- Why someone left, and HR's note on it (006 Story 11 check 36; PRD ER-1 red line of 5 Dec 2026).
-- An exit now records one of five reasons and an optional note of at most 500 characters. The exit
-- date stays in exit_date: it is now the last working day HR picks (today or earlier, not before
-- the join date), which the app checks (lib/domain/exit-input.ts).
--
-- Lockdown (Principle II; 20261203182820_lockdown.sql): adding columns changes no rights. Row level
-- security stays on, and anon, authenticated and service_role still have no rights on the table,
-- so they get none on these columns either. No grant or policy is added here.

alter table public.employees
  add column exit_reason text,
  add column exit_note text;

-- One of the five reasons, as the app stores them.
alter table public.employees
  add constraint employees_exit_reason_known
  check (exit_reason in ('resigned', 'let_go', 'retired', 'contract_ended', 'other'));

-- At most 500 characters, as the app counts them.
alter table public.employees
  add constraint employees_exit_note_length
  check (char_length(exit_note) <= 500);

-- Only an Exited person has a reason or a note. Every row passes today: both columns are new.
alter table public.employees
  add constraint employees_exit_reason_only_when_exited
  check (status = 'exited' or (exit_reason is null and exit_note is null));

-- Every exit from now on says why. NOT VALID: people who exited before this change have no reason
-- and keep none, and the app never changes an Exited record. Every new row and every update is
-- still checked.
alter table public.employees
  add constraint employees_exited_has_reason
  check (status <> 'exited' or exit_reason is not null)
  not valid;
