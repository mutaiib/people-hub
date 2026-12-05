-- Every exit says why (006 Story 11 check 36). Applied with release 1.1.0, whose code writes the reason.
-- Every exit from now on says why. NOT VALID: people who exited before this change have no reason
-- and keep none, and the app never changes an Exited record. Every new row and every update is
-- still checked.
alter table public.employees
  add constraint employees_exited_has_reason
  check (status <> 'exited' or exit_reason is not null)
  not valid;
